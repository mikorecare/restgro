-- Run in a fresh development project as the project owner AFTER schema migration.
-- These tests create temporary fixtures inside a transaction and finish with ROLLBACK.
-- Do not run in production. If a test errors, roll back/close the session.
begin;
insert into auth.users(id,email,aud,role) values
('ee000000-0000-4000-8000-000000000001','rg-rls-customer@example.invalid','authenticated','authenticated'),
('ee000000-0000-4000-8000-000000000002','rg-rls-viewer@example.invalid','authenticated','authenticated'),
('ee000000-0000-4000-8000-000000000003','rg-rls-editor@example.invalid','authenticated','authenticated'),
('ee000000-0000-4000-8000-000000000004','rg-rls-admin@example.invalid','authenticated','authenticated'),
('ee000000-0000-4000-8000-000000000005','rg-rls-disabled@example.invalid','authenticated','authenticated');
insert into public.staff_members(user_id,role,is_active) values
('ee000000-0000-4000-8000-000000000002','viewer',true),
('ee000000-0000-4000-8000-000000000003','editor',true),
('ee000000-0000-4000-8000-000000000004','admin',true),
('ee000000-0000-4000-8000-000000000005','admin',false);
insert into public.product_statuses(id,key,name) values ('ee000000-0000-4000-8000-000000000010','__rls_test_status','Test');
insert into public.products(id,key,name,status_id,publication_status) values
('ee000000-0000-4000-8000-000000000011','__rls_test_public','Public test','ee000000-0000-4000-8000-000000000010','published'),
('ee000000-0000-4000-8000-000000000012','__rls_test_draft','Draft test','ee000000-0000-4000-8000-000000000010','draft');
insert into public.product_images(product_id,src) values
('ee000000-0000-4000-8000-000000000011','/assets/test-public.webp'),
('ee000000-0000-4000-8000-000000000012','/assets/test-draft.webp');
insert into public.vendors(id,key,name,email) values ('ee000000-0000-4000-8000-000000000013','__rls_test_vendor','Private test vendor','private@example.invalid');
insert into public.inventory_items(product_id,location_label,quantity_on_hand) values ('ee000000-0000-4000-8000-000000000011','Test warehouse',3);
insert into public.faqs(page_key,question,answer,sort_order,is_active) values
('__rls_test','Active FAQ','Answer',0,true),('__rls_test','Inactive FAQ','Answer',1,false);
insert into public.brands(id,key,name,publication_status) values
('ee000000-0000-4000-8000-000000000021','__rls_test_brand','Draft brand','draft');
insert into public.brand_logos(brand_id,src) values ('ee000000-0000-4000-8000-000000000021','https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/brands/first.webp');
-- Test anonymous role including denied privilege vs filtered rows.
set local role anon;
select set_config('request.jwt.claim.sub','',true),set_config('request.jwt.claims','{"role":"anon"}',true);
do $$
begin
 if (select count(*) from public.products where key like '__rls_test_%')<>1 then raise exception 'anon product visibility failed'; end if;
 if (select count(*) from public.product_images where src like '/assets/test-%' and product_id in ('ee000000-0000-4000-8000-000000000011','ee000000-0000-4000-8000-000000000012'))<>1 then raise exception 'anon image visibility failed';end if;
 if exists(select 1 from public.brand_logos where brand_id='ee000000-0000-4000-8000-000000000021') then raise exception 'anon draft logo leak';end if;
 if (select count(*) from public.faqs where page_key='__rls_test')<>1 then raise exception 'anon FAQ visibility failed';end if;
 begin perform 1 from public.vendors; raise exception 'anon vendor readable'; exception when insufficient_privilege then null; end;
 begin perform 1 from public.inventory_items; raise exception 'anon inventory readable'; exception when insufficient_privilege then null; end;
 begin insert into public.products(key,name,status_id) values ('__rls_anon_write','x','ee000000-0000-4000-8000-000000000010'); raise exception 'anon write succeeded'; exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Regular signed-in customer cannot see draft/privileged data or self-enroll.
