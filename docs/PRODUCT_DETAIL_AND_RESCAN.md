# Product details and legacy content recovery — 2026-12-22

Install this patch in the RestGro **website** project, not restgro-admin. Back up or commit local files, and reconcile any newer edits; the source ZIP predated the user's completed editorial media rewrite. No build output, images, secrets, seed changes or database migrations are included.

## Product navigation
Shop/used inventory card photos and titles now navigate to a full local product detail. Quick view still works separately. The generated route-key manifest is derived from the 253 original seed product keys (routing only; no old price/content data exposed). Known products use /product/<key>/, and newer or renamed live keys use /product/?key=<key> so new CMS items work without rebuilding static routes. To add future clean paths, append reviewed keys to src/config/product-route-keys.json and rebuild. The page uses anonymous published-only reads and existing Storage URL validation, gallery images, price verification, rich HTML or plain paragraphs, brand, SKU, specifications and related catalog items. No private inventory data is read; unverified price/availability stays unverified. No cart/payment or reviews integration was added. Static page metadata is generic; per-product SEO metadata can be planned separately. Related items are ranked by matching category then catalog group, rather than claiming the source site curated relationships.

## Validation
Run npm run typecheck, npm run lint, npm run build, then npm run dev to visually check /shop/, product names/photos and Quick view, mobile, gallery thumbnails, descriptions and related links. Confirm that a newly added published product opens via the query route and an unpublished product stays unavailable. Verify the checkout and live project config separately. Run:
```
node --test tests/public-catalog.test.mjs tests/product-detail-review.test.mjs
```

The supplied baseline had 253 products, 254 images, 0 populated descriptions, 0 brand/vendor/tag assignments, 22 reference prices and 252 unverified statuses. Only one product had multiple gallery image records. The source route inventory contains 337 unique product URLs, 249 exact seeded matches, 88 inventory-only URLs, four seed-only products without mapped exact legacy URLs. The 88 are review candidates, not necessarily active or distinct products.

## Inspect live coverage
Run the read-only SQL in supabase/manual/product-detail-coverage-audit.sql inside the correct development project's SQL Editor. The first statement summarizes live coverage; the second lists per-product coverage. These are read-only diagnostics, not migrations. Confirm stock through current authorized records, not legacy screenshots.

## Recover product details before retiring WordPress
Run from the website root (Node 20+, npm ci already installed):
```
node scripts/restgro-review-product-details.mjs plan
node scripts/restgro-review-product-details.mjs scan reconditioned-fetco-luxus-thermal-beverage-dispensers-for-sale-near-moultrie-ga
node scripts/restgro-review-product-details.mjs scan
```
The single scan is an extraction verification step. Full scan requests each exact known URL in the route inventory with a pause, writes results incrementally as a timestamped JSONL file in ../restgro-product-review, and records failures or redirects. Only scan if the original WordPress site is still accessible at restgro.com and you have authorization; if replaced, obtain the original WooCommerce export or locate the archive first. Do not treat selector gaps as confirmed missing fields. JSON-LD candidates, descriptions, gallery URLs, categories, tags, price/availability labels and specification attributes are captured for manual review; data is not automatically normalized or published. HTML formatting is reduced to text blocks, not exact rich markup. A source URL does not prove a record is current or correctly matched. Four unmatched seed candidates require manual identity reconciliation; inventory-only pages require duplicate/obsolete/test listing review. Do not run against the replacement Next.js site.

Review captured values and reconcile using stable product keys/IDs. Preserve existing staff edits and publication/verification state. Map images to existing catalog-media storage by reviewed upload rather than hotlinking legacy files. Additional attributes belong in product_specifications; do not publish private origin/supplier fields without review. A separate controlled backfill should use guarded non-destructive updates and existing RLS, not rerun seed.sql. No live scan, storage changes or database backfill executed by this patch. Current admin does not expose a specifications-specific manager; the existing table is available for a future authorized admin workflow.

Record the result in the current shared workspace changelog/status after applying; the supplied shared docs are older and not overwritten.

## Test evidence
TypeScript, production static export (253/253 product slug pages written), targeted ESLint including the new browser test, and five projection/extraction tests passed. Full-repository lint initially reported 17 errors, including two introduced by this change that were corrected; other existing link/hook/markup lint issues remain outside scope. The new Playwright test is supplied but could not execute in the sandbox because the installed Chromium launcher has no browser binary. Run it in the normal configured local Edge environment. Hosted database and live original-site scan remain unverified.
