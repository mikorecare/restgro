-- Read only. Run before migration, share JSON counts/errors (no secrets).
select jsonb_build_object(
 'products',(select count(*) from public.products),
 'published',(select count(*) from public.products where publication_status='published'),
 'draft',(select count(*) from public.products where publication_status='draft'),
 'product_images',(select count(*) from public.product_images),
 'products_with_multiple_images',(select count(*) from (select product_id from public.product_images group by product_id having count(*)>1) q),
 'brands',(select count(*) from public.brands),
 'brand_logos',(select count(*) from public.brand_logos),
 'categories',(select count(*) from public.product_categories),
 'tags',(select count(*) from public.product_tags),
 'variants',(select count(*) from public.product_variants),
 'inventory_items',(select count(*) from public.inventory_items),
 'required_columns',(select jsonb_agg(column_name) from information_schema.columns where table_schema='public' and table_name='products' and column_name in ('rich_html','seo_title','seo_description','catalog_group','product_kind','short_description_html')),
 'public_catalog_bucket',(select public from storage.buckets where id='catalog-media')
) as live_catalog;
