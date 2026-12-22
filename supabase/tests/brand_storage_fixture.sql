-- Disposable run-local.mjs database only. Never run against Supabase.
create schema storage;
create table storage.buckets(id text primary key, public boolean);
create table storage.objects(bucket_id text, name text, primary key(bucket_id,name));
alter table storage.objects enable row level security;
alter table storage.buckets enable row level security;
insert into storage.buckets values ('catalog-media',true),('other',true);
insert into storage.objects values ('other','brands/other.webp');
-- Invalid keys must fail even if matching metadata happens to exist.
insert into storage.objects select 'catalog-media','brands/'||n
  from unnest(array['first.webp?token=x','first.webp#x','../first.webp','%2e%2e/first.webp','first.svg']) n;
insert into storage.objects select 'catalog-media','brands/'||n||'.webp'
  from unnest(array['first','alternate','second','fallback','gone']) n;

-- Two tied source logos in reverse ID order. Only invalid fallbacks may change
-- at migration time.
do $$ declare
 b uuid;
 base text:='https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/brands/';
begin
 insert into public.brands(key,name) values ('fixture-brand','Fixture') returning id into b;
 insert into public.brand_logos(id,brand_id,src,alt,sort_order) values
 ('bd000000-0000-4000-8000-000000000002',b,base||'alternate.webp','Alternate',0),
 ('bd000000-0000-4000-8000-000000000001',b,base||'first.webp','Primary',0);
 insert into public.brand_placements(brand_id,placement,logo_src,fallback_src,sort_order) values
 (b,'home',base||'first.webp','/assets/old.png',0),
 (b,'shop',base||'first.webp','https://other.invalid/logo.png',0),
 (b,'vendor',base||'first.webp',base||'fallback.webp',0);
end $$;
