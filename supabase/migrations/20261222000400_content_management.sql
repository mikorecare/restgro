begin;
alter table public.products add column rich_html text check (octet_length(rich_html)<=500000);
alter table public.blog_posts add column rich_html text check (octet_length(rich_html)<=1000000);
alter table public.faqs add column answer_list jsonb check (jsonb_typeof(answer_list)='object' and octet_length(answer_list::text)<=100000);

-- The directory is private. This narrow operation can detach product links as
-- part of an edit, without granting editors general DELETE on business tables.
create function public.restgro_save_product(
  item jsonb, target uuid, expected timestamptz, categories uuid[], tags uuid[], suppliers uuid[]
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  p public.products;
begin
  if not public.restgro_can_edit() then
    raise exception 'Editor required' using errcode='42501';
  end if;
  if categories is null or tags is null or suppliers is null or item is null then
    raise exception 'Missing assignments';
  end if;
  if target is null then
    p:=jsonb_populate_record(null::public.products,item);
    insert into public.products(key,name,sku,status_id,type_id,brand_id,catalog_group,price_min_cents,price_max_cents,currency,price_verified,publication_status,description_paragraphs,rich_html)
    values(p.key,p.name,p.sku,p.status_id,p.type_id,p.brand_id,p.catalog_group,p.price_min_cents,p.price_max_cents,p.currency,p.price_verified,p.publication_status,coalesce(p.description_paragraphs,'{}'),p.rich_html)
    returning id into target;
  else
    select * into p from public.products where id=target and updated_at=expected for update;
    if not found then raise exception 'Record changed' using errcode='40001'; end if;
    p:=jsonb_populate_record(p,item);
    update public.products set key=p.key,name=p.name,sku=p.sku,status_id=p.status_id,type_id=p.type_id,brand_id=p.brand_id,
      catalog_group=p.catalog_group,price_min_cents=p.price_min_cents,price_max_cents=p.price_max_cents,currency=p.currency,
      price_verified=p.price_verified,publication_status=p.publication_status,description_paragraphs=p.description_paragraphs,rich_html=p.rich_html
      where id=target;
  end if;
  delete from public.product_category_assignments where product_id=target and not(category_id=any(categories));
  delete from public.product_tag_assignments where product_id=target and not(tag_id=any(tags));
  delete from public.product_vendors where product_id=target and not(vendor_id=any(suppliers));
  insert into public.product_category_assignments(product_id,category_id) select target,unnest(categories) on conflict do nothing;
  insert into public.product_tag_assignments(product_id,tag_id) select target,unnest(tags) on conflict do nothing;
  insert into public.product_vendors(product_id,vendor_id) select target,unnest(suppliers) on conflict do nothing;
  return target;
end $$;
revoke all on function public.restgro_save_product(jsonb,uuid,timestamptz,uuid[],uuid[],uuid[]) from public, anon;
grant execute on function public.restgro_save_product(jsonb,uuid,timestamptz,uuid[],uuid[],uuid[]) to authenticated;
commit;
