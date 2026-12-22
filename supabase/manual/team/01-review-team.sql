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
