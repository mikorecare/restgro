# RestGro — content cleanup and Supabase preparation

## Scope / decisions

All future application tables use `public` with least-privilege grants, RLS per table and tested allow/deny policies. Keep Supabase-managed auth/storage schemas untouched. No live database, migrations, credentials, server dependencies or admin portal are introduced by this patch.

The website owns layout, navigation, CTA routes, local policy pages, design tokens, showroom/3D data, images, animations and SEO templates. Supabase will own actual business data rather than generic page-builder records. Product tags are business classification; navigation and HTML tags stay in Next.js.

## Installation
1. Back up or commit your current RestGro project. Extract this ZIP into its root. The patch adds scripts, this document and a **review-only** baseline export; it does not overwrite existing source files.
2. From the root, run:
   ```sh
   node scripts/restgro-content-cleanup.mjs
   ```
   Review the planned moves/import changes. Then apply:
   ```sh
   node scripts/restgro-content-cleanup.mjs --apply
   node scripts/restgro-export-migration-data.mjs --write
   node scripts/restgro-verify-content.mjs
   npm run typecheck
   npm run lint
   npm run build
   ```
3. Check Home, Shop, five service detail pages, Blog, Careers, Vendors, used furniture/equipment, policy pages and old inbound URLs. Regeneration overwrites only the files in `supabase/seed-data/`; retain reviewed edits separately. Use Git diff before committing. If preflight reports a changed loader or occupied target, stop and reconcile against your latest source, rather than force overwrites.
4. Do not execute these JSON files as SQL or import them directly into production. They are staging candidates for the next schema/seed phase.

## Relocation inventory (tested baseline)

57 initial page JSON files -> 29 files in pages/. 35 total moves (28 page documents + 7 component JSONs); 13 TS/TSX files receive only local-data import rewrites or loader adjustment. The script computes its changes from the actual checkout, retaining existing code modifications.

| Target | Contents |
|---|---|
| src/content/data/services/ | 5 original service documents |
| src/content/data/blog/ | 10 original article documents |
| src/content/data/jobs/ | 1 original job listing |
| src/content/data/vendors/ | 6 original vendor-detail documents |
| src/content/archive/ | 5 inactive draft archives and previously skipped original home.json (6 records) |
| src/content/data/ | team.json, brands.json, home-faqs.json, home-products.json, testimonials.json, catalog.json, shop-collections.json |
| src/content/pages/ | 29 remaining page records, including policy pages, mixed product galleries, blog/vendor indexes, careers, about, service overview and active legacy routes |
| src/content/site.json | unchanged; navigation/identity/links remain local |
| src/components/home/logistics/boundaries.json | unchanged; technical asset |

The provider scans pages/ plus the four grouped document directories, sorted by original filename to preserve existing order. Drafts and unused home import move to archive without deletion. About metadata still imports the existing document. The old `/home-3/` and `/careers-1/` records remain because the sitemap page links to them. Five distinct business process pages and industry pages remain; they are not duplicate content merely because they share layouts. Do not delete active legacy URLs until approved redirects or compatible static pages are available.

## Review-only export from supplied source

`supabase/seed-data/` is a reproducible snapshot for planning; it is **not the runtime source** and contains no actual SQL. The export combines all 249 unique archived product URLs with current Home and Shop data; four additional Shop products do not match those URLs. One probable green shelving alias was merged with explicit review notation; review it before finalizing IDs. Current Home/Shop presentation variants and image references are preserved in separate fields. Legacy slug is used as product key where available; unmatched catalog entries use catalog-N until confirmed. No public asset copies.

| Dataset | Count from baseline |
|---|---:|
| Product candidates | 253 |
| Product image records | 254 |
| Category candidates (source paths preserved where known) | 43 |
| Brand candidates | 31 |
| FAQs (including Home, service pages and Support Center) | 104 |
| Services | 5 |
| Blog article candidates | 10 (9 current cards + 1 legacy-only) |
| Testimonials | 3 |
| Team | 7 |
| Job listing review | 1 |

22 products have source reference prices (including 5 explicit furniture overrides, overlapping Home/Shop). Prices without values remain null. The single explicit sold flag is retained as a historical marker; 252 other statuses are unverified, not available. No SKU, quantity, vendor relationship, tag, stock status or product-brand assignment is invented. Real vendor identities and product tag assignments have no verified structured source and are empty. The brand list consolidates existing manufacturer logos; it is not a verified supplier roster. Category source paths and labels are candidates, not a final hierarchy. Do not treat product reference prices, product conditions, testimonials, or FAQ claims as current facts until reviewed. In particular, the existing account FAQ describes order tracking that the current frontend does not implement.

## Proposed mapping for next phase (not SQL yet)

| Review data | Future public table(s) |
|---|---|
| products, product-images | products, product_images |
| product-categories and product category_keys | product_categories, product_category_assignments |
| product-types/statuses/tags | product_types, product_statuses, product_tags, product_tag_assignments |
| brands | brands; optional brand_logo records |
| vendors | vendors (manual verification before populating) |
| services | services, service_features/benefits only when independently editable |
| faqs | faqs with page_key, question, answer, sort_order, is_active; extra paragraphs preserve multi-paragraph answers |
| blog-posts-review | blog_posts; review legacy-only article and publication dates |
| testimonials/team-members | testimonials, team_members if approved |
| job-listings-review | job_listings after structured field extraction |

Use stable IDs, foreign keys, unique keys, decimal/integer cents for money, nullable unverified data and constrained status values. Keep publication status distinct from stock status. Page layout identifiers, navigation hrefs and technical assets stay in code. Business content may contain editorial links in articles; these are not navigation configuration. Review seed data is intentionally separate from compatibility JSON; once online data is verified, remove superseded runtime JSON rather than maintain two live sources.

## Remaining work
- Decide which old URLs are canonical, redirect aliases and update sitemap/dedicated route registry (existing baseline inconsistency deliberately not changed here).
- Convert mixed legacy product/brand pages and service renderers to consume typed business data when Supabase is wired; the local compatibility documents are intentionally retained so existing pages do not regress.
- Review alias and legacy-only blog in review-issues.json, unknown prices, statuses, brands, vendor relationships and tags. Blog review data uses current card titles/excerpts where present; job remains a legacy review document.
- Design and test RLS/grants, secure staff access, storage and controlled publishing; no generic pages/page_sections tables needed.
- Build Admin Portal and Supabase read paths after schema approval.

## Validation

The relocation and export scripts were run against restgro.zip plus both supplied frontend patches. Source-level checks verify exact published document preservation, all local JSON imports, unique product keys, relationships, numeric price bounds, FAQ list order and existing product/brand images. Node syntax checks and ZIP integrity checked. Full TypeScript/ESLint/Next.js build and real browser checks were not run because node_modules are not included. Run the commands above in your actual local project.
