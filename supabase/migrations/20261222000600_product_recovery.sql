-- Forward migration after hardened brand logo migration. No legacy data imported here.
begin;
alter table public.products add column seo_title text check (char_length(seo_title)<=200);
alter table public.products add column seo_description text check (char_length(seo_description)<=500);

create table public.product_variants (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete cascade,
 key text not null check(key ~ '^[a-z0-9][a-z0-9_-]*$'),
 name text not null check(length(btrim(name))>0),
 sku text, description text,
 reference_price_cents bigint check(reference_price_cents>=0),
 price_cents bigint check(price_cents>=0),
 price_verified boolean not null default false check(not price_verified or price_cents is not null),
 availability text not null default 'unknown' check(availability in ('unknown','available','sold','reserved')),
 is_active boolean not null default false,
 sort_order integer not null default 0 check(sort_order>=0),
 updated_at timestamptz not null default now(),
 unique(product_id,key)
);
-- Exact counts and reservations are private, separate from public availability.
create table public.product_variant_inventory (
 id uuid primary key default gen_random_uuid(),
 variant_id uuid not null references public.product_variants(id) on delete cascade,
 location_label text not null check(length(btrim(location_label))>0),
 quantity_on_hand integer check(quantity_on_hand>=0),
 quantity_reserved integer check(quantity_reserved>=0),
 updated_at timestamptz not null default now(),
 unique(variant_id,location_label),
 check(quantity_reserved is null or (quantity_on_hand is not null and quantity_reserved<=quantity_on_hand))
);
-- Recovered legacy data is staff-only. Review unmatched URLs before creating any products.
create table public.product_recovery (
 id uuid primary key default gen_random_uuid(),
 key text not null unique, name text not null, source_url text not null unique,
 source_product_id text, scanned_at timestamptz not null,
 source_payload jsonb not null,
 stock_approved boolean not null default false,
 updated_at timestamptz not null default now()
);
create index on public.product_variants(product_id,sort_order);
create index on public.product_variant_inventory(variant_id);
do $$
declare t text;
begin
 foreach t in array array['product_variants','product_variant_inventory','product_recovery'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select,insert,update,delete on public.%I to authenticated',t);
  execute format('create policy staff_read on public.%I for select to authenticated using ((select public.restgro_is_staff()))',t);
  execute format('create policy staff_insert on public.%I for insert to authenticated with check ((select public.restgro_can_edit()))',t);
  execute format('create policy staff_update on public.%I for update to authenticated using ((select public.restgro_can_edit())) with check ((select public.restgro_can_edit()))',t);
  execute format('create policy admin_delete on public.%I for delete to authenticated using ((select public.restgro_is_admin()))',t);
  execute format('create trigger restgro_updated_at before update on public.%I for each row execute function public.restgro_touch_updated_at()',t);
  execute format('create trigger restgro_audit after insert or update or delete on public.%I for each row execute function public.restgro_audit_change()',t);
 end loop;
end $$;
grant select on public.product_variants to anon;
create policy public_parent on public.product_variants for select to anon,authenticated using (
 is_active and exists(select 1 from public.products p where p.id=product_id and p.publication_status='published')
);
create or replace function public.restgro_save_product(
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
    insert into public.products(key,name,sku,status_id,type_id,brand_id,catalog_group,price_min_cents,price_max_cents,currency,price_verified,publication_status,description_paragraphs,rich_html,seo_title,seo_description,reference_price_label)
    values(p.key,p.name,p.sku,p.status_id,p.type_id,p.brand_id,p.catalog_group,p.price_min_cents,p.price_max_cents,p.currency,p.price_verified,p.publication_status,coalesce(p.description_paragraphs,'{}'),p.rich_html,p.seo_title,p.seo_description,p.reference_price_label)
    returning id into target;
  else
    select * into p from public.products where id=target and updated_at=expected for update;
    if not found then raise exception 'Record changed' using errcode='40001'; end if;
    p:=jsonb_populate_record(p,item);
    update public.products set key=p.key,name=p.name,sku=p.sku,status_id=p.status_id,type_id=p.type_id,brand_id=p.brand_id,
      catalog_group=p.catalog_group,price_min_cents=p.price_min_cents,price_max_cents=p.price_max_cents,currency=p.currency,
      price_verified=p.price_verified,publication_status=p.publication_status,description_paragraphs=p.description_paragraphs,rich_html=p.rich_html,seo_title=p.seo_title,seo_description=p.seo_description,reference_price_label=p.reference_price_label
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
notify pgrst, 'reload schema';
commit;
