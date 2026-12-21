-- OPTIONAL: edit the UUID lists after reviewing the rows in review-public-content.sql.
-- Empty arrays intentionally make no changes. Run in RestGro DEVELOPMENT, not production.
-- This does not verify prices, claim stock, change RLS, or publish archived rows.
begin;
update public.brands set publication_status='published'
 where publication_status='draft' and id=any(array[]::uuid[]);
update public.products set publication_status='published'
 where publication_status='draft' and id=any(array[]::uuid[]);
update public.services set publication_status='published'
 where publication_status='draft' and id=any(array[]::uuid[]);
update public.faqs set is_active=true
 where not is_active and id=any(array[]::uuid[]);
commit;
