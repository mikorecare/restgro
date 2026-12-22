-- Generated from current CSV. Entire file must run in one session.
begin;
set local row_security=off;
set local lock_timeout='8s';
set local standard_conforming_strings=on;
-- Set true only after reviewing conflicts: newer CSV becomes authoritative for NONEMPTY names/descriptions/SEO/reference prices/brand. Taxonomy links remain additive.
-- Verified prices, known inventory, existing images, user publication state and original UUIDs are always preserved.
create temp table cfg(replace_source_fields boolean) on commit drop;
insert into cfg values(false);
create temp table src(data jsonb) on commit drop;
insert into src values (__CATALOG_JSON__::jsonb);
lock table public.products,public.product_variants,public.product_categories,public.product_tags,public.brands,
 public.product_category_assignments,public.product_tag_assignments,public.product_specifications,
 public.catalog_attributes,public.catalog_attribute_terms,public.product_attribute_values,public.product_variant_attribute_values,
 public.product_group_members,public.product_import_stock_review in share row exclusive mode;
create temp table wp on commit drop as select x->>'key' key,x d from src cross join lateral jsonb_array_elements(data->'products') x;
create temp table wv on commit drop as select x->>'parent' parent,x->>'key' key,x d from src cross join lateral jsonb_array_elements(data->'variants') x;
create temp table initial_products on commit drop as select p.id,p.key from public.products p join wp w on p.key=w.key;
create temp table conflicts on commit drop as
select p.key, jsonb_strip_nulls(jsonb_build_object(
 'name',case when p.name<>w.d->>'name' then jsonb_build_array(p.name,w.d->>'name') end,
 'sku',case when p.sku is distinct from w.d->>'sku' and p.sku is not null and w.d->>'sku' is not null then jsonb_build_array(p.sku,w.d->>'sku') end,
 'description_differs',case when nullif(btrim(p.rich_html),'') is not null and w.d->>'html' is not null and p.rich_html<>w.d->>'html' then true end,
 'verified_price_differs',case when p.price_verified and w.d->>'min' is not null and p.price_min_cents<>(w.d->>'min')::bigint then true end,
 'seo_title_differs',case when p.seo_title is not null and w.d->>'seo_title' is not null and p.seo_title<>w.d->>'seo_title' then true end
 )) details
from public.products p join wp w on p.key=w.key;
-- Detect exact SKU conflicts before any insertion. Do not create an alternate product UUID for an existing SKU.
do $$ begin
 if exists(select 1 from wp w join public.products p on lower(btrim(p.sku))=lower(btrim(w.d->>'sku')) and p.key<>w.key) then
 raise exception 'Existing SKU belongs to another product key; resolve exact mapping before import'; end if;
 if exists(select 1 from wp where d->>'sku' is not null group by lower(btrim(d->>'sku')) having count(*)>1) then
 raise exception 'Duplicate source product SKU'; end if;
 if not exists(select 1 from public.product_statuses where key='unverified') then raise exception 'Missing unverified product status'; end if;
end $$;
-- Taxonomy: no destructive deletions. Brand logos and placements are not referenced or changed.
insert into public.brands(key,name,description,publication_status)
select x->>'key',x->>'name',x->>'description','draft'
from src cross join lateral jsonb_array_elements(data->'brands') x
where not exists(select 1 from public.brands b where b.key=x->>'key' or lower(regexp_replace(b.name,'[^[:alnum:]]','','g'))=lower(regexp_replace(x->>'name','[^[:alnum:]]','','g')))
on conflict(key) do nothing;
do $$ begin
 if exists(select 1 from src cross join lateral jsonb_array_elements(data->'brands') x
 where not exists(select 1 from public.brands b where b.key=x->>'key')
 and (select count(*) from public.brands b where lower(regexp_replace(b.name,'[^[:alnum:]]','','g'))=lower(regexp_replace(x->>'name','[^[:alnum:]]','','g')))>1) then
 raise exception 'Ambiguous normalized brand match; resolve before importing'; end if;
