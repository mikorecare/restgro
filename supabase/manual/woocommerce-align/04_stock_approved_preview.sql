-- OPTIONAL; use only after verifying the current stock and physical warehouse.
begin;
set local row_security=off;
set local lock_timeout='8s';
lock table public.products,public.product_variants,public.inventory_items,public.product_variant_inventory in share row exclusive mode;
create temp table approved_stock(product_key text,variant_key text not null default '',location_label text not null check(btrim(location_label)<>''),quantity integer not null check(quantity between 0 and 99998),primary key(product_key,variant_key)) on commit drop;
-- Add individually verified rows, not aggregate/grouped parent inventory.
-- insert into approved_stock values ('example-product-slug','','actual warehouse',4);
-- insert into approved_stock values ('example-parent-slug','actual-existing-variant-key','actual warehouse',2);
do $$ begin
 if exists(select 1 from approved_stock a left join public.products p on p.key=a.product_key
 left join public.product_variants v on v.product_id=p.id and v.key=a.variant_key
 where p.id is null or (a.variant_key='' and p.product_kind<>'simple') or (a.variant_key<>'' and v.id is null)) then
 raise exception 'Invalid or grouped/variable parent stock approval'; end if;
end $$;
create temp table results(action text,total bigint) on commit drop;
with u as (
 update public.inventory_items i set quantity_on_hand=a.quantity from approved_stock a join public.products p on p.key=a.product_key
 where a.variant_key='' and i.product_id=p.id and i.location_label=a.location_label and i.quantity_on_hand is null
 and (select count(*) from public.inventory_items x where x.product_id=p.id)=1 returning i.id
) insert into results select 'filled_existing_simple_balance',count(*) from u;
with u as (
 insert into public.inventory_items(product_id,location_label,quantity_on_hand)
 select p.id,a.location_label,a.quantity from approved_stock a join public.products p on p.key=a.product_key
 where a.variant_key='' and not exists(select 1 from public.inventory_items i where i.product_id=p.id) returning id
) insert into results select 'new_simple_balance',count(*) from u;
with u as (
 update public.product_variant_inventory i set quantity_on_hand=a.quantity from approved_stock a join public.products p on p.key=a.product_key join public.product_variants v on v.product_id=p.id and v.key=a.variant_key
 where i.variant_id=v.id and i.location_label=a.location_label and i.quantity_on_hand is null and (select count(*) from public.product_variant_inventory x where x.variant_id=v.id)=1 returning i.id
) insert into results select 'filled_existing_variant_balance',count(*) from u;
with u as (
 insert into public.product_variant_inventory(variant_id,location_label,quantity_on_hand)
 select v.id,a.location_label,a.quantity from approved_stock a join public.products p on p.key=a.product_key join public.product_variants v on v.product_id=p.id and v.key=a.variant_key
 where not exists(select 1 from public.product_variant_inventory i where i.variant_id=v.id) returning id
) insert into results select 'new_variant_balance',count(*) from u;
select jsonb_build_object('approved',(select count(*) from approved_stock),'changes',(select jsonb_object_agg(action,total) from results)) as stock_preview;
rollback;
