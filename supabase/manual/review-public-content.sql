-- Read-only review. Run as project owner in the RestGro development project's SQL Editor.
select catalog_group, publication_status, count(*) from public.products group by 1,2 order by 1,2;
select publication_status, count(*) from public.brands group by 1;
select publication_status, count(*) from public.services group by 1;
select page_key, is_active, count(*) from public.faqs group by 1,2 order by 1,2;

select p.id,p.key,p.name,p.catalog_group,p.publication_status,p.price_verified,
 p.reference_price_label,s.key as inventory_status,b.name as brand,
 (select count(*) from public.product_images pi where pi.product_id=p.id) as photos
 from public.products p join public.product_statuses s on s.id=p.status_id
 left join public.brands b on b.id=p.brand_id order by p.catalog_group,p.name;
select id,key,name,publication_status from public.brands order by name;
select id,key,name,description,details,publication_status from public.services order by sort_order;
select id,page_key,question,answer,extra_paragraphs,is_active from public.faqs order by page_key,sort_order;