set local role authenticated;
select set_config('request.jwt.claim.sub','ee000000-0000-4000-8000-000000000001',true),set_config('request.jwt.claims','{"sub":"ee000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$
declare n integer;
begin
 if public.restgro_is_staff() or public.restgro_can_edit() or public.restgro_is_admin() then raise exception 'customer elevated';end if;
 if (select count(*) from public.products where key like '__rls_test_%')<>1 then raise exception 'customer visibility failed';end if;
 if exists(select 1 from public.vendors) or exists(select 1 from public.inventory_items) or exists(select 1 from public.migration_review) then raise exception 'customer private read';end if;
 begin insert into public.staff_members(user_id,role) values ('ee000000-0000-4000-8000-000000000001','admin');raise exception 'self enrollment succeeded';exception when insufficient_privilege then null;end;
 begin insert into public.products(key,name,status_id) values ('__rls_customer_write','x','ee000000-0000-4000-8000-000000000010');raise exception 'customer write succeeded';exception when insufficient_privilege then null;end;
 update public.products set name='unauthorized' where id='ee000000-0000-4000-8000-000000000011';get diagnostics n=row_count;if n<>0 then raise exception 'customer update succeeded';end if;
 delete from public.products where id='ee000000-0000-4000-8000-000000000011';get diagnostics n=row_count;if n<>0 then raise exception 'customer delete succeeded';end if;
end $$;
-- Read-only staff.
select set_config('request.jwt.claim.sub','ee000000-0000-4000-8000-000000000002',true),set_config('request.jwt.claims','{"sub":"ee000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$
declare n integer;
begin
 if not public.restgro_is_staff() or public.restgro_can_edit() then raise exception 'viewer role failed';end if;
 if (select count(*) from public.products where key like '__rls_test_%')<>2 or not exists(select 1 from public.vendors where key='__rls_test_vendor') then raise exception 'viewer read failed';end if;
 update public.products set name='viewer write' where id='ee000000-0000-4000-8000-000000000012';get diagnostics n=row_count;if n<>0 then raise exception 'viewer update succeeded';end if;
 begin insert into public.products(key,name,status_id) values ('__rls_viewer_write','x','ee000000-0000-4000-8000-000000000010');raise exception 'viewer insert succeeded';exception when insufficient_privilege then null;end;
end $$;
-- Editor can edit content but not delete or escalate.
select set_config('request.jwt.claim.sub','ee000000-0000-4000-8000-000000000003',true),set_config('request.jwt.claims','{"sub":"ee000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
do $$
declare n integer;
begin
 if not public.restgro_can_edit() or public.restgro_is_admin() then raise exception 'editor role failed';end if;
 insert into public.products(id,key,name,status_id) values ('ee000000-0000-4000-8000-000000000014','__rls_editor_added','Editor draft','ee000000-0000-4000-8000-000000000010');
 update public.products set name='Editor updated' where id='ee000000-0000-4000-8000-000000000012';get diagnostics n=row_count;if n<>1 then raise exception 'editor update failed';end if;
 delete from public.products where id='ee000000-0000-4000-8000-000000000014';get diagnostics n=row_count;if n<>0 then raise exception 'editor delete succeeded';end if;
 begin update public.staff_members set role='admin' where user_id=(select auth.uid());raise exception 'self promotion succeeded';exception when insufficient_privilege then null;end;
 if exists(select 1 from public.audit_logs) then raise exception 'editor audit access';end if;
end $$;
-- Disabled admin remains an ordinary authenticated customer.
select set_config('request.jwt.claim.sub','ee000000-0000-4000-8000-000000000005',true),set_config('request.jwt.claims','{"sub":"ee000000-0000-4000-8000-000000000005","role":"authenticated"}',true);
do $$
begin
 if public.restgro_is_staff() or public.restgro_can_edit() or public.restgro_is_admin() then raise exception 'disabled staff access';end if;
end $$;
-- Admin can read audit records and delete a business record, but not modify the audit log.
select set_config('request.jwt.claim.sub','ee000000-0000-4000-8000-000000000004',true),set_config('request.jwt.claims','{"sub":"ee000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
do $$
declare n integer;
begin
 if not public.restgro_is_admin() then raise exception 'admin role failed';end if;
 if not exists(select 1 from public.audit_logs where actor_id='ee000000-0000-4000-8000-000000000003' and operation='UPDATE' and table_name='products') then raise exception 'audit event missing';end if;
 delete from public.products where id='ee000000-0000-4000-8000-000000000014';get diagnostics n=row_count;if n<>1 then raise exception 'admin delete failed';end if;
 begin delete from public.audit_logs;raise exception 'audit deletion succeeded';exception when insufficient_privilege then null;end;
 begin update public.staff_members set role='viewer' where user_id=(select auth.uid());raise exception 'client membership mutation succeeded';exception when insufficient_privilege then null;end;
end $$;
reset role;
-- Metadata check verifies RLS on every application table created by this migration.
do $$
declare n integer;
begin
 select count(*) into n from pg_class c join pg_namespace s on s.oid=c.relnamespace
 where s.nspname='public' and c.relname=any(array['staff_members','product_types','product_statuses','product_categories','product_tags','brands','brand_logos','brand_placements','vendors','products','product_vendors','inventory_items','product_images','product_category_assignments','product_tag_assignments','product_placements','product_specifications','services','faqs','blog_posts','testimonials','team_members','job_listings','migration_review','audit_logs']) and c.relrowsecurity;
 if n<>25 then raise exception 'RLS not enabled for all 25 tables: %',n;end if;
end $$;
select 'PASS: role gates, publication visibility, private data, child rows, audit, RLS' as result;
rollback;
