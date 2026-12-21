-- Forward only. The service verifies the bearer with Auth before supplying p_actor.
begin;
create schema restgro_staff;
revoke all on schema restgro_staff from public, anon, authenticated, service_role;

alter table public.staff_members add column revision integer not null default 1;
create table restgro_staff.guard (singleton boolean primary key check(singleton), epoch bigint not null);
insert into restgro_staff.guard values(true,0);

create table restgro_staff.invites (
 id uuid primary key default gen_random_uuid(),
 email text not null check(email=lower(btrim(email)) and length(email) between 3 and 254),
 user_id uuid, inviter uuid not null, role text not null check(role in ('admin','editor','viewer')),
 state text not null check(state in ('sending','pending','accepted','cancelled','failed','expired')),
 generation integer not null default 1, proof text check(proof ~ '^[0-9a-f]{64}$'),
 sent_at timestamptz not null default now(), expires_at timestamptz not null,
 check(state <> 'pending' or (user_id is not null and proof is not null))
);
create unique index one_live_email on restgro_staff.invites(email) where state in ('sending','pending');
create unique index one_live_user on restgro_staff.invites(user_id) where state in ('sending','pending');
create table restgro_staff.events (
 seq bigint generated always as identity primary key,
 occurred_at timestamptz not null default clock_timestamp(), actor uuid not null,
 request_id uuid not null unique, action text not null, target uuid, invitation uuid,
 old_role text, new_role text, old_active boolean, new_active boolean
);
create index staff_event_actor on restgro_staff.events(actor,occurred_at);
alter table restgro_staff.guard enable row level security;
alter table restgro_staff.invites enable row level security;
alter table restgro_staff.events enable row level security;
revoke all on all tables in schema restgro_staff from public, anon, authenticated, service_role;

-- Serialize even owner updates and auth.users cascades. A real tuple update also
-- causes stale repeatable-read transactions to abort rather than lose both admins.
create function restgro_staff.protect() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 update restgro_staff.guard set epoch=epoch+1;
 if tg_op='UPDATE' then
   if new.user_id<>old.user_id then raise exception 'immutable membership'; end if;
   new.revision:=old.revision+1;
 end if;
 if tg_op<>'INSERT' and old.is_active and old.role='admin'
    and (tg_op='DELETE' or not new.is_active or new.role<>'admin')
    and not exists(select from public.staff_members where is_active and role='admin' and user_id<>old.user_id)
 then raise exception 'last administrator' using errcode='23514'; end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
revoke all on function restgro_staff.protect() from public,anon,authenticated,service_role;
create trigger protect_staff before insert or update or delete on public.staff_members
for each row execute function restgro_staff.protect();

