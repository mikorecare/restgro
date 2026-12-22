-- Read-only: compare the current Supabase project against the archival seed audit.
with coverage as (
  select p.id, p.key, p.name, p.publication_status,
    cardinality(p.description_paragraphs) > 0 as has_description,
    nullif(btrim(to_jsonb(p)->>'rich_html'), '') is not null as has_rich_description,
    p.brand_id is not null as has_brand,
    p.price_min_cents is not null and p.price_max_cents is not null as has_price,
    p.price_verified,
    (select count(*) from public.product_images i where i.product_id=p.id) as image_count,
    (select count(*) from public.product_specifications s where s.product_id=p.id) as specification_count,
    (select count(*) from public.product_category_assignments c where c.product_id=p.id) as category_count,
    (select count(*) from public.product_tag_assignments t where t.product_id=p.id) as tag_count,
    (select count(*) from public.product_vendors v where v.product_id=p.id) as vendor_count,
    (select count(*) from public.inventory_items i where i.product_id=p.id and i.quantity_on_hand is not null) as known_inventory_records
  from public.products p
)
select count(*) as products,
  count(*) filter(where has_description or has_rich_description) as with_description,
  count(*) filter(where has_brand) as with_brand,
  count(*) filter(where has_price) as with_price,
  count(*) filter(where has_price and price_verified) as with_verified_price,
  count(*) filter(where image_count>1) as with_multiple_images,
  count(*) filter(where specification_count>0) as with_specifications,
  count(*) filter(where category_count>0) as with_categories,
  count(*) filter(where tag_count>0) as with_tags,
  count(*) filter(where vendor_count>0) as with_vendor,
  count(*) filter(where known_inventory_records>0) as with_known_inventory
from coverage;

-- Per-product missing-field report, including unpublished records. Run separately if desired.
select p.key,p.name,p.publication_status,
  cardinality(p.description_paragraphs)>0 or nullif(btrim(to_jsonb(p)->>'rich_html'),'') is not null as has_description,
  p.price_min_cents is not null and p.price_max_cents is not null as has_price,
  p.price_verified,
  (select count(*) from public.product_images i where i.product_id=p.id) as image_count,
  (select count(*) from public.product_specifications s where s.product_id=p.id) as specification_count,
  (select count(*) from public.product_category_assignments c where c.product_id=p.id) as category_count,
  (select count(*) from public.product_tag_assignments t where t.product_id=p.id) as tag_count
from public.products p
order by p.key;
