# RestGro — Phase 3A database foundation

This patch targets the new dedicated RestGro development Supabase project. All 25 application tables and helper functions are in public; Supabase-managed auth/storage remain untouched. No schema is created outside public. No frontend change, GoHighLevel connection, payment integration, customer intake, or live credentials are included.

## Deployment (choose one workflow)

**If you already manage migrations with Supabase CLI, prefer CLI:** copy the files into the RestGro repository root, retain existing config.toml and migration history, start your local dev stack and apply/test with the CLI. Review `supabase migration list` and `supabase db push --dry-run` against the intended development project before pushing. Run the reviewed seed explicitly as a separate SQL file after the schema (or use the CLI's include-seed option intentionally for a fresh dev database). Do not replay a migration manually if CLI has already recorded it. Do not use db reset on a remote/shared/production database.

**Dashboard workflow (no CLI required):**
1. Confirm you are in the new RestGro development project, not Festive Intel / Festive HR Portal or production.
2. Optional read-only preflight: `select tablename from pg_tables where schemaname='public' order by tablename;`. Stop if any of the 25 proposed tables already exist. No DROP, TRUNCATE, or global grants are used. The migration is transactional, deliberately fails on collisions and should be run once.
3. Open SQL Editor, new query. Paste the entire contents of `supabase/migrations/20261221000100_restgro_database_foundation.sql`. Run and confirm success. Do not run seed if this fails.
4. In the RestGro repo, optionally regenerate from the **current** Phase 2 seed data (existing files are not included or overwritten by this patch):
   ```sh
   node scripts/restgro-generate-seed-sql.mjs --write
   ```
   The included seed.sql is the verified Phase 2 baseline export; regeneration overwrites it. Review unverified product data first. Paste the complete `supabase/seed.sql` in a separate SQL Editor query and run. No admin membership or stock quantities are seeded.
5. Run `supabase/manual/verify-database.sql`. Expected on a fresh database after baseline seed: 25 RLS-enabled tables; 253 draft products; 254 images; 43 categories; 31 draft brands; 5 draft services; 104 inactive FAQs; zero verified prices. Taxonomy rows are active, but all editorial/business records are unpublished. The website continues to use local data.
6. Run `supabase/tests/restgro_rls.sql` in a new query **only in development as the project owner**. It creates rollback-only test users and fixtures, sets JWT claims/database roles to simulate different users, asserts allow/deny rules, then rolls back. This is plain SQL (not pgTAP/TAP); use SQL Editor or psql and inspect any exceptions. If an error interrupts execution, explicitly ROLLBACK/close the session. Do not bypass a failed test to proceed. Tests were prepared but not executed in the cloud workspace because no PostgreSQL server/CLI was available. Also test real Supabase Auth and REST calls after first admin UI integration.
7. Go to Authentication > Users; invite/create your **actual** staff user and ensure the email is confirmed. Copy the User UID (UUID), not the key/password. Open `supabase/manual/bootstrap-admin.sql`, substitute the UUID for the null variable as instructed, run as project owner. The script fails on an existing membership rather than silently elevating/replacing it. Use the dashboard SQL owner for staff membership changes until a reviewed server-side management workflow is built. Do not add staff using user-editable metadata.

If using the SQL Editor, this schema change will not automatically be recorded in the CLI migration history. Before later using CLI, reconcile migration history against the actual applied schema (do not rerun the migration blindly). Never paste a project secret, service key or database password into chat or the frontend.

## Schema and relationships

| Area | Tables |
|---|---|
| Identity | staff_members (auth.users FK, active flag, admin/editor/viewer) |
| Catalog | products, product_types, product_statuses, product_categories, product_tags, product_category_assignments, product_tag_assignments, product_images, product_specifications, product_placements |
| Brands | brands, brand_logos, brand_placements |
| Private supply/stock | vendors, product_vendors, inventory_items |
| Services | services (typed service-specific editorial details, no general page-builder), faqs (page_key + list order) |
| Marketing | blog_posts, testimonials, team_members, job_listings |
| Administration | migration_review, audit_logs |

Products use UUID PKs, stable source keys, optional SKUs/type/brand, a required inventory status, and independent publication_status. Numeric price ranges use integer USD cents from historical reference labels; price_verified defaults false. Stock balances are nullable and private; no inventory rows or vendor assignments fabricated. Categories are many-to-many; source category paths are preserved as keys and the parent hierarchy is left null for later review. Product and brand placements retain source display order, name/image variants and selected placement without database-driven navigation.

Existing logos and product photos reference local public files. No Storage bucket or upload policy is deployed yet; introduce an authenticated staff-only media upload flow with reviewed path/type limits before using Storage. The static website continues using existing navigation, HTML tags, styles, layout/3D, policy text, and links. Article editorial links remain in article content; render only allowed types and URL protocols when connecting the frontend.

## Access matrix
| Role | Published content / active taxonomies | Draft + private business data | Insert/update business data | Delete | Staff membership | Audit logs |
|---|---|---|---|---|---|---|
| anon | yes | no | no | no | no | no |
| authenticated customer | yes | no | no | no | own row if present, no mutation | no |
| viewer | yes | yes | no | no | own row only | no |
| editor | yes | yes | yes (including publication) | no | own row only | no |
| admin | yes | yes | yes | yes, FK rules apply | own row only | read only |
| owner/trusted backend | privileged | privileged | privileged | privileged | SQL owner manages | privileged |

Disabled staff receive customer-level access. RLS on child records checks published parents and active linked taxonomies. Policy helpers are invoker functions relying on self-only membership visibility; role escalation cannot be achieved by signup or editing user metadata. All client table grants are explicit. Audit logging uses a locked-down trigger-only definer function; it records action, actor (null for owner/seed changes), table, record identifier and time, not full before/after snapshots. Audit access is admin-only, not writable by any application user. The database owner is inherently trusted and can change security settings. No service-role key is required by the browser.

## Seed review
Baseline counts: 253 product records (22 historical reference prices, 1 historically sold, 252 unverified), 254 product images, 58 category relationships, 27 Home/Shop placements, 31 brands/59 logos/69 brand placements, 5 services, 104 FAQs, 10 blogs, 3 testimonials, 7 team members, 1 job listing. Lookup statuses/types seeded. Vendors, product tags, specifications, real inventory quantities and staff are not invented. The 266 migration_review records retain source provenance, job/body and blog-date review data and two prior audit issues. All candidate business content is draft/inactive. No runtime changes yet.

The SQL generator uses deterministic UUIDs and insert-only conflict handling; existing IDs are not overwritten. Subsequent changed source records are not automatically synchronized. A conflict on a distinct natural key should be investigated, not forced. Never reset production to reproduce seeds. Validate reviewed records before publishing, particularly stock, currency/pricing, FAQ promises, supplier relationships, the provisional shelving alias, and the legacy-only blog article. Then build admin pages and website read integration. No generic CMS tables.

## Validation and limitations
- Generated SQL deterministically from reviewed local JSON; JS syntax, foreign ID references, duplicate IDs, ordering, seed column/schema consistency and RLS table coverage checked.
- Full migration/seed execution, RLS role simulation, REST integration and database-specific syntax/runtime checks require the actual development Supabase project; no PostgreSQL runtime, Docker or CLI was available here.
- No actual remote database operation has been performed.
- Supabase reference: https://supabase.com/docs/guides/database/postgres/row-level-security and https://supabase.com/docs/guides/local-development/seeding-your-database .
