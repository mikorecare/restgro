# RestGro — WooCommerce reconciliation, Phase 1 (database + media)
December 22, 2026. Do not use the earlier missing-fields-only patch. No website or admin code in this ZIP; those are Phase 2 and Phase 3 after live database verification.

## Install and run (Windows PowerShell)
1. Back up the hosted database and existing catalog media references. Pause catalog edits during reconciliation. Do not prune anything. Extract the ZIP into the RestGro website repository root (merge scripts and supabase folders). Do not extract into admin. Check migrations through 20261222000600 are applied. If a newer migration already uses 00700, rename the proposed forward migration to the next unused timestamp after reviewing conflicts.
2. Run `supabase/manual/woocommerce-align/00_inspect_live.sql` in Supabase SQL Editor. Save the JSON. If rich_html, seo_title, seo_description or catalog_group are missing, stop and resolve earlier migrations. If product_kind already exists, inspect the current schema rather than applying this migration blindly.
3. Apply `supabase/migrations/20261222000700_catalog_attributes.sql` to a test project first, then hosted after checking. The migration is transactional. New tables have staff RLS, public reads are restricted to published/visible records and active variants; stock review is staff-only. Old clients can continue using existing tables. No existing UUID, media, RLS rule or data deleted.
4. Put the original CSV files in one folder, e.g. `../restgro-woo-export`. The attribute terms supplied in the chat are encoded in the converter. The standalone attribute CSV wasn't in the mounted inputs; no dependency on it. Other four CSVs are required. The converter validates the known exact product/scan identity, using source ID transiently to disambiguate duplicate names and resolve Parent references; it never inserts a WordPress ID as a Supabase UUID. Existing legacy variant keys are looked up only. New option keys are derived from attributes; Supabase creates UUIDs.

```powershell
py -m pip install lxml
py scripts/restgro-woo-prepare.py --input ../restgro-woo-export --out ../restgro-woo-work
```

If there are multiple product CSVs in the folder, add `--products "../restgro-woo-export/wc-product-export-22-12-2026-1797947717998(1).csv"`.

Outputs: catalog.json, summary.json, 01_align_catalog_preview.sql. The JSON is for migration only, not a second website content store. It contains image links/download metadata, not bytes or credentials. Never commit it or media cache.

5. Run the generated `01_align_catalog_preview.sql` as database owner in SQL Editor. It ends in ROLLBACK. The output shows matched/created-in-preview counts, existing content conflicts, source issues and unchanged brand logo count. Large SQL may need psql: `psql -X -v ON_ERROR_STOP=1 -f ../restgro-woo-work/01_align_catalog_preview.sql` with your own securely configured connection. If Supabase hides the SELECT due to the final rollback, use psql. Do not commit if there are errors. If you want the newer CSV's populated descriptions, names, SEO fields, unverified reference prices and matched brands to replace older conflicting values, change the cfg insert from false to true, preview again. Only change the LAST rollback to commit when approved. Source category/tag relationships are additive and previous curated associations preserved; existing conflicting category parent assignments are preserved for review. Existing SKU conflicts abort rather than risking duplication. New products are drafts, new variants inactive, new brands draft. Existing publication/availability/verification preserved. Do not publish until new website/admin read paths are tested.

6. Download media locally, outside website assets (requires Node 24 and access to original WordPress site):
```powershell
node scripts/restgro-woo-media.mjs download ../restgro-woo-work
```
The download script uses only the exported HTTPS restgro.com/wp-content/uploads URLs, preserves the actual original bytes and signatures, caches each URL and resumes, limits files to 6 MiB, stops after three consecutive failures, and records failures. If files are absent/too large, inspect the report and resolve them first. No database writes and no Storage operations in download mode. It doesn't scrape pages or fetch brand logos.

7. Upload and verify (existing env file, same RestGro Supabase instance; never share credentials):
```powershell
node --env-file=../restgro-media.env scripts/restgro-woo-media.mjs upload ../restgro-woo-work
```
Uses SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY. Only the pinned RestGro project is accepted. SHA-256 deduplicates exact original bytes, checks existing content-addressed objects, never overwrites existing Storage objects, and verifies the public downloaded bytes before generating gallery SQL. Existing differently encoded objects are preserved; identical underlying photos with different bytes may coexist. No re-encoding, avoiding quality loss and improving exact dedup with the previous migration. Upload mode cannot run successfully until all downloaded cache entries exist. No image data was downloaded or uploaded by ChatGPT here.

8. Run generated `02_align_gallery_preview.sql` (ROLLBACK default). It checks actual public bucket objects, matches existing product and variant identities, keeps CSV first image as primary and successive distinct views in source order. Existing extra gallery entries are preserved at the end. Existing product placements and brand logos remain intact. If preview succeeds, change final rollback to commit and rerun. No Storage delete/prune.

9. Optional: after confirming actual stock and warehouse, edit `04_stock_approved_preview.sql` to approve individual quantities. It will not overwrite known balances or use aggregate/grouped stock. Run preview, then commit only if correct. Run `03_verify_after.sql`. Send the live inspection, reconciliation and verification JSON summaries back (no credentials). Next phase will wire ordered galleries, variant-specific images and options, related/grouped products, taxonomy and SEO to website product pages; next admin phase will provide reusable attribute/term management, ordered gallery editing, stock/variant UI. No client code is claimed updated now.

## Source findings
- 445 export rows: 337 published parents (323 simple, 11 variable, 3 grouped), 46 published variants, 62 unpublished parents held for review (no confirmed URL from prior scan).
- 160 category CSV rows collapse to 151 exact hierarchical paths; escaped commas resolved, all source product categories map. Existing old flat category keys are preserved until reviewed.
- 132 brands, no source brand image cells; preserve all existing logo/placement rows. Match existing brand key or unique punctuation-insensitive name before inserting a draft brand; ambiguity aborts. 32 tags.
- Five reusable global attributes, 18 terms, plus 9 product-scoped local attribute definitions (38 additional local terms), 56 total terms. Origin is shown publicly only if the source marks the product value visible, not a vendor/supplier relationship. Seller Refurbished's WordPress-ID-only description was not retained.
- Six source grouped child references resolved by SKU. 46 option signatures unique within each parent.
- 942 parent gallery references, 22 variant image references, 928 unique source URLs. Every published parent has an image; 248 parents have multiple source views. Draft images are not downloaded by default.
- Source stock is recorded privately for review, not written into live inventory balances. 298 simple rows and 29 variants have numeric quantities below 99999. Seven variable parent quantities are aggregate and should not become parent inventory balances. Blank and sentinel stock remain unknown. Verified pricing, known stock and reservations are preserved. No sale prices were populated for published rows. No supplier/vendor purchasing terms or WordPress ID PKs imported.

## Validation
Python converter ran over the supplied current CSVs successfully: zero unresolved published taxonomy/group/variant mappings. All source image URLs passed the expected origin/path check; Node script syntax checked. SQL and RLS reviewed against the local migration definitions; no local PostgreSQL service or live credentials were available, so hosted preview and role checks are required. Local repo snapshot lacks Git metadata and may differ from newer Codex changes. No database or website deployment was executed. The 62 unpublished rows remain in a lightweight review list; if you want them imported as drafts, obtain their canonical slugs or approve new slugs separately. Existing source data conflicts are not silently overwritten.