end $$;
create temp table brand_map on commit drop as
select x->>'key' source_key,b.id from src cross join lateral jsonb_array_elements(data->'brands') x
join lateral (select b.id from public.brands b where b.key=x->>'key' or lower(regexp_replace(b.name,'[^[:alnum:]]','','g'))=lower(regexp_replace(x->>'name','[^[:alnum:]]','','g'))
order by (b.key=x->>'key') desc,b.id limit 1) b on true;
do $$ begin if exists(select 1 from brand_map group by id having count(*)>1) then raise exception 'Multiple source brands resolve to same existing brand; review'; end if; end $$;
update public.brands b set description=x->>'description'
from src cross join lateral jsonb_array_elements(data->'brands') x join brand_map m on m.source_key=x->>'key'
where b.id=m.id and nullif(btrim(b.description),'') is null and x->>'description' is not null;
insert into public.product_categories(key,name,description)
select x->>'key',x->>'name',x->>'description' from src cross join lateral jsonb_array_elements(data->'categories') x
on conflict(key) do nothing;
update public.product_categories c set parent_id=p.id,description=coalesce(nullif(c.description,''),x->>'description')
from src cross join lateral jsonb_array_elements(data->'categories') x
left join public.product_categories p on p.key=x->>'parent'
where c.key=x->>'key' and (c.parent_id is null or c.parent_id=p.id) and (x->>'parent' is null or p.id is not null);
insert into public.product_tags(key,name,description)
select x->>'key',x->>'name',x->>'description' from src cross join lateral jsonb_array_elements(data->'tags') x
on conflict(key) do nothing;
insert into public.catalog_attributes(key,name,is_global,sort_order)
select x->>'key',x->>'name',(x->>'global')::boolean,(x->>'order')::integer from src cross join lateral jsonb_array_elements(data->'attributes') x
on conflict(key) do nothing;
insert into public.catalog_attribute_terms(attribute_id,key,name,description,sort_order)
select a.id,x->>'key',x->>'name',x->>'description',(x->>'order')::integer from src cross join lateral jsonb_array_elements(data->'terms') x join public.catalog_attributes a on a.key=x->>'attribute'
on conflict(attribute_id,key) do nothing;
-- New records get DB UUIDs and remain drafts until reviewed; do not publish the 62 unpublished CSV rows.
insert into public.products(key,name,sku,status_id,publication_status,catalog_group,product_kind,catalog_visibility,is_featured)
select w.key,w.d->>'name',w.d->>'sku',s.id,'draft',
 case when w.d->'categories' ? 'new-equipment' then 'new' when exists(select 1 from jsonb_array_elements_text(w.d->'categories') c(k) where k like 'restaurant-furniture-decor%') then 'furniture' else 'equipment' end,
 w.d->>'kind',w.d->>'visibility',(w.d->>'featured')::boolean
from wp w cross join public.product_statuses s where s.key='unverified' and not exists(select 1 from public.products p where p.key=w.key);
create temp table pm on commit drop as select p.id,w.key,w.d from public.products p join wp w on p.key=w.key;
update public.products p set
 product_kind=m.d->>'kind',catalog_visibility=m.d->>'visibility',is_featured=(m.d->>'featured')::boolean,
 name=case when cfg.replace_source_fields then m.d->>'name' else p.name end,
 sku=coalesce(nullif(p.sku,''),m.d->>'sku'),
 rich_html=case when m.d->>'html' is not null and (cfg.replace_source_fields or (coalesce(btrim(p.rich_html),'')='' and cardinality(p.description_paragraphs)=0)) then m.d->>'html' else p.rich_html end,
 description_paragraphs=case when m.d->>'html' is not null and (cfg.replace_source_fields or (coalesce(btrim(p.rich_html),'')='' and cardinality(p.description_paragraphs)=0)) then array(select jsonb_array_elements_text(m.d->'paragraphs')) else p.description_paragraphs end,
 short_description_html=case when cfg.replace_source_fields then coalesce(m.d->>'short_html',p.short_description_html) else coalesce(nullif(p.short_description_html,''),m.d->>'short_html') end,
 seo_title=case when cfg.replace_source_fields then coalesce(m.d->>'seo_title',p.seo_title) else coalesce(nullif(p.seo_title,''),m.d->>'seo_title') end,
 seo_description=case when cfg.replace_source_fields then coalesce(m.d->>'seo_description',p.seo_description) else coalesce(nullif(p.seo_description,''),m.d->>'seo_description') end,
 brand_id=case when cfg.replace_source_fields then coalesce((select b.id from brand_map b where b.source_key=m.d->>'brand'),p.brand_id) else coalesce(p.brand_id,(select b.id from brand_map b where b.source_key=m.d->>'brand')) end
