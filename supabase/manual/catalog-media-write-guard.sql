-- Run AFTER creating a dedicated public catalog-media bucket in the Dashboard.
-- This one-time additive guard does not grant access, and does not change other buckets.
-- No direct INSERT/UPDATE of storage metadata. Uploads use the supported Storage API.
begin;
do $$
begin
 if not exists(select 1 from storage.buckets where id='catalog-media' and public) then
  raise exception 'Create public catalog-media bucket first';
 end if;
end $$;
-- Restrictive policies cannot be overridden by another permissive browser policy.
-- Privileged server/service role bypasses RLS; public URL reads remain public.
create policy restgro_catalog_block_client_insert on storage.objects as restrictive
 for insert to anon,authenticated with check (bucket_id is distinct from 'catalog-media');
create policy restgro_catalog_block_client_update on storage.objects as restrictive
 for update to anon,authenticated using (bucket_id is distinct from 'catalog-media')
 with check (bucket_id is distinct from 'catalog-media');
create policy restgro_catalog_block_client_delete on storage.objects as restrictive
 for delete to anon,authenticated using (bucket_id is distinct from 'catalog-media');
create policy restgro_catalog_bucket_block_client_insert on storage.buckets as restrictive
 for insert to anon,authenticated with check (id is distinct from 'catalog-media');
create policy restgro_catalog_bucket_block_client_update on storage.buckets as restrictive
 for update to anon,authenticated using (id is distinct from 'catalog-media')
 with check (id is distinct from 'catalog-media');
create policy restgro_catalog_bucket_block_client_delete on storage.buckets as restrictive
 for delete to anon,authenticated using (id is distinct from 'catalog-media');
commit;

-- Verify these six policies and inspect existing policies. Do not add a broad allow policy.
select schemaname,tablename,policyname,permissive,roles,cmd
from pg_policies where schemaname='storage'
and tablename in ('objects','buckets') order by tablename,policyname;
