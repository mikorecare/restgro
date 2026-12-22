-- OPTIONAL: only after staff independently verify current quantities.
-- First set stock_approved=true on individually reviewed product_recovery rows.
-- This inserts only known quantities when NO balance exists; no overwrite/reservation/status updates.
begin;
insert into public.inventory_items(product_id,location_label,quantity_on_hand)
select p.id,'Verified legacy import',(r.source_payload->>'source_quantity')::integer
from public.product_recovery r join public.products p on p.key=r.key
where r.stock_approved and jsonb_typeof(r.source_payload->'source_quantity')='number'
 and (r.source_payload->>'source_quantity')::integer between 0 and 99998
 and not exists(select 1 from public.inventory_items i where i.product_id=p.id)
on conflict do nothing;
insert into public.product_variant_inventory(variant_id,location_label,quantity_on_hand)
select v.id,'Verified legacy import',(a.item->>'source_quantity')::integer
from public.product_recovery r join public.products p on p.key=r.key
cross join lateral jsonb_array_elements(r.source_payload->'variants') a(item)
join public.product_variants v on v.product_id=p.id and v.key=a.item->>'key'
where r.stock_approved and jsonb_typeof(a.item->'source_quantity')='number'
 and (a.item->>'source_quantity')::integer between 0 and 99998
 and not exists(select 1 from public.product_variant_inventory i where i.variant_id=v.id)
on conflict do nothing;
commit;