from pm m cross join cfg where p.id=m.id;
update public.products p set type_id=t.id from pm m join public.product_types t on t.key=case
 when exists(select 1 from jsonb_array_elements(m.d->'attributes') a where a->>'attribute'='condition' and a->>'term'='new') then 'new'
 when exists(select 1 from jsonb_array_elements(m.d->'attributes') a where a->>'attribute'='condition' and a->>'term'='used') and exists(select 1 from jsonb_array_elements(m.d->'attributes') a where a->>'attribute'='condition' and a->>'term'='seller-refurbished') then 'used_or_reconditioned'
 when exists(select 1 from jsonb_array_elements(m.d->'attributes') a where a->>'attribute'='condition' and a->>'term'='seller-refurbished') then 'reconditioned'
 when exists(select 1 from jsonb_array_elements(m.d->'attributes') a where a->>'attribute'='condition' and a->>'term'='used') then 'used' end
where p.id=m.id and p.type_id is null;
update public.products p set price_min_cents=(m.d->>'min')::bigint,price_max_cents=(m.d->>'max')::bigint,
 reference_price_label=case when m.d->>'min'=m.d->>'max' then '$'||to_char((m.d->>'min')::numeric/100,'FM999,999,999,990.00') else '$'||to_char((m.d->>'min')::numeric/100,'FM999,999,999,990.00')||' – $'||to_char((m.d->>'max')::numeric/100,'FM999,999,999,990.00') end
from pm m cross join cfg where p.id=m.id and p.currency='USD' and not p.price_verified and m.d->>'min' is not null and (cfg.replace_source_fields or (p.price_min_cents is null and coalesce(btrim(p.reference_price_label),'')=''));
-- Add source category/tag links, no deletion of curated associations.
insert into public.product_category_assignments(product_id,category_id)
select distinct m.id,c.id from pm m cross join lateral jsonb_array_elements_text(m.d->'categories') a(key) join public.product_categories c on c.key=a.key
on conflict do nothing;
insert into public.product_tag_assignments(product_id,tag_id)
select distinct m.id,t.id from pm m cross join lateral jsonb_array_elements_text(m.d->'tags') a(key) join public.product_tags t on t.key=a.key
on conflict do nothing;
insert into public.product_specifications(product_id,name,value,sort_order)
select m.id,s.name,s.value,1000+(row_number() over(partition by m.id order by s.name))::integer from pm m cross join lateral jsonb_each_text(m.d->'specs') s(name,value)
where not exists(select 1 from public.product_specifications x where x.product_id=m.id and lower(x.name) in (lower(s.name),regexp_replace(lower(s.name),' [(](in|lbs)[)]$','')))
on conflict(product_id,name) do nothing;
insert into public.product_attribute_values(product_id,attribute_id,term_id,is_visible,is_variation_option,sort_order)
select distinct m.id,a.id,t.id,(x->>'visible')::boolean,(x->>'option')::boolean,(x->>'order')::integer from pm m
 cross join lateral jsonb_array_elements(m.d->'attributes') x join public.catalog_attributes a on a.key=x->>'attribute'
 join public.catalog_attribute_terms t on t.attribute_id=a.id and t.key=x->>'term'
