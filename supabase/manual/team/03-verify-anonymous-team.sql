-- Test the actual anonymous role, without changing permissions.
begin;
set local role anon;
select id,name,position,photo_src,sort_order,publication_status
from public.team_members
order by sort_order,id;
rollback;
