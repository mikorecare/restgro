-- Read-only prerequisite check. Expected missing tables = []; both function flags false before first application.
with required(name) as (values ('products'),('product_variants'),('product_statuses'),('inventory_items'),('product_variant_inventory'),('product_import_stock_review'),('catalog_attributes'),('catalog_attribute_terms'),('product_attribute_values'),('product_variant_attribute_values'),('product_variant_images'),('product_group_members')),
missing as (select name from required where to_regclass('public.'||name) is null)
select jsonb_build_object(
 'missing_tables',coalesce((select jsonb_agg(name) from missing),'[]'::jsonb),
 'existing_product_stock_function',exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='restgro_product_stock'),
 'existing_variant_stock_function',exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='restgro_variant_stock')
) as preflight;
