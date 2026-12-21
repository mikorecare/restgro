-- Run as project owner in SQL Editor, AFTER creating/inviting and verifying the actual
-- staff user in Authentication > Users. Replace ONLY the UUID below with their User UID.
-- Do not use email/password credentials or auth user metadata to assign privileges.
-- This file intentionally does not grant anything until a real existing UUID is substituted.
begin;
do $$
declare target_user uuid := null; -- e.g. 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'
begin
 if target_user is null then raise exception 'Replace null with the actual Auth user UUID first'; end if;
 if not exists(select 1 from auth.users where id=target_user and email_confirmed_at is not null) then
  raise exception 'Auth user missing or email not confirmed';
 end if;
 insert into public.staff_members(user_id,role,is_active) values(target_user,'admin',true);
 -- Duplicate membership fails rather than silently elevating an existing member.
end $$;
commit;
