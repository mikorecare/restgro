-- Read-only. Run after all seven stage files.
select count(*) as staged, count(p.id) as exact_live_key_matches,
 count(*) filter(where p.id is null) as unmatched,
 count(*) filter(where p.id is not null and coalesce(btrim(p.rich_html),'')='' and cardinality(p.description_paragraphs)=0) as empty_descriptions
from public.product_recovery r left join public.products p on p.key=r.key;
select r.key,r.name,r.source_url,p.name as current_name,r.source_payload->>'availability_label' as legacy_stock,
 r.source_payload->>'source_quantity' as candidate_quantity,
 jsonb_array_length(r.source_payload->'variants') as variants
from public.product_recovery r left join public.products p on p.key=r.key order by (p.id is null) desc,r.key;