create function public.restgro_staff_command(p_actor uuid,p_action text,p_request uuid,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 m public.staff_members%rowtype;
 i restgro_staff.invites%rowtype;
 target_id uuid:=(p_data->>'id')::uuid;
 wanted text:=p_data->>'role';
 addr text:=lower(btrim(p_data->>'email'));
 identity_id uuid;
 confirmed boolean;
 answer jsonb:='{}';
 active boolean:=(p_data->>'active')::boolean;
begin
 if p_actor is null or p_request is null or p_action is null then raise insufficient_privilege; end if;
 if p_action<>'list' then update restgro_staff.guard set epoch=epoch+1; end if;
 if p_action<>'accept' and not exists(select from public.staff_members where user_id=p_actor and role='admin' and is_active)
 then raise insufficient_privilege; end if;
 if p_action='list' then
   return jsonb_build_object(
    'members',coalesce((select jsonb_agg(jsonb_build_object('id',s.user_id,'email',coalesce(u.email,'Unavailable'),
      'role',s.role,'active',s.is_active,'revision',s.revision) order by s.created_at,s.user_id)
      from public.staff_members s join auth.users u on u.id=s.user_id),'[]'),
    'invites',coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'email',v.email,'role',v.role,
      'revision',v.generation,'state',case when v.expires_at<=now() then 'expired' else v.state end,
      'expires',v.expires_at) order by v.sent_at desc)
      from restgro_staff.invites v where v.state not in ('accepted','cancelled')),'[]'),
    'events',coalesce((select jsonb_agg(to_jsonb(e) order by e.seq desc) from
     (select * from restgro_staff.events order by seq desc limit 50) e),'[]'));
 end if;
 if exists(select from restgro_staff.events where request_id=p_request) then
   raise exception 'duplicate request' using errcode='23505';
 end if;
 if p_action='edit' then
   select * into strict m from public.staff_members where user_id=target_id;
   if p_actor=target_id or m.revision is distinct from (p_data->>'revision')::integer
   then raise exception 'self or stale edit'; end if;
   update public.staff_members set role=wanted,is_active=active where user_id=target_id;
   -- An old invitation must not become usable again if its issuer regains admin.
   if m.role='admin' and (not active or wanted<>'admin') then
     with withdrawn as (
       update restgro_staff.invites set state='cancelled',proof=null
       where inviter=target_id and state in ('pending','sending') returning *
     )
     insert into restgro_staff.events(actor,request_id,action,target,invitation,new_role)
      select p_actor,gen_random_uuid(),'issuer_revoked',user_id,id,role from withdrawn;
   end if;
   insert into restgro_staff.events(actor,request_id,action,target,old_role,new_role,old_active,new_active)
    values(p_actor,p_request,p_action,target_id,m.role,wanted,m.is_active,active);
   return answer;
 end if;
 if p_action in ('invite','resend') then
   if (select count(*) from restgro_staff.events where actor=p_actor and action in ('invite','resend')
       and occurred_at>now()-interval '1 hour')>=20 then raise exception 'send limit'; end if;
   if p_action='resend' then
     select * into strict i from restgro_staff.invites where id=target_id and state not in ('cancelled','accepted')
       and generation=(p_data->>'revision')::integer;
     addr:=i.email;
   end if;
   if exists(select from restgro_staff.invites where email=addr and sent_at>now()-interval '60 seconds')
   then raise exception 'send limit'; end if;
   select id,email_confirmed_at is not null into identity_id,confirmed from auth.users
    where lower(email)=addr and deleted_at is null and not is_sso_user;
   if exists(select from public.staff_members where user_id=identity_id) then raise exception 'membership exists'; end if;
   if i.user_id is not null and identity_id is distinct from i.user_id then raise exception 'identity changed'; end if;
   if p_action='invite' then
     if exists(select from restgro_staff.invites where email=addr and state not in ('accepted','cancelled'))
     then raise exception 'use resend'; end if;
     insert into restgro_staff.invites(email,user_id,inviter,role,state,proof,expires_at)
       values(addr,identity_id,p_actor,wanted,'sending',p_data->>'proof',now()+interval '1 hour') returning * into i;
   else
     update restgro_staff.invites set state='sending',generation=generation+1,proof=p_data->>'proof',
      user_id=identity_id,inviter=p_actor,sent_at=now(),expires_at=now()+interval '1 hour'
      where id=target_id returning * into i;
   end if;
   answer:=jsonb_build_object('id',i.id,'revision',i.generation,'email',addr,'user',identity_id,'confirmed',coalesce(confirmed,false));
 elsif p_action='accept' then
   select * into strict i from restgro_staff.invites where id=target_id and state='pending'
     and expires_at>clock_timestamp() and proof=p_data->>'proof' and user_id=p_actor
     and generation=(p_data->>'revision')::integer;
   if not exists(select from auth.users where id=p_actor and lower(email)=i.email and email_confirmed_at is not null
      and deleted_at is null)
      or not exists(select from public.staff_members where user_id=i.inviter and role='admin' and is_active)
   then raise insufficient_privilege; end if;
   insert into public.staff_members(user_id,role,is_active) values(p_actor,i.role,true);
   update restgro_staff.invites set state='accepted',proof=null where id=i.id;
 elsif p_action in ('cancel','sent','failed') then
   select * into strict i from restgro_staff.invites where id=target_id
     and generation=(p_data->>'revision')::integer and state not in ('accepted','cancelled');
   if p_action<>'cancel' and (i.state<>'sending' or i.inviter<>p_actor) then raise exception 'stale send'; end if;
   if p_action='sent' then
     select id into strict identity_id from auth.users where id=(p_data->>'user')::uuid and lower(email)=i.email and deleted_at is null;
     if i.user_id is not null and i.user_id<>identity_id then raise exception 'identity mismatch'; end if;
     update restgro_staff.invites set state='pending',user_id=identity_id where id=i.id returning * into i;
   else
     update restgro_staff.invites set state=case when p_action='failed' then 'failed' else 'cancelled' end,
      proof=null where id=i.id;
   end if;
 else raise insufficient_privilege; end if;
 insert into restgro_staff.events(actor,request_id,action,target,invitation,new_role,new_active)
 values(p_actor,p_request,p_action,i.user_id,i.id,i.role,case when p_action='accept' then true end);
 return answer;
end $$;
revoke all on function public.restgro_staff_command(uuid,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.restgro_staff_command(uuid,text,uuid,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
