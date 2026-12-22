-- Review existing FAQ records and publication state first.
select page_key, count(*) as total, count(*) filter (where is_active) as active
from public.faqs
where page_key = 'frequently-asked-questions'
   or starts_with(page_key, 'frequently-asked-questions/')
group by page_key order by page_key;
select id,page_key,sort_order,question,is_active from public.faqs
where page_key = 'frequently-asked-questions'
   or starts_with(page_key, 'frequently-asked-questions/')
order by page_key,sort_order;
