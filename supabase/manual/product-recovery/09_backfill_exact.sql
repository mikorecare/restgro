-- Fill missing information only. Apply after review; no publish, rename, verified price, stock or media changes.
begin;
set local row_security=off;
do $$ begin
 if (select count(*) from public.product_recovery)<>337 then
 raise exception 'Expected 337 staged source records before backfill'; end if;
end $$;
update public.products p set rich_html=r.source_payload->>'rich_html',
 description_paragraphs=array(select jsonb_array_elements_text(r.source_payload->'paragraphs'))
from public.product_recovery r
where p.key=r.key and coalesce(btrim(p.rich_html),'')='' and cardinality(p.description_paragraphs)=0
 and coalesce(r.source_payload->>'rich_html','')<>'';
update public.products p set reference_price_label=r.source_payload->>'price_label'
from public.product_recovery r where p.key=r.key and p.reference_price_label is null and not p.price_verified;
-- Reference USD amounts, never verification. Only fill a wholly empty price pair.
update public.products p set price_min_cents=(r.source_payload->>'price_min_cents')::bigint,
 price_max_cents=(r.source_payload->>'price_max_cents')::bigint
from public.product_recovery r where p.key=r.key and p.currency='USD'
 and p.price_min_cents is null and p.price_max_cents is null and not p.price_verified
 and jsonb_typeof(r.source_payload->'price_min_cents')='number'
 and jsonb_typeof(r.source_payload->'price_max_cents')='number';
-- Only fill entirely empty specification sets; do not append to existing staff-curated sets.
insert into public.product_specifications(product_id,name,value,sort_order)
select p.id,a.item->>'name',a.item->>'value',(a.ordinality-1)::integer
from public.products p join public.product_recovery r on r.key=p.key
cross join lateral jsonb_array_elements(r.source_payload->'specifications') with ordinality a(item,ordinality)
where not exists(select 1 from public.product_specifications s where s.product_id=p.id)
and coalesce(a.item->>'name','')<>'' and coalesce(a.item->>'value','')<>''
on conflict(product_id,name) do nothing;
-- Taxonomies must already exist under exact path keys. Never create ambiguous categories.
insert into public.product_category_assignments(product_id,category_id)
select distinct p.id,c.id from public.products p join public.product_recovery r on r.key=p.key
cross join lateral jsonb_array_elements(r.source_payload->'category_links') a(item)
join public.product_categories c on c.key=trim(trailing '/' from replace(a.item->>'source_url','https://restgro.com/product-category/','')) and c.is_active
where not exists(select 1 from public.product_category_assignments ca where ca.product_id=p.id)
on conflict do nothing;
insert into public.product_tag_assignments(product_id,tag_id)
select distinct p.id,t.id from public.products p join public.product_recovery r on r.key=p.key
cross join lateral jsonb_array_elements_text(r.source_payload->'tag_slugs') a(slug)
join public.product_tags t on t.key=a.slug and t.is_active
where not exists(select 1 from public.product_tag_assignments ta where ta.product_id=p.id)
on conflict do nothing;
-- Variant candidates are inactive and unverified until staff review. No live stock is inferred.
insert into public.product_variants(product_id,key,name,sku,description,reference_price_cents,sort_order)
select p.id,a.item->>'key',a.item->>'name',a.item->>'sku',a.item->>'description',
 (a.item->>'reference_price_cents')::bigint,(a.ordinality-1)::integer
from public.products p join public.product_recovery r on r.key=p.key
cross join lateral jsonb_array_elements(r.source_payload->'variants') with ordinality a(item,ordinality)
where not exists(select 1 from public.product_variants v where v.product_id=p.id)
on conflict(product_id,key) do nothing;
commit;
