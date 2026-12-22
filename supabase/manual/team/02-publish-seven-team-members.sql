-- Run only after reviewing these seven existing public-facing team profiles.
-- No INSERT, DELETE, photo replacement, RLS change, or schema change.
begin;
set local row_security = off;
do $$
declare
  targets constant uuid[] := array[
    '22a6920b-f0d3-51ac-a328-8e98816c8f43',
    '3aa045b8-c100-5752-813b-95ce6fb713b7',
    '41e669e4-3c73-5832-b61c-3f9b06b0835f',
    '52e30147-ee3f-5650-859f-f8bbd91d48f7',
    '8c37669b-df26-5d8c-bc9a-aa5d7b6ad25a',
    'c7220bdd-07ab-59f5-b41c-441b4c2acfdf',
    'e17e589f-a9f9-57ed-aa09-ccc4d76d1f1c'
  ]::uuid[];
begin
  perform 1 from public.team_members where id=any(targets) order by id for update;
  if (select count(*) from public.team_members where id=any(targets)) <> 7 then
    raise exception 'Expected all seven existing team records; review before publishing';
  end if;
  if exists (
    select 1 from public.team_members t where t.id=any(targets)
    and (
      t.publication_status not in ('draft','published')
      or nullif(btrim(t.name),'') is null
      or nullif(btrim(t.position),'') is null
      or nullif(btrim(t.bio),'') is null
      or not exists (
        select 1 from storage.objects o join storage.buckets b on b.id=o.bucket_id
        where b.id='catalog-media' and b.public
        and t.photo_src = 'https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/' || o.name
        and o.name collate "C" ~ '^[a-zA-Z0-9_-][a-zA-Z0-9._-]*(/[a-zA-Z0-9_-][a-zA-Z0-9._-]*)*$'
        and o.name collate "C" ~* '\.(webp|png|jpe?g|gif|avif)$'
      )
    )
  ) then
    raise exception 'Archived record, missing content, or invalid/missing Storage object; review before publishing';
  end if;
  update public.team_members set publication_status='published'
    where id=any(targets) and publication_status='draft';
end $$;
commit;

-- Read-only: check publication, URL and object metadata.
select t.id, t.name, t.position, t.sort_order, t.publication_status, t.photo_src,
  exists (
    select 1 from storage.objects o join storage.buckets b on b.id=o.bucket_id
    where b.id='catalog-media' and b.public
    and t.photo_src = 'https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/' || o.name
    and o.name collate "C" ~ '^[a-zA-Z0-9_-][a-zA-Z0-9._-]*(/[a-zA-Z0-9_-][a-zA-Z0-9._-]*)*$'
    and o.name collate "C" ~* '\.(webp|png|jpe?g|gif|avif)$'
  ) as valid_public_storage_object
from public.team_members t order by t.sort_order,t.id;
