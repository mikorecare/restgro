begin;

-- The project origin is pinned to src/config/catalog-media.json. Reject encoded
-- separators, dot segments, query strings and fragments instead of decoding them.
-- This helper has no client grants. Only the trigger owner reads Storage metadata.
create function public.restgro_brand_object_exists(ref text)
returns boolean language sql stable security invoker set search_path = '' as $$
  with path as (
    select 'https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/'::text as prefix
  )
  select exists (
    select 1 from path p
    join storage.objects o on o.bucket_id='catalog-media'
      and o.name=substr(ref,length(p.prefix)+1)
    join storage.buckets b on b.id=o.bucket_id and b.public
    where starts_with(ref,p.prefix)
      and o.name collate "C" ~ '^[a-zA-Z0-9_-][a-zA-Z0-9._-]*(/[a-zA-Z0-9_-][a-zA-Z0-9._-]*)*$'
      and o.name collate "C" ~* '\.(webp|png|jpe?g|gif|avif)$'
  )
$$;
revoke all on function public.restgro_brand_object_exists(text)
  from public,anon,authenticated,service_role;

-- Fail closed if the migration owner cannot see the complete preflight data.
-- No primary or placement record is deleted or silently substituted.
set local row_security = off;
lock table public.brands, public.brand_logos, public.brand_placements in share row exclusive mode;
do $$
begin
  if exists (select from pg_catalog.pg_class where oid in
      ('public.brands'::regclass,'public.brand_logos'::regclass,'public.brand_placements'::regclass)
      and not relrowsecurity) then
    raise exception 'Brand tables require the foundation RLS policies';
  end if;
  if not exists (select from storage.buckets where id='catalog-media' and public) then
    raise exception 'Public catalog-media bucket required';
  end if;
  if exists (select from public.brand_logos where not public.restgro_brand_object_exists(src))
     or exists (select from public.brand_placements where not public.restgro_brand_object_exists(logo_src)) then
    raise exception 'Resolve invalid or missing brand logo objects before applying this migration';
  end if;
end $$;
update public.brand_placements set fallback_src=null
  where fallback_src is not null and not public.restgro_brand_object_exists(fallback_src);
set local row_security = on;

-- AFTER triggers also cover direct media-library edits. RLS checks the source
-- write first. The trigger cannot write data or expose Storage listing access.
create function public.restgro_check_brand_image()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name='brand_logos' then
    if public.restgro_brand_object_exists(new.src) then return new; end if;
  elsif tg_table_name='brand_placements' then
    if public.restgro_brand_object_exists(new.logo_src)
       and (new.fallback_src is null or public.restgro_brand_object_exists(new.fallback_src)) then
      return new;
    end if;
  end if;
  raise exception 'Invalid or missing catalog image' using errcode='22023';
end $$;
revoke all on function public.restgro_check_brand_image()
  from public,anon,authenticated,service_role;
create trigger restgro_validate_brand_logo after insert or update of src
  on public.brand_logos for each row execute function public.restgro_check_brand_image();
create trigger restgro_validate_brand_placement after insert or update of logo_src,fallback_src
  on public.brand_placements for each row execute function public.restgro_check_brand_image();

-- Keep brand details, primary artwork and all existing public display slots in sync.
-- Security invoker keeps normal table grants, audit triggers and staff RLS in force.
create function public.restgro_save_brand_logo(
  target uuid, expected timestamptz, item jsonb, replacement text
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  chosen uuid;
  primary_id uuid;
  previous text;
begin
  if not public.restgro_can_edit() then
    raise exception 'Editor required' using errcode='42501';
  end if;
  if replacement is null then
    raise exception 'Invalid catalog image' using errcode='22023';
  end if;
  if target is null then
    insert into public.brands(key,name,description,publication_status)
      values(item->>'key',item->>'name',item->>'description',item->>'publication_status')
      returning id into target;
  else
    perform 1 from public.brands where id=target and updated_at=expected for update;
    if not found then raise exception 'Brand changed' using errcode='40001'; end if;
    update public.brands set key=item->>'key',name=item->>'name',
      description=item->>'description',publication_status=item->>'publication_status'
      where id=target and updated_at=expected;
    if not found then raise exception 'Brand changed' using errcode='40001'; end if;
  end if;

  perform 1 from public.brand_logos where brand_id=target order by id for update;
  select id,src into primary_id,previous from public.brand_logos where brand_id=target
    order by sort_order,id limit 1;
  select id into chosen from public.brand_logos
    where brand_id=target and src=replacement;
  if primary_id is null then
    insert into public.brand_logos(brand_id,src,alt)
      values(target,replacement,item->>'name') returning id into chosen;
  else
    -- Revalidate an existing alternate even if its stored URL did not change.
    chosen:=coalesce(chosen,primary_id);
    update public.brand_logos set src=replacement,
      alt=case when src=replacement then alt else item->>'name' end
      where brand_id=target and id=chosen;
  end if;
  with ranked as (
    select id,(row_number() over(order by (id=chosen) desc,sort_order,id)-1)::integer as rank
    from public.brand_logos where brand_id=target
  )
  update public.brand_logos l set sort_order=r.rank
    from ranked r where l.id=r.id and l.sort_order<>r.rank;
  update public.brand_placements set logo_src=replacement,
    fallback_src=case when fallback_src in (previous,logo_src,replacement)
      then null else fallback_src end
    where brand_id=target;
  return target;
end $$;
revoke all on function public.restgro_save_brand_logo(uuid,timestamptz,jsonb,text) from public,anon,authenticated,service_role;
grant execute on function public.restgro_save_brand_logo(uuid,timestamptz,jsonb,text) to authenticated;
commit;
