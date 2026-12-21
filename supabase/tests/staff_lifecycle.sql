-- Disposable database only. Never point these fixture tests at the hosted project.
begin;
insert into auth.users(id,email,aud,role,email_confirmed_at)
select ('fa000000-0000-4000-8000-00000000000'||n)::uuid,'test'||n||'@example.invalid','authenticated','authenticated',now()
from generate_series(1,6) n;
insert into public.staff_members(user_id,role,is_active)
select id,case email when 'test1@example.invalid' then 'admin' when 'test2@example.invalid' then 'editor' else 'viewer' end,
email<>'test4@example.invalid' from auth.users where email in ('test1@example.invalid','test2@example.invalid','test3@example.invalid','test4@example.invalid');

set local role anon;
do $$begin
 perform public.restgro_staff_command(gen_random_uuid(),'list',gen_random_uuid(),'{}');
 raise exception 'anonymous RPC access';
exception when insufficient_privilege then null; end$$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','fa000000-0000-4000-8000-000000000001',true);
do $$begin
 if (select count(*) from public.staff_members)<>1 then raise exception 'staff directory leaked'; end if;
 begin perform public.restgro_staff_command(auth.uid(),'list',gen_random_uuid(),'{}');raise exception 'admin browser RPC access';
 exception when insufficient_privilege then null; end;
 begin delete from restgro_staff.events;raise exception 'audit tampering';
 exception when insufficient_privilege then null; end;
 begin perform * from restgro_staff.invites;raise exception 'invites leaked';
 exception when insufficient_privilege then null; end;
end$$;
reset role;
do $$begin
 begin delete from auth.users where email='test1@example.invalid'; raise exception 'last admin deletion';
 exception when check_violation then null; end;
 begin update public.staff_members set role='viewer' where role='admin'; raise exception 'last admin demotion';
 exception when check_violation then null; end;
end$$;
set local role service_role;
do $$
declare a uuid:='fa000000-0000-4000-8000-000000000001';
 b uuid:='fa000000-0000-4000-8000-000000000002';
 c uuid:='fa000000-0000-4000-8000-000000000005';
 d uuid:='fa000000-0000-4000-8000-000000000006';
 req uuid:=gen_random_uuid();
 x jsonb; y jsonb; v uuid;
begin
 foreach v in array array[b,'fa000000-0000-4000-8000-000000000003'::uuid,'fa000000-0000-4000-8000-000000000004'::uuid,c] loop
  begin perform public.restgro_staff_command(v,'list',gen_random_uuid(),'{}');raise exception 'unauthorized list';
  exception when insufficient_privilege then null; end;
  begin perform public.restgro_staff_command(v,'edit',gen_random_uuid(),jsonb_build_object('id',v,'role','admin','active',true,'revision',1));raise exception 'self promotion';
  exception when insufficient_privilege then null; end;
 end loop;
 begin perform public.restgro_staff_command(a,'edit',gen_random_uuid(),jsonb_build_object('id',a,'role','viewer','active',false,'revision',1));
 raise exception 'self deactivation allowed';
 exception when raise_exception then if sqlerrm<>'self or stale edit' then raise; end if; end;
 x:=jsonb_build_object('id',b,'revision',1,'active',false,'role','viewer');
 perform public.restgro_staff_command(a,'edit',req,x);
 begin perform public.restgro_staff_command(a,'edit',req,x);raise exception 'duplicate request accepted';
 exception when unique_violation then null; end;
 begin perform public.restgro_staff_command(a,'edit',gen_random_uuid(),x);raise exception 'stale edit accepted';
 exception when raise_exception then if sqlerrm<>'self or stale edit' then raise; end if; end;
 perform public.restgro_staff_command(a,'edit',gen_random_uuid(),x||'{"revision":2,"active":true}');
 x:=public.restgro_staff_command(a,'invite',gen_random_uuid(),jsonb_build_object('email','test5@example.invalid','role','editor','proof',repeat('a',64)));
 perform public.restgro_staff_command(a,'sent',gen_random_uuid(),x);
 x:=x||jsonb_build_object('proof',repeat('a',64),'role','admin');
 begin perform public.restgro_staff_command(d,'accept',gen_random_uuid(),x);raise exception 'wrong identity';
 exception when no_data_found then null; end;
 perform public.restgro_staff_command(c,'accept',gen_random_uuid(),x);
 begin perform public.restgro_staff_command(c,'accept',gen_random_uuid(),x);raise exception 'invitation replay';
 exception when no_data_found then null; end;
 y:=public.restgro_staff_command(a,'invite',gen_random_uuid(),jsonb_build_object('email','test6@example.invalid','role','viewer','proof',repeat('b',64)));
 perform public.restgro_staff_command(a,'failed',gen_random_uuid(),y);
 begin perform public.restgro_staff_command(a,'resend',gen_random_uuid(),y);raise exception 'no cooldown';
 exception when raise_exception then if sqlerrm<>'send limit' then raise; end if; end;
end $$;
reset role;
update restgro_staff.invites set sent_at=now()-interval '2 minutes' where state='failed';
do $$declare
 a uuid:='fa000000-0000-4000-8000-000000000001';
 d uuid:='fa000000-0000-4000-8000-000000000006';
 x jsonb;
begin
 if not exists(select from public.staff_members where role='editor' and user_id='fa000000-0000-4000-8000-000000000005')
 or not exists(select from restgro_staff.events where actor=a and old_role='editor' and not new_active)
 then raise exception 'role or audit failure'; end if;
 select jsonb_build_object('id',id,'revision',1,'proof',repeat('c',64)) into x from restgro_staff.invites where state='failed';
 x:=public.restgro_staff_command(a,'resend',gen_random_uuid(),x)||jsonb_build_object('proof',repeat('c',64));
 perform public.restgro_staff_command(a,'sent',gen_random_uuid(),x);
 begin perform public.restgro_staff_command(d,'accept',gen_random_uuid(),x||'{"revision":1}');raise exception 'stale generation';
 exception when no_data_found then null; end;
 update restgro_staff.invites set expires_at=now()-interval '1 minute' where user_id=d;
 begin perform public.restgro_staff_command(d,'accept',gen_random_uuid(),x);raise exception 'expired';
 exception when no_data_found then null; end;
 update restgro_staff.invites set expires_at=now()+interval '1 minute' where user_id=d;
 perform public.restgro_staff_command(a,'cancel',gen_random_uuid(),x);
 begin perform public.restgro_staff_command(d,'accept',gen_random_uuid(),x);raise exception 'cancelled';
 exception when no_data_found then null; end;
 if public.restgro_staff_command(a,'list',gen_random_uuid(),'{}')::text like '%'||repeat('c',64)||'%'
 then raise exception 'proof leak'; end if;
end$$;
rollback;