on conflict(product_id,term_id) do update set is_visible=excluded.is_visible,is_variation_option=excluded.is_variation_option,sort_order=excluded.sort_order;
-- Variant identity: existing legacy key is lookup-only, never inserted. New keys derive from options, UUID generated by DB.
create temp table vm_candidates on commit drop as
select w.parent,w.key,v.id from wv w join pm p on p.key=w.parent join public.product_variants v on v.product_id=p.id
 and (v.key=w.key or v.key=w.d->>'existing_key' or (w.d->>'sku' is not null and lower(v.sku)=lower(w.d->>'sku')));
do $$ begin
 if exists(select 1 from vm_candidates group by parent,key having count(*)>1) or exists(select 1 from vm_candidates group by id having count(*)>1) then raise exception 'Ambiguous variant identity; stop and review'; end if;
end $$;
insert into public.product_variants(product_id,key,name,sku,description,reference_price_cents,is_active)
select p.id,w.key,w.d->>'name',w.d->>'sku',w.d->>'description',(w.d->>'regular')::bigint,false
from wv w join pm p on p.key=w.parent where not exists(select 1 from vm_candidates c where c.parent=w.parent and c.key=w.key);
create temp table vm on commit drop as
select w.parent,w.key,w.d,v.id,p.id product_id from wv w join pm p on p.key=w.parent
join public.product_variants v on v.product_id=p.id and (v.key=w.key or exists(select 1 from vm_candidates c where c.parent=w.parent and c.key=w.key and c.id=v.id));
update public.product_variants v set sku=coalesce(nullif(v.sku,''),m.d->>'sku'),
 description=case when cfg.replace_source_fields then coalesce(m.d->>'description',v.description) else coalesce(nullif(v.description,''),m.d->>'description') end,
 reference_price_cents=case when not v.price_verified and v.price_cents is null and (cfg.replace_source_fields or v.reference_price_cents is null) then coalesce((m.d->>'regular')::bigint,v.reference_price_cents) else v.reference_price_cents end
from vm m cross join cfg where v.id=m.id;
insert into public.product_variant_attribute_values(variant_id,product_id,attribute_id,term_id)
select m.id,m.product_id,a.id,t.id from vm m cross join lateral jsonb_array_elements(m.d->'attributes') x
 join public.catalog_attributes a on a.key=x->>'attribute' join public.catalog_attribute_terms t on t.attribute_id=a.id and t.key=x->>'term'
on conflict(variant_id,attribute_id) do update set term_id=excluded.term_id;
insert into public.product_group_members(product_id,member_id,sort_order)
select m.id,c.id,(x.nr-1)::integer from pm m cross join lateral jsonb_array_elements_text(m.d->'members') with ordinality x(key,nr) join pm c on c.key=x.key
on conflict(product_id,member_id) do nothing;
insert into public.product_import_stock_review(product_id,variant_id,quantity,source_in_stock,source_stock_text)
select id,null,(d->>'stock')::integer,(d->>'in_stock')::boolean,d->>'stock_text' from pm
union all select product_id,id,(d->>'stock')::integer,(d->>'in_stock')::boolean,d->>'stock_text' from vm
on conflict(product_id,variant_id) do update set quantity=excluded.quantity,source_in_stock=excluded.source_in_stock,source_stock_text=excluded.source_stock_text,imported_at=now();
select jsonb_build_object('products',(select count(*) from pm),'existing_products',(select count(*) from initial_products),'new_products',(select count(*) from pm)-(select count(*) from initial_products),'variants',(select count(*) from vm),'existing_variants',(select count(*) from vm_candidates),'new_variants',(select count(*) from vm)-(select count(*) from vm_candidates),
 'existing_field_conflicts',(select coalesce(jsonb_agg(to_jsonb(c)),'[]') from conflicts c where details<>'{}'),
 'source_issues',(select data->'issues' from src),'unpublished_not_imported',(select jsonb_array_length(data->'unpublished_review') from src),'brand_logo_rows_untouched',(select count(*) from public.brand_logos),
 'gallery_pending',true,'new_products_draft',true) as reconciliation_review;
rollback;
