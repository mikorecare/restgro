-- Read-only verification after catalog and gallery SQL are committed.
select jsonb_build_object(
 'products',(select count(*) from public.products),
 'published',(select count(*) from public.products where publication_status='published'),
 'brands',(select count(*) from public.brands),
 'brand_logos',(select count(*) from public.brand_logos),
 'categories',(select count(*) from public.product_categories),
 'tags',(select count(*) from public.product_tags),
 'global_attributes',(select count(*) from public.catalog_attributes where is_global),
 'local_attributes',(select count(*) from public.catalog_attributes where not is_global),
 'attribute_terms',(select count(*) from public.catalog_attribute_terms),
 'product_attribute_values',(select count(*) from public.product_attribute_values),
 'variants',(select count(*) from public.product_variants),
 'variant_attribute_values',(select count(*) from public.product_variant_attribute_values),
 'group_members',(select count(*) from public.product_group_members),
 'product_images',(select count(*) from public.product_images),
 'product_variant_images',(select count(*) from public.product_variant_images),
 'products_without_gallery',(select count(*) from public.products p where p.publication_status='published' and not exists(select 1 from public.product_images i where i.product_id=p.id)),
 'stock_review_rows',(select count(*) from public.product_import_stock_review),
 'stock_review_known',(select count(*) from public.product_import_stock_review where quantity is not null)
) as reconciled_catalog;
