-- Run after 20261223000800_public_catalog_stock.sql. Read-only hosted check.
begin;
set local role anon;
select jsonb_build_object(
 'anonymous_product_inventory_table_select',has_table_privilege(current_user,'public.inventory_items','SELECT'),
 'anonymous_variant_inventory_table_select',has_table_privilege(current_user,'public.product_variant_inventory','SELECT'),
 'anonymous_import_review_table_select',has_table_privilege(current_user,'public.product_import_stock_review','SELECT'),
 'anonymous_visible_nonpublished',(select count(*) from public.products where publication_status<>'published'),
 'anonymous_visible_inactive_variants',(select count(*) from public.product_variants where not is_active),
 'published_stock_statuses',(select coalesce(jsonb_object_agg(status,qty),'{}') from
   (select coalesce(public.restgro_product_stock(p),'unknown') status,count(*) qty from public.products p where p.publication_status='published' group by 1) x),
 'variant_stock_statuses',(select coalesce(jsonb_object_agg(status,qty),'{}') from
   (select coalesce(public.restgro_variant_stock(v),'unknown') status,count(*) qty from public.product_variants v where v.is_active group by 1) x),
 'nonexistent_product_status',public.restgro_product_stock(jsonb_populate_record(null::public.products,'{"id":"00000000-0000-0000-0000-000000000000"}'::jsonb))
) as anonymous_stock_verification;
rollback;
