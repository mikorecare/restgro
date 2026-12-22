-- Forward migration: preserve existing identities, media, and older clients.
begin;
alter table public.products add column product_kind text not null default 'simple' check(product_kind in ('simple','variable','grouped'));
alter table public.products add column short_description_html text check(octet_length(short_description_html)<=500000);
alter table public.products add column catalog_visibility text not null default 'visible' check(catalog_visibility in ('visible','catalog','search','hidden'));
alter table public.products add column is_featured boolean not null default false;
alter table public.product_categories add column description text;
alter table public.product_tags add column description text;

create table public.catalog_attributes (
 id uuid primary key default gen_random_uuid(), key text unique not null, name text not null,
 is_global boolean not null default true, sort_order integer not null default 0 check(sort_order>=0)
);
create table public.catalog_attribute_terms (
 id uuid primary key default gen_random_uuid(), attribute_id uuid not null references public.catalog_attributes(id) on delete restrict,
 key text not null, name text not null, description text, sort_order integer not null default 0 check(sort_order>=0),
 unique(attribute_id,key), unique(id,attribute_id)
);
-- Local options are scoped to their parent product via the attribute key (not a shared global taxonomy).
create table public.product_attribute_values (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
 attribute_id uuid not null references public.catalog_attributes(id) on delete restrict,
 term_id uuid not null, is_visible boolean not null default false, is_variation_option boolean not null default false,
 sort_order integer not null default 0 check(sort_order>=0),
 foreign key(term_id,attribute_id) references public.catalog_attribute_terms(id,attribute_id) on delete restrict,
 unique(product_id,term_id)
);
-- Composite parent FK enforces that a variant belongs to the same product.
alter table public.product_variants add constraint product_variants_id_product_unique unique(id,product_id);
create table public.product_variant_attribute_values (
 id uuid primary key default gen_random_uuid(),
 variant_id uuid not null, product_id uuid not null, attribute_id uuid not null, term_id uuid not null,
 foreign key(variant_id,product_id) references public.product_variants(id,product_id) on delete cascade,
 foreign key(term_id,attribute_id) references public.catalog_attribute_terms(id,attribute_id) on delete restrict,
 foreign key(product_id,term_id) references public.product_attribute_values(product_id,term_id) on delete cascade,
 unique(variant_id,attribute_id)
);
create table public.product_variant_images (
 id uuid primary key default gen_random_uuid(), variant_id uuid not null references public.product_variants(id) on delete cascade,
 src text not null, alt text not null default '', sort_order integer not null default 0 check(sort_order>=0),
 unique(variant_id,src)
);
-- Validate against the pinned public Storage bucket; trigger-only access to internal Storage metadata.
create function public.restgro_check_variant_image() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if exists (
   select 1 from storage.objects o join storage.buckets b on b.id=o.bucket_id and b.public
   where o.bucket_id='catalog-media'
   and starts_with(new.src,'https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/')
   and o.name=substr(new.src,length('https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/')+1)
   and o.name collate "C" ~ '^[a-zA-Z0-9_-][a-zA-Z0-9._-]*(/[a-zA-Z0-9_-][a-zA-Z0-9._-]*)*$'
   and o.name collate "C" ~* '\.(webp|png|jpe?g|gif|avif)$'
 ) then return new; end if;
 raise exception 'Invalid or missing catalog-media image' using errcode='22023';
end $$;
revoke all on function public.restgro_check_variant_image() from public,anon,authenticated,service_role;
create trigger restgro_validate_variant_image after insert or update of src
 on public.product_variant_images for each row execute function public.restgro_check_variant_image();
create table public.product_group_members (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete cascade,
 member_id uuid not null references public.products(id) on delete restrict,
 sort_order integer not null default 0 check(sort_order>=0),
 unique(product_id,member_id), check(product_id<>member_id)
);
-- Exact export quantities and raw visibility for review only, not public inventory.
create table public.product_import_stock_review (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
 variant_id uuid, quantity integer check(quantity>=0 and quantity<99999),
 source_in_stock boolean, source_stock_text text, imported_at timestamptz not null default now(),
 foreign key(variant_id,product_id) references public.product_variants(id,product_id) on delete cascade,
 unique nulls not distinct(product_id,variant_id)
);
do $$ declare t text; begin
 foreach t in array array['catalog_attributes','catalog_attribute_terms','product_attribute_values','product_variant_attribute_values','product_variant_images','product_group_members','product_import_stock_review'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 execute format('create policy staff_read on public.%I for select to authenticated using ((select public.restgro_is_staff()))',t);
 execute format('create policy staff_insert on public.%I for insert to authenticated with check ((select public.restgro_can_edit()))',t);
 execute format('create policy staff_update on public.%I for update to authenticated using ((select public.restgro_can_edit())) with check ((select public.restgro_can_edit()))',t);
 execute format('create policy admin_delete on public.%I for delete to authenticated using ((select public.restgro_is_admin()))',t);
 execute format('create trigger restgro_audit after insert or update or delete on public.%I for each row execute function public.restgro_audit_change()',t);
 end loop;
end $$;
grant select on public.catalog_attributes,public.catalog_attribute_terms,public.product_attribute_values,
 public.product_variant_attribute_values,public.product_variant_images,public.product_group_members to anon;
-- Public rows: only published parent + visible attributes or options of active variants.
create policy public_visible on public.product_attribute_values for select to anon,authenticated using (
 exists(select 1 from public.products p where p.id=product_id and p.publication_status='published')
 and (is_visible or (is_variation_option and exists(select 1 from public.product_variants v where v.product_id=product_attribute_values.product_id and v.is_active)))
);
create policy public_visible on public.catalog_attribute_terms for select to anon,authenticated using (
 exists(select 1 from public.product_attribute_values a where a.term_id=catalog_attribute_terms.id)
);
create policy public_visible on public.catalog_attributes for select to anon,authenticated using (
 exists(select 1 from public.catalog_attribute_terms t where t.attribute_id=catalog_attributes.id)
);
create policy public_visible on public.product_variant_attribute_values for select to anon,authenticated using (
 exists(select 1 from public.product_variants v where v.id=variant_id and v.is_active)
 and exists(select 1 from public.products p where p.id=product_id and p.publication_status='published')
);
create policy public_visible on public.product_variant_images for select to anon,authenticated using (
 exists(select 1 from public.product_variants v join public.products p on p.id=v.product_id where v.id=variant_id and v.is_active and p.publication_status='published')
);
create policy public_visible on public.product_group_members for select to anon,authenticated using (
 exists(select 1 from public.products p where p.id=product_id and p.publication_status='published')
 and exists(select 1 from public.products p where p.id=member_id and p.publication_status='published')
);
commit;
