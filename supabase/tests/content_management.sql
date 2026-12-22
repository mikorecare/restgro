begin;
insert into auth.users(id,email,aud,role) values
('ca000000-0000-4000-8000-000000000001','cms-viewer@example.invalid','authenticated','authenticated'),
('ca000000-0000-4000-8000-000000000002','cms-editor@example.invalid','authenticated','authenticated');
insert into public.staff_members(user_id,role,is_active) values
('ca000000-0000-4000-8000-000000000001','viewer',true),
('ca000000-0000-4000-8000-000000000002','editor',true);
insert into public.product_statuses(id,key,name) values ('ca000000-0000-4000-8000-000000000003','test','Test');
set local role authenticated;
set local request.jwt.claim.sub='ca000000-0000-4000-8000-000000000001';
do $$ begin
 begin
 perform public.restgro_save_product('{}',null,null,'{}','{}','{}');
 raise exception 'Viewer edit';
 exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub='ca000000-0000-4000-8000-000000000002';
do $$ declare
 c uuid; t uuid; v uuid; pid uuid; stamp timestamptz;
begin
 insert into public.product_categories(key,name) values ('test','Category') returning id into c;
 insert into public.product_tags(key,name) values ('test','Tag') returning id into t;
 insert into public.vendors(key,name) values ('test','Vendor') returning id into v;
 pid:=public.restgro_save_product('{"key":"test","name":"Range","catalog_group":"equipment","currency":"USD","price_verified":false,"status_id":"ca000000-0000-4000-8000-000000000003","publication_status":"draft"}',null,null,array[c],array[t],array[v]);
 select updated_at into stamp from public.products where id=pid;
 begin
 perform public.restgro_save_product('{"name":"Changed"}',pid,stamp,'{}',array[gen_random_uuid()],'{}');
 raise exception 'Bad relationship accepted';
 exception when foreign_key_violation then null; end;
 if not exists(select from public.product_category_assignments where product_id=pid) or not exists(select from public.products where id=pid and name='Range') then raise exception 'Partial change'; end if;
 perform public.restgro_save_product('{"publication_status":"published"}',pid,stamp,'{}','{}',array[v]);
 if exists(select from public.product_tag_assignments where product_id=pid) then raise exception 'Tag still attached'; end if;
end $$;
set local role anon;
do $$ begin
 if not exists(select from public.products where key='test') then raise exception 'Missing publication'; end if;
 begin perform public.restgro_save_product('{}',null,null,'{}','{}','{}'); raise exception 'Anon RPC'; exception when insufficient_privilege then null; end;
end $$;
rollback;
