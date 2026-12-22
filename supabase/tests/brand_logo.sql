-- Disposable database with brand_storage_fixture.sql only.
begin;
insert into auth.users(id,email,aud,role)
 select ('bf000000-0000-4000-8000-00000000000'||i)::uuid,'brand'||i||'@example.invalid','authenticated','authenticated'
 from generate_series(1,5) i;
insert into public.staff_members(user_id,role,is_active) values
 ('bf000000-0000-4000-8000-000000000001','viewer',true),
 ('bf000000-0000-4000-8000-000000000002','editor',true),
 ('bf000000-0000-4000-8000-000000000003','admin',true),
 ('bf000000-0000-4000-8000-000000000004','admin',false);

do $$ declare
 b uuid:=(select id from public.brands where key='fixture-brand');
begin
 if (select count(*) from public.brand_logos where brand_id=b)<>2
    or (select count(*) from public.brand_placements where brand_id=b)<>3
    or (select count(*) from public.brand_placements where brand_id=b and fallback_src is null)<>2
    or not exists(select from public.brand_placements where brand_id=b and placement='vendor' and fallback_src like '%/fallback.webp')
 then raise exception 'Legacy cleanup or preservation failed'; end if;
 if has_function_privilege('anon','public.restgro_save_brand_logo(uuid,timestamptz,jsonb,text)','execute')
    or has_function_privilege('authenticated','public.restgro_brand_object_exists(text)','execute')
    or has_function_privilege('authenticated','public.restgro_check_brand_image()','execute')
    or has_table_privilege('authenticated','storage.objects','select')
 then raise exception 'Excessive grants'; end if;
end $$;

set local role anon;
do $$ begin
 if exists(select from public.brand_logos) or exists(select from public.brand_placements)
 then raise exception 'Draft images leaked'; end if;
end $$;

set local role authenticated;
do $$ declare
 base text:='https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/brands/';
 item jsonb:='{"key":"fixture-brand","name":"Updated","publication_status":"published"}';
 b uuid;
 stamp timestamptz;
 bad text;
 n integer;
begin
 foreach n in array array[1,4,5] loop
   perform set_config('request.jwt.claim.sub','bf000000-0000-4000-8000-00000000000'||n,true);
   begin
     perform public.restgro_save_brand_logo(null,null,item,base||'first.webp');
     raise exception 'Unauthorized RPC %',n;
   exception when insufficient_privilege then null; end;
   update public.brand_logos set alt='blocked';
   if found then raise exception 'Unauthorized direct update %',n; end if;
   begin
     insert into public.brands(key,name) values ('forbidden','Unauthorized');
     raise exception 'Unauthorized direct insert %',n;
   exception when insufficient_privilege then null; end;
   if n<>1 and exists(select from public.brand_logos) then raise exception 'Unauthorized draft read'; end if;
 end loop;

 perform set_config('request.jwt.claim.sub','bf000000-0000-4000-8000-000000000002',true);
 select id,updated_at into strict b,stamp from public.brands where key='fixture-brand';
 foreach bad in array array[null::text,'/assets/first.webp',
   replace(base,'iisnwaemlyoqlamayrid','other')||'first.webp',
   replace(base,'catalog-media','other')||'other.webp',
   base||'missing.webp',base||'other.webp',base||'first.webp?token=x',base||'first.webp#x',
   base||'../first.webp',base||'%2e%2e/first.webp',base||'first.svg'] loop
   begin
     perform public.restgro_save_brand_logo(b,stamp,item,bad);
     raise exception 'Accepted bad reference %',bad;
   exception when invalid_parameter_value then null; end;
 end loop;
 if not exists(select from public.brands where id=b and name='Fixture' and publication_status='draft')
 then raise exception 'Failed save changed brand'; end if;
 begin
   update public.brand_placements set fallback_src='/restgro/local.png' where brand_id=b;
   raise exception 'Local fallback accepted';
 exception when invalid_parameter_value then null; end;
 begin
   update public.brand_placements set logo_src=base||'missing.webp' where brand_id=b;
   raise exception 'Invalid placement accepted';
 exception when invalid_parameter_value then null; end;
 begin
   insert into public.brand_logos(brand_id,src) values(b,base||'missing.webp');
   raise exception 'Missing object accepted';
 exception when invalid_parameter_value then null; end;
 begin
   perform public.restgro_save_brand_logo(b,stamp-interval '1 minute',item,base||'second.webp');
   raise exception 'Stale edit accepted';
 exception when serialization_failure then null; end;
 perform public.restgro_save_brand_logo(b,stamp,item,base||'second.webp');
 if not exists(select from public.brand_logos where id='bd000000-0000-4000-8000-000000000001'
   and src=base||'second.webp' and sort_order=0)
   or (select count(*) from public.brand_placements where brand_id=b and logo_src=base||'second.webp')<>3
 then raise exception 'Tie break or placement replacement failed'; end if;
 delete from public.brand_logos where brand_id=b;
 if found then raise exception 'Editor deleted logo'; end if;

 perform set_config('request.jwt.claim.sub','bf000000-0000-4000-8000-000000000003',true);
 select updated_at into stamp from public.brands where id=b;
 perform public.restgro_save_brand_logo(b,stamp,item,base||'alternate.webp');
 if (select count(*) from public.brand_logos where brand_id=b)<>2
    or not exists(select from public.brand_logos where brand_id=b and sort_order=0 and src=base||'alternate.webp' and alt='Alternate')
    or not exists(select from public.brand_logos where brand_id=b and sort_order=1 and src=base||'second.webp')
    or not exists(select from public.audit_logs where table_name='brand_logos' and actor_id=auth.uid())
 then raise exception 'Promotion or audit failed'; end if;
 perform public.restgro_save_brand_logo(null,null,'{"key":"created","name":"Created","publication_status":"draft"}',base||'gone.webp');
end $$;

reset role;
delete from storage.objects where name='brands/gone.webp';
set local role authenticated;
do $$ declare b public.brands;
begin
 select * into strict b from public.brands where key='created';
 begin
   perform public.restgro_save_brand_logo(b.id,b.updated_at,to_jsonb(b),
   'https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/brands/gone.webp');
   raise exception 'Removed object reused';
 exception when invalid_parameter_value then null; end;
end $$;
set local role anon;
do $$ begin
 if (select count(*) from public.brand_logos)<>2 or (select count(*) from public.brand_placements)<>3
 then raise exception 'Public published visibility failed'; end if;
end $$;
rollback;
