-- Read-only checks from SQL Editor as project owner.
select count(*) as application_tables_with_rls from pg_class c join pg_namespace s on s.oid=c.relnamespace
where s.nspname='public' and c.relname=any(array['staff_members','product_types','product_statuses','product_categories','product_tags','brands','brand_logos','brand_placements','vendors','products','product_vendors','inventory_items','product_images','product_category_assignments','product_tag_assignments','product_placements','product_specifications','services','faqs','blog_posts','testimonials','team_members','job_listings','migration_review','audit_logs']) and c.relrowsecurity;
select publication_status,count(*) from public.products group by publication_status;
select count(*) as product_images from public.product_images;
select count(*) as product_categories from public.product_categories;
select count(*) as brands from public.brands;
select count(*) as services from public.services;
select count(*) as faqs from public.faqs;
select count(*) as active_faqs from public.faqs where is_active;
select count(*) as verified_prices from public.products where price_verified;
select count(*) as staff_members from public.staff_members;
