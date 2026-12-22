-- Disposable test database only. Run after foundation + product recovery migration.
begin;
do $$
begin
 if has_table_privilege('anon','public.product_recovery','select') or
    has_table_privilege('anon','public.product_variant_inventory','select') then
   raise exception 'Private recovery or variation balances exposed';
 end if;
 if not has_table_privilege('anon','public.product_variants','select') then
   raise exception 'Missing public variant read grant';
 end if;
 if has_table_privilege('anon','public.product_variants','insert') then
   raise exception 'Anonymous variant insert permitted';
 end if;
 if exists(select 1 from pg_class where oid in ('public.product_recovery'::regclass,'public.product_variants'::regclass,'public.product_variant_inventory'::regclass) and not relrowsecurity) then
   raise exception 'RLS missing';
 end if;
end $$;
rollback;

-- Fixture-based authorization (disposable database only).
begin;
insert into auth.users(id,email,aud,role) values
('fe000000-0000-4000-8000-000000000001','rg-pr-customer@example.invalid','authenticated','authenticated'),
('fe000000-0000-4000-8000-000000000002','rg-pr-viewer@example.invalid','authenticated','authenticated'),
('fe000000-0000-4000-8000-000000000003','rg-pr-editor@example.invalid','authenticated','authenticated');
insert into public.staff_members(user_id,role) values
('fe000000-0000-4000-8000-000000000002','viewer'),
('fe000000-0000-4000-8000-000000000003','editor');
insert into public.product_statuses(id,key,name) values ('fe000000-0000-4000-8000-000000000010','rg-pr-test','Test');
insert into public.products(id,key,name,status_id,publication_status) values
('fe000000-0000-4000-8000-000000000011','rg-pr-published','Published','fe000000-0000-4000-8000-000000000010','published'),
('fe000000-0000-4000-8000-000000000012','rg-pr-draft','Draft','fe000000-0000-4000-8000-000000000010','draft');
insert into public.product_variants(id,product_id,key,name,is_active) values
('fe000000-0000-4000-8000-000000000021','fe000000-0000-4000-8000-000000000011','rg-pr-test-active','Active',true),
('fe000000-0000-4000-8000-000000000022','fe000000-0000-4000-8000-000000000011','rg-pr-test-inactive','Inactive',false),
('fe000000-0000-4000-8000-000000000023','fe000000-0000-4000-8000-000000000012','rg-pr-test-draft','Draft',true);
insert into public.product_variant_inventory(variant_id,location_label,quantity_on_hand)
values ('fe000000-0000-4000-8000-000000000021','Test warehouse',4);
set local role anon;
do $$ begin
 if (select count(*) from public.product_variants where key like 'rg-pr-test-%')<>1 then raise exception 'Public variant visibility';end if;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','fe000000-0000-4000-8000-000000000001',true),set_config('request.jwt.claims','{"sub":"fe000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$ begin
 if exists(select 1 from public.product_variant_inventory) or exists(select 1 from public.product_recovery) then raise exception 'Customer private read';end if;
 if (select count(*) from public.product_variants where key like 'rg-pr-test-%')<>1 then raise exception 'Customer variant visibility';end if;
end $$;
select set_config('request.jwt.claim.sub','fe000000-0000-4000-8000-000000000002',true),set_config('request.jwt.claims','{"sub":"fe000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ declare n integer; begin
 if (select count(*) from public.product_variants where key like 'rg-pr-test-%')<>3 then raise exception 'Viewer read';end if;
 update public.product_variant_inventory set quantity_on_hand=0 where variant_id='fe000000-0000-4000-8000-000000000021';
 get diagnostics n=row_count;if n<>0 then raise exception 'Viewer write'; end if;
end $$;
select set_config('request.jwt.claim.sub','fe000000-0000-4000-8000-000000000003',true),set_config('request.jwt.claims','{"sub":"fe000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
do $$ declare n integer;begin
 update public.product_variant_inventory set quantity_on_hand=5 where variant_id='fe000000-0000-4000-8000-000000000021';
 get diagnostics n=row_count;if n<>1 then raise exception 'Editor stock write failed'; end if;
 begin update public.product_variant_inventory set quantity_reserved=6 where variant_id='fe000000-0000-4000-8000-000000000021';raise exception 'Invalid reservation allowed';exception when check_violation then null;end;
end $$;
reset role;
rollback;
