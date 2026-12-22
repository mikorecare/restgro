begin;
set local role anon;
select page_key,count(*) as visible
from public.faqs
where is_active and (page_key='frequently-asked-questions' or starts_with(page_key,'frequently-asked-questions/'))
group by page_key order by page_key;
rollback;
