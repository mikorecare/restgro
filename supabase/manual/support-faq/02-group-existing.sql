-- Run after review. Only known legacy questions are moved. Preserve IDs, answer
-- text, lists, sort order, publication state and all unrelated FAQ page keys.
begin;
set local row_security = off;
lock table public.faqs in share row exclusive mode;
create temporary table support_faq_topics(question text primary key,topic text not null) on commit drop;
insert into support_faq_topics values
  ('where do i register for a restgro account?','common'),
  ('do you ship nationwide?','common'),
  ('how long does delivery take?','common'),
  ('what is your return policy?','common'),
  ('do you sell to businesses and individuals?','common'),
  ('how do i create a restgro account?','account'),
  ('how do i update my account information?','account'),
  ('what are the benefits of creating an account?','account'),
  ('how do i view my past orders?','account'),
  ('i forgot my password. how can i reset it?','checkout'),
  ('how do i place an order?','checkout'),
  ('why can’t i proceed through checkout?','checkout'),
  ('what is a cart id?','checkout'),
  ('why is my shipping address not verified?','checkout'),
  ('who is restgro?','company'),
  ('do you have a physical store location?','company'),
  ('how do i contact customer solutions?','company'),
  ('are you hiring or accepting vendors?','company'),
  ('can i modify or cancel my order?','orders'),
  ('how do i check my order status?','orders'),
  ('why is my order on hold?','orders'),
  ('will my order ship in multiple packages?','orders'),
  ('what if my order is missing or incorrect?','orders'),
  ('what payment methods do you accept?','payment'),
  ('when will my card be charged?','payment'),
  ('is my payment information secure?','payment'),
  ('do you offer financing options?','payment'),
  ('how does restgro protect my information?','privacy'),
  ('is it safe to shop on your website?','privacy'),
  ('where can i view your privacy policy?','privacy'),
  ('do you sell used equipment?','products'),
  ('are products customizable?','products'),
  ('how do i find replacement parts?','products'),
  ('what does “special order” mean?','products'),
  ('how do i return an item?','returns'),
  ('do you charge restocking fees?','returns'),
  ('are all items returnable?','returns'),
  ('why am i being charged sales tax?','sales-tax'),
  ('how do i apply for tax exemption?','sales-tax'),
  ('how long does tax exemption approval take?','sales-tax'),
  ('what shipping methods do you use?','shipping'),
  ('how much does shipping cost?','shipping'),
  ('what should i do if my order arrives damaged?','shipping'),
  ('do you offer promotions or discounts?','shopping'),
  ('can i request a quote?','shopping'),
  ('do products include a warranty?','warranties'),
  ('do you offer extended warranties?','warranties'),
  ('how do i file a warranty claim?','warranties');
-- Preview changes within transaction; uniqueness violations roll back safely.
update public.faqs f
set page_key = 'frequently-asked-questions/' || m.topic
from support_faq_topics m
where f.page_key = 'frequently-asked-questions'
and lower(btrim(f.question)) = m.question
returning f.id,f.page_key,f.question,f.is_active;
commit;

-- Unmatched legacy questions are NOT deleted or hidden; website shows them in Other.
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
