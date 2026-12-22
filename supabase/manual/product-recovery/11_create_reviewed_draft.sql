-- OPTIONAL TEMPLATE: explicitly choose reviewed unmatched URL keys and catalog group.
-- Do not run on all 88 candidates. Existing products are never overwritten.
begin;
with approved(key,catalog_group) as (
 values ('REPLACE-WITH-REVIEWED-KEY','equipment')
)
insert into public.products(key,name,catalog_group,status_id,publication_status)
select r.key,r.name,a.catalog_group,s.id,'draft'
from approved a join public.product_recovery r on r.key=a.key
join public.product_statuses s on s.key='unverified'
where a.catalog_group in ('equipment','furniture','new')
on conflict(key) do nothing;
commit;
-- After creation rerun 09_backfill_exact.sql. Review, attach media, verify price and stock, then publish individually.
