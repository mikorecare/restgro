-- RestGro application schema; intended for a new dedicated Supabase project.
-- Existing same-name objects cause the transaction to fail, rather than being overwritten.
begin;

create table public.staff_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','editor','viewer')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Invoker functions use the caller's own membership row, not a privileged bypass.
create function public.restgro_is_staff() returns boolean
language sql stable security invoker set search_path = ''
as $$ select exists(select 1 from public.staff_members s where s.user_id = (select auth.uid()) and s.is_active) $$;
create function public.restgro_can_edit() returns boolean
language sql stable security invoker set search_path = ''
as $$ select exists(select 1 from public.staff_members s where s.user_id = (select auth.uid()) and s.is_active and s.role in ('admin','editor')) $$;
create function public.restgro_is_admin() returns boolean
language sql stable security invoker set search_path = ''
as $$ select exists(select 1 from public.staff_members s where s.user_id = (select auth.uid()) and s.is_active and s.role = 'admin') $$;
revoke all on function public.restgro_is_staff(), public.restgro_can_edit(), public.restgro_is_admin() from public, anon, authenticated;
grant execute on function public.restgro_is_staff(), public.restgro_can_edit(), public.restgro_is_admin() to authenticated;

create table public.product_types (
  id uuid primary key default gen_random_uuid(), key text not null unique, name text not null,
  is_active boolean not null default true
);
create table public.product_statuses (
  id uuid primary key default gen_random_uuid(), key text not null unique, name text not null,
  is_active boolean not null default true
);
create table public.product_categories (
  id uuid primary key default gen_random_uuid(), key text not null unique, name text not null,
  parent_id uuid references public.product_categories(id) on delete set null,
  cover_image text, is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (parent_id is distinct from id)
);
create table public.product_tags (
  id uuid primary key default gen_random_uuid(), key text not null unique, name text not null,
  is_active boolean not null default true
);
create table public.brands (
  id uuid primary key default gen_random_uuid(), key text not null unique, name text not null,
  description text, publication_status text not null default 'draft' check (publication_status in ('draft','published','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.brand_logos (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  src text not null, alt text not null default '', sort_order integer not null default 0 check (sort_order >= 0),
  unique (brand_id,src)
);
create table public.brand_placements (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  placement text not null check (placement in ('home','vendor','shop')),
  logo_src text not null, fallback_src text, sort_order integer not null default 0 check (sort_order >= 0),
  unique (brand_id,placement), unique (placement,sort_order)
);
create table public.vendors (
  id uuid primary key default gen_random_uuid(), key text not null unique, name text not null,
  contact_name text, email text, phone text, notes text, is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.products (
  id uuid primary key default gen_random_uuid(), key text not null unique, name text not null,
  sku text unique, description_paragraphs text[] not null default '{}',
  type_id uuid references public.product_types(id) on delete restrict,
  status_id uuid not null references public.product_statuses(id) on delete restrict,
  brand_id uuid references public.brands(id) on delete set null,
  price_min_cents bigint check (price_min_cents >= 0),
  price_max_cents bigint check (price_max_cents >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  reference_price_label text,
  price_verified boolean not null default false,
  publication_status text not null default 'draft' check (publication_status in ('draft','published','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check ((price_min_cents is null and price_max_cents is null)
      or (price_min_cents is not null and price_max_cents is not null and price_min_cents <= price_max_cents)),
  check (not price_verified or price_min_cents is not null)
);
-- Supplier relationships and stock balances are staff-only; no private purchasing data in public-facing products.
create table public.product_vendors (
  product_id uuid not null references public.products(id) on delete cascade,
  vendor_id uuid not null references public.vendors(id) on delete restrict,
  supplier_sku text, primary key (product_id,vendor_id)
);
create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  location_label text not null check (length(btrim(location_label)) > 0),
  quantity_on_hand integer check (quantity_on_hand >= 0),
  quantity_reserved integer check (quantity_reserved >= 0),
  updated_at timestamptz not null default now(),
  unique(product_id,location_label),
  check (quantity_reserved is null or (quantity_on_hand is not null and quantity_reserved <= quantity_on_hand))
);
create table public.product_images (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  src text not null, alt text not null default '', sort_order integer not null default 0 check (sort_order >= 0),
  unique(product_id,src)
);
create table public.product_category_assignments (
  product_id uuid not null references public.products(id) on delete cascade,
  category_id uuid not null references public.product_categories(id) on delete restrict,
  primary key(product_id,category_id)
);
create table public.product_tag_assignments (
  product_id uuid not null references public.products(id) on delete cascade,
  tag_id uuid not null references public.product_tags(id) on delete restrict,
  primary key(product_id,tag_id)
);
create table public.product_placements (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  placement text not null check (placement in ('home-equipment','home-furniture','shop-equipment','shop-furniture','shop-featured','shop-new')),
  sort_order integer not null check (sort_order >= 0),
  display_name text, image_src text, fallback_src text, category_label text,
  unique(product_id,placement), unique(placement,sort_order)
);
create table public.product_specifications (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  name text not null, value text not null, sort_order integer not null default 0 check (sort_order >= 0),
  unique(product_id,name)
);
create table public.services (
  id uuid primary key default gen_random_uuid(), key text not null unique, name text not null,
  description text, image_src text, seo_title text, seo_description text,
  -- Service-specific editorial details only, not layout/navigation.
  details jsonb not null default '[]'::jsonb check (jsonb_typeof(details) = 'array'),
  sort_order integer not null default 0 check (sort_order >= 0),
  publication_status text not null default 'draft' check (publication_status in ('draft','published','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.faqs (
  id uuid primary key default gen_random_uuid(), page_key text not null check (length(btrim(page_key))>0),
  question text not null check (length(btrim(question))>0), answer text not null check (length(btrim(answer))>0),
  extra_paragraphs text[] not null default '{}', sort_order integer not null default 0 check (sort_order>=0),
  is_active boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (page_key,sort_order)
);
create table public.blog_posts (
  id uuid primary key default gen_random_uuid(), key text not null unique, title text not null,
  excerpt text, description text, image_src text, article_body jsonb not null default '[]'::jsonb check (jsonb_typeof(article_body)='array'),
  published_at timestamptz,
  publication_status text not null default 'draft' check (publication_status in ('draft','published','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (publication_status <> 'published' or published_at is not null)
);
create table public.testimonials (
  id uuid primary key default gen_random_uuid(), title text, quote text not null, author_name text not null,
  location_label text, portrait_src text, fallback_src text, sort_order integer not null default 0 check (sort_order>=0),
  publication_status text not null default 'draft' check (publication_status in ('draft','published','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.team_members (
  id uuid primary key default gen_random_uuid(), name text not null, position text not null, bio text,
  photo_src text, sort_order integer not null default 0 check (sort_order>=0),
  publication_status text not null default 'draft' check (publication_status in ('draft','published','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.job_listings (
  id uuid primary key default gen_random_uuid(), key text not null unique, title text not null,
  location_label text, employment_type text, description text, qualifications text[] not null default '{}',
  image_src text, publication_status text not null default 'draft' check (publication_status in ('draft','published','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.migration_review (
  id uuid primary key default gen_random_uuid(), key text not null unique,
  issue_type text not null, source_payload jsonb not null, resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(), actor_id uuid,
  table_name text not null, operation text not null check (operation in ('INSERT','UPDATE','DELETE')),
  record_id text, occurred_at timestamptz not null default now()
);

-- Index referencing columns and common public filters.
create index on public.product_categories(parent_id);
create index on public.products(type_id);
create index on public.products(status_id);
create index on public.products(brand_id);
create index on public.products(publication_status);
create index on public.product_vendors(vendor_id);
create index on public.product_category_assignments(category_id);
create index on public.product_tag_assignments(tag_id);
create index on public.product_images(product_id,sort_order);
create index on public.product_placements(placement,sort_order);
create index on public.product_specifications(product_id,sort_order);
create index on public.faqs(page_key,sort_order) where is_active;
create index on public.blog_posts(publication_status,published_at desc);
create index on public.audit_logs(occurred_at desc);

-- All privileges explicit, including projects with legacy default grants.
do $$
declare t text;
begin
 foreach t in array array['staff_members','product_types','product_statuses','product_categories','product_tags','brands','brand_logos','brand_placements','vendors','products','product_vendors','inventory_items','product_images','product_category_assignments','product_tag_assignments','product_placements','product_specifications','services','faqs','blog_posts','testimonials','team_members','job_listings','migration_review','audit_logs']
 loop
   execute format('alter table public.%I enable row level security',t);
   execute format('revoke all on table public.%I from public, anon, authenticated',t);
 end loop;
end $$;
grant select on public.staff_members to authenticated;
create policy staff_self_read on public.staff_members for select to authenticated using (user_id=(select auth.uid()));
-- Staff membership is initially managed only by the project owner via SQL, never by client-side CRUD.
-- Public access to published content, and only active public taxonomies.
do $$
declare t text;
begin
 foreach t in array array['product_types','product_statuses','product_categories','product_tags'] loop
  execute format('grant select on public.%I to anon,authenticated',t);
  execute format('create policy public_active on public.%I for select to anon,authenticated using (is_active)',t);
 end loop;
 foreach t in array array['products','brands','services','testimonials','team_members','job_listings'] loop
  execute format('grant select on public.%I to anon,authenticated',t);
  execute format('create policy public_published on public.%I for select to anon,authenticated using (publication_status = %L)',t,'published');
 end loop;
end $$;
grant select on public.faqs,public.blog_posts to anon,authenticated;
create policy public_active on public.faqs for select to anon,authenticated using (is_active);
create policy public_published on public.blog_posts for select to anon,authenticated
using (publication_status='published' and published_at<=now());
-- Child rows are exposed only through visible published parent records.
do $$
declare t text;
begin
 foreach t in array array['product_images','product_placements','product_specifications'] loop
  execute format('grant select on public.%I to anon,authenticated',t);
  execute format('create policy public_parent on public.%I for select to anon,authenticated using (exists (select 1 from public.products p where p.id = product_id and p.publication_status = %L))',t,'published');
 end loop;
 foreach t in array array['brand_logos','brand_placements'] loop
  execute format('grant select on public.%I to anon,authenticated',t);
  execute format('create policy public_parent on public.%I for select to anon,authenticated using (exists (select 1 from public.brands b where b.id = brand_id and b.publication_status = %L))',t,'published');
 end loop;
end $$;
grant select on public.product_category_assignments,public.product_tag_assignments to anon,authenticated;
create policy public_parent on public.product_category_assignments for select to anon,authenticated
using (exists(select 1 from public.products p where p.id=product_id and p.publication_status='published')
 and exists(select 1 from public.product_categories c where c.id=category_id and c.is_active));
create policy public_parent on public.product_tag_assignments for select to anon,authenticated
using (exists(select 1 from public.products p where p.id=product_id and p.publication_status='published')
 and exists(select 1 from public.product_tags t where t.id=tag_id and t.is_active));

-- Authenticated does not mean staff. Every write requires an active server-controlled membership.
-- Editors can insert/update business data; only administrators may delete.
do $$
declare t text;
begin
 foreach t in array array['product_types','product_statuses','product_categories','product_tags','brands','brand_logos','brand_placements','vendors','products','product_vendors','inventory_items','product_images','product_category_assignments','product_tag_assignments','product_placements','product_specifications','services','faqs','blog_posts','testimonials','team_members','job_listings','migration_review']
 loop
  execute format('grant select,insert,update,delete on public.%I to authenticated',t);
  execute format('create policy staff_read on public.%I for select to authenticated using ((select public.restgro_is_staff()))',t);
  execute format('create policy staff_insert on public.%I for insert to authenticated with check ((select public.restgro_can_edit()))',t);
  execute format('create policy staff_update on public.%I for update to authenticated using ((select public.restgro_can_edit())) with check ((select public.restgro_can_edit()))',t);
  execute format('create policy admin_delete on public.%I for delete to authenticated using ((select public.restgro_is_admin()))',t);
 end loop;
end $$;
grant select on public.audit_logs to authenticated;
create policy admin_audit_read on public.audit_logs for select to authenticated using ((select public.restgro_is_admin()));

create function public.restgro_touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at=now(); return new; end;
$$;
revoke all on function public.restgro_touch_updated_at() from public,anon,authenticated;
do $$
declare t text;
begin
 foreach t in array array['product_categories','brands','vendors','products','inventory_items','services','faqs','blog_posts','testimonials','team_members','job_listings']
 loop
  execute format('create trigger restgro_updated_at before update on public.%I for each row execute function public.restgro_touch_updated_at()',t);
 end loop;
end $$;
-- Trigger-only privileged function: fixed search path, no user-controlled relation names, no direct RPC access.
create function public.restgro_audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare row_data jsonb;
begin
 if tg_op='DELETE' then row_data=to_jsonb(old); else row_data=to_jsonb(new); end if;
 insert into public.audit_logs(actor_id,table_name,operation,record_id)
 values ((select auth.uid()),tg_table_name,tg_op,coalesce(row_data->>'id',row_data->>'user_id',row_data->>'product_id'));
 if tg_op='DELETE' then return old; else return new; end if;
end;
$$;
revoke all on function public.restgro_audit_change() from public,anon,authenticated;
do $$
declare t text;
begin
 foreach t in array array['staff_members','product_types','product_statuses','product_categories','product_tags','brands','brand_logos','brand_placements','vendors','products','product_vendors','inventory_items','product_images','product_category_assignments','product_tag_assignments','product_placements','product_specifications','services','faqs','blog_posts','testimonials','team_members','job_listings','migration_review']
 loop
  execute format('create trigger restgro_audit after insert or update or delete on public.%I for each row execute function public.restgro_audit_change()',t);
 end loop;
end $$;
commit;
