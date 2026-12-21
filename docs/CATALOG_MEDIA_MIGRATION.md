# RestGro — Phase 3B catalog media relocation

## Scope and safety

The updated RestGro public website continues to use static export, existing navigation, layouts and showroom. This is a one-time migration of **public catalog images** (product photos, manufacturer logos, category covers, and catalog fallbacks) from local public/assets and public/restgro to a dedicated Supabase Storage bucket. It is not a whole-public-directory migration. Site artwork, icons, videos, GLB scenes, fonts and unrelated static media are not selected for removal. Existing database fields continue to contain an image URL; publication statuses, products, prices, role assignments and inventory are unchanged. No schema or generic CMS table is added.

Baseline: 329 distinct local paths, 329 unique content-addressed objects, 18,920,442 bytes (~18.9 MB), all WebP, no missing seed assets. Live local paths in the catalog database may add more. Secondary service/blog/team/testimonial/job fields that refer to these same images are updated too. The existing source JSON and the Phase 2 seed-data/seed.sql are rewritten so frontend builds and future development seeds no longer depend on migrated local files. Historical migration_review JSON remains staff-only provenance; it is not a rendering source.

Public bucket means anonymous URL downloads are allowed even if an associated product is draft. This is intentional because these are existing public website photos/logo files. Never put customer records, private files or unpublished confidential imagery in this bucket. Only the server secret/service role may write; the write guard denies anon/authenticated changes. Build authenticated media management later through a reviewed backend, not by exposing the secret key in the browser.

## 1. Create the bucket

In the **RestGro development Supabase project**, Storage > New bucket:
- Name: catalog-media
- Public bucket: ON
- File size limit: 6 MB
- Allowed MIME types: image/webp, image/png, image/jpeg, image/avif, image/gif

Use the dashboard/API, not direct manipulation of storage.objects metadata. Then run the included `supabase/manual/catalog-media-write-guard.sql` once in SQL Editor. Verify six restrictive policies. This leaves other buckets untouched; public downloads work without a read policy. The project owner/service role remains privileged. Do not grant browser uploads yet.

## 2. Extract patch, configure local credentials

Back up/commit the entire current repository and database. Extract the ZIP into the project root. You need Node 20 or newer. No new npm dependencies. Do not paste keys into chat, repository files or NEXT_PUBLIC_* variables. Create a private environment file **outside the project**, e.g. `../restgro-media.env`:

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SECRET_KEY=YOUR_PRIVATE_SERVER_SECRET
RESTGRO_MEDIA_BACKUP_DIR=../restgro-media-backup
```

Use the dedicated RestGro project URL and a Supabase secret key from its API settings; a legacy service_role JWT can instead be set as SUPABASE_SERVICE_ROLE_KEY. The script validates the project hostname and disallows redirects to other origins. Keep the env file private; remove it when finished. Only the **public** project origin is written into the generated Next.js config. A custom domain/local Supabase instance is intentionally unsupported by this migration script.

## 3. Offline plan (no credentials needed)

From the project root:

```sh
node scripts/restgro-migrate-catalog-media.mjs plan
```

Produces .restgro-media-migration/plan.json and prints local candidate counts. Review before upload. No image or source changes. The state directory is operational output; do not commit it.

## 4. Upload and verify every file

```sh
node --env-file=../restgro-media.env scripts/restgro-migrate-catalog-media.mjs upload
```

Reads the created catalog tables using the trusted local secret, merges live local image paths with seed candidates, uploads byte-for-byte originals using the Storage API, uses deterministic immutable SHA-256 object names, never overwrites a different object, and verifies every unique object by anonymously downloading and hashing it. Existing identical uploads can be reused on a retry. No dependency or credential is added to the frontend. A failed upload leaves local files unchanged; fix the issue and rerun before rewrite.

The generated `.restgro-media-migration/database-update.sql` uses a transaction and exact old-value guards. It changes:
- product_images.src
- product_placements.image_src and fallback_src
- product_categories.cover_image
- brand_logos.src
- brand_placements.logo_src and fallback_src
- shared source paths in services, blog_posts, testimonials, team_members, job_listings (and nested article/service media JSON)

Open the generated SQL in **Supabase SQL Editor** and run it in the development project. Review errors before continuing. If the source database changed after upload, regenerate from current rows:
```sh
node --env-file=../restgro-media.env scripts/restgro-migrate-catalog-media.mjs database-sql
```
This regenerates SQL after verifying uploaded objects; paste/run it separately. No automatic privileged SQL execution occurs.

## 5. Update website references and validate

```sh
node --env-file=../restgro-media.env scripts/restgro-migrate-catalog-media.mjs rewrite
npm run typecheck
npm run lint
npm run build
npm run dev
```

Rewrite refuses to proceed while catalog columns or shared fields still contain any mapped old source paths. It updates exact local image references in source files, local seed JSON and seed.sql; creates src/config/catalog-media.json with the public Storage origin and bucket path; adjusts the shared asset helper, content schema, scoped Next Image remotePatterns, and Phase 2 validation/export scripts. It makes external backups before altering existing text files. It does not remove any images yet. Existing static export and unoptimized image mode are retained. Code pattern mismatch stops before writing and requires manual reconciliation.

Verify Home product cards and brand carousel, Shop, Vendor, legacy equipment page, Used Furniture, service pages, blog, showroom previews and mobile/dark mode. Use DevTools network panel to confirm catalog requests return HTTP 200 from the Storage URL with no local 404s. Ensure all tested pages look the same.

## 6. Remove verified local copies

Only after successful build and browser review:

```sh
node --env-file=../restgro-media.env scripts/restgro-migrate-catalog-media.mjs prune --confirm-build-and-review
npm run typecheck
npm run build
```

This downloads and hashes remote objects again, confirms database references, checks all unchanged local source bytes before any removal, checks remaining local basename references in project source/public text/seed/scripts and retains referenced candidates for manual inspection. It copies verified files to the external backup folder before deleting the original files from public. Report is .restgro-media-migration/pruned.json. Rebuild and recheck the website after deletion. The search is conservative but not a proof about arbitrary generated/binary references; visual/build checks are essential. Keep the backup until validated deployment. Old Git history still contains files; this removes current files, not repository history.

## Rollback

Restore source and images from Git or the external backup folder; original text files and binary images have been backed up using original relative paths. Newly generated config/helper files can be removed when restoring the old source. Review database backup or construct reverse exact old/new updates from uploaded.json if rolling back DB URLs; don't simply delete bucket objects. Keep public URLs available while any rows or deployments still refer to them.

## Test evidence / remaining work

Offline plan produced 329 paths and 18,920,442 bytes. An isolated fixture using a simulated Supabase API exercised uploads, public SHA-256 verification, generated guarded SQL, rejected rewrite before database state changed, then rewrote source and removed all 329 baseline files with matching backups. Phase 2 consistency checks passed after removal; review export showed no missing catalog assets. Actual Supabase API, SQL guard execution, Next.js build, browser/network checks are not verified in this workspace; perform in development before pruning. The user reported Phase 3A RLS tests passed. No remote calls or actual Supabase changes were made by this patch author.

Official references:
- https://supabase.com/docs/guides/storage/buckets/fundamentals
- https://supabase.com/docs/guides/storage/uploads/standard-uploads
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://nextjs.org/docs/app/api-reference/components/image
