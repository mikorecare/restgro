-- Public coarse stock only. No inventory counts, locations, or reservations are granted.
begin;
create function public.restgro_variant_stock(public.product_variants)
returns text language sql stable security definer set search_path='' as $$
 select case
   when s.key='sold' or v.availability='sold' then 'out_of_stock'
   when s.key='reserved' or v.availability='reserved' then 'reserved'
   when exists(select 1 from public.product_variant_inventory i where i.variant_id=v.id and i.quantity_on_hand>coalesce(i.quantity_reserved,0)) then 'in_stock'
   when exists(select 1 from public.product_variant_inventory i where i.variant_id=v.id)
    and not exists(select 1 from public.product_variant_inventory i where i.variant_id=v.id and i.quantity_on_hand is null) then 'out_of_stock'
   else 'unknown' end
 from public.product_variants v join public.products p on p.id=v.product_id
 join public.product_statuses s on s.id=p.status_id
 where v.id=($1).id and v.is_active and p.publication_status='published'
$$;
create function public.restgro_product_stock(public.products)
returns text language sql stable security definer set search_path='' as $$
 select case
  when s.key='sold' then 'out_of_stock'
  when s.key='reserved' then 'reserved'
  when p.product_kind='grouped' then 'unknown'
  when p.product_kind='variable' then
    case when exists(select 1 from public.product_variants v where v.product_id=p.id and v.is_active and public.restgro_variant_stock(v)='in_stock') then 'in_stock'
         when exists(select 1 from public.product_variants v where v.product_id=p.id and v.is_active)
          and not exists(select 1 from public.product_variants v where v.product_id=p.id and v.is_active and public.restgro_variant_stock(v) is distinct from 'out_of_stock') then 'out_of_stock'
         else 'unknown' end
  when exists(select 1 from public.inventory_items i where i.product_id=p.id and i.quantity_on_hand>coalesce(i.quantity_reserved,0)) then 'in_stock'
  when exists(select 1 from public.inventory_items i where i.product_id=p.id)
    and not exists(select 1 from public.inventory_items i where i.product_id=p.id and i.quantity_on_hand is null) then 'out_of_stock'
  else 'unknown' end
 from public.products p join public.product_statuses s on s.id=p.status_id
 where p.id=($1).id and p.publication_status='published'
$$;
revoke all on function public.restgro_variant_stock(public.product_variants),public.restgro_product_stock(public.products) from public,anon,authenticated,service_role;
grant execute on function public.restgro_variant_stock(public.product_variants),public.restgro_product_stock(public.products) to anon,authenticated;
notify pgrst,'reload schema';
commit;
