# Public content rollout

The [CMS migration](../supabase/migrations/20261222000400_content_management.sql) assumes the existing RestGro foundation and catalog group migration. Compare the project ledger with local migrations before applying anything. Back up data, test in isolation, then obtain approval for missing files in order. The staff directory separately requires the staff lifecycle migration. Never rerun the initial data import as part of this release.

## Brand logo prerequisites

Apply [20261222000500_brand_logo.sql](../supabase/migrations/20261222000500_brand_logo.sql) only if still unapplied, after the earlier migrations. Verify the project matches the origin in src/config/catalog-media.json. Confirm catalog-media is public, the browser write guard is in place and the trusted migration owner can read storage.buckets and storage.objects. Retain the foundation grants and RLS policies. No new client Storage grants are needed.

Back up brand_logos and brand_placements first. The migration briefly locks brand writes. It aborts if a logo or placement URL is invalid or lacks matching object metadata. Fix those references or restore the objects before retrying. Invalid or missing fallback references are cleared, including off-project and local URLs. Valid fallbacks, row IDs and Storage files are retained. Only canonical public object paths with plain ASCII filename segments and supported raster extensions are accepted. Query strings, fragments, encoded paths and traversal are rejected.

Active editors and admins save through an invoker RPC. The primary is the lowest sort_order, then UUID. Saving promotes an existing match or replaces the primary in place, ranks the remaining rows and updates all placements. Direct writes also validate object references. The trigger reads only Storage metadata. It cannot verify the bytes or prevent later object removal. Saving uploads a selected file before the database transaction, so a failed write can leave a reusable public upload.

Run the disposable database runner with the isolated tools directory and the additional argument `--brands` to test just this migration and its prerequisites. The Storage fixture is local only. Never run it on Supabase.

The new migration adds nullable rich_html fields on products and blog_posts and answer_list on faqs. No new tables, grants on business tables or data backfills are needed. The authenticated restgro_save_product function checks active editor or admin membership, locks the target by ID and expected timestamp, and updates the category, tag and supplier sets in one transaction. Passing empty sets removes links. Retained supplier links keep their supplier SKU. Stale or invalid changes roll back. Audit triggers continue to run.

## Public reads

Anonymous Data API requests carry the publishable key and omit credentials. Existing RLS decides visibility. Never expose vendor contacts, inventory balances or staff data in these queries. Rich text is reconstructed from allowlisted elements, attributes and media URLs. The existing paragraph, article and FAQ fields remain readable. The website reads server data on page load or revisit. It does not subscribe to live change events.

Products and brands use the existing public catalog-media bucket and curated placements. A published product can appear in search before it is placed in a featured section. Category tiles require a cover image. Service details use the existing structured sections. FAQ page_key must match a consumer such as home or services/delivery-service. The generic route for additional services is /service-detail/?service=KEY.

Before changing static sections, review published content in the database. In particular, verify real UTC dates on imported articles. Build with NEXT_PUBLIC_CMS_SECTIONS set to any comma-separated subset of blogs,team,jobs,testimonials. An empty setting preserves all four existing static sources. No automatic fallback exposes static copies when an enabled source returns zero rows. Existing static article links remain valid with matching keys. New article and job pages use /blog/?post=KEY and /careers/?job=KEY. Build-time metadata and the sitemap remain static.

## Checks and rollback

Run the disposable runner described in [staff lifecycle](STAFF_LIFECYCLE.md). It now includes [CMS tests](../supabase/tests/content_management.sql). For website verification run npm run typecheck, node --test tests/public-catalog.test.mjs, npm run build -- --webpack and npm run test:e2e. Set NEXT_PUBLIC_CMS_SECTIONS=blogs,team,jobs,testimonials for both build and test to include the opt-in browser check.

If rollback is needed, suspend admin writes, restore the prior application builds and disable the affected opt-in sections before rebuilding. Verify anonymous reads. Preserve all additive columns and existing records. If necessary, prepare a reviewed forward migration revoking authenticated execution of public.restgro_save_product(jsonb,uuid,timestamptz,uuid[],uuid[],uuid[]) and investigate affected audit entries. Restore incorrect content selectively from backup. Do not drop columns or delete shared Storage objects.
