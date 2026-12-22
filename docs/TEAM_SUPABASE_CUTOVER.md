# About Us: Supabase-only team cutover

The seven existing team rows supplied by the owner already have catalog-media/team SHA-256 URLs. The hashes match the original seven local portraits. Every supplied row is draft. Do not rerun seeds, re-upload the images or change existing admin functionality.

## Order
1. Back up the team table and repo; review supabase/manual/team/01-review-team.sql in SQL Editor. Confirm the seven approved public-facing profiles and valid_public_storage_object=true.
2. Run 02-publish-seven-team-members.sql. It publishes only the seven supplied IDs, fails on missing/archived records or invalid content/storage, and leaves names, roles, bios, order and image URLs intact. Run 03-verify-anonymous-team.sql to confirm anon reads. If any of the seven should not be public, review instead of running the publish script.
3. Extract the website patch in the website root. Merge TeamCarousel.tsx rather than overwrite if newer changes exist. The team no longer depends on NEXT_PUBLIC_CMS_SECTIONS or local JSON. Only published team rows are fetched with the existing public Supabase client. Local portrait URLs are not rendered. Existing other CMS section switches are unchanged. Ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are configured in the website environment, as with the catalog.
4. Optional cleanup: run `node scripts/restgro-team-media-cleanup.mjs audit`. Run `node scripts/restgro-team-media-cleanup.mjs rewrite` to verify all seven public originals by SHA-256 and update exact legacy local paths in source/seed files. Already-migrated refs stay untouched. No secrets required. It backs up changed files in a timestamped sibling directory.
5. Run `npm run typecheck` and `npm run build`. Run the site and open /about-us/ logged out; check all seven profiles, portraits and carousel controls, and verify REST and Storage requests in DevTools. Test an admin edit and reload the website. Existing changes are reflected on revisit, not through Realtime.
6. Only after successful visual/build verification, run `node scripts/restgro-team-media-cleanup.mjs prune --confirm-build-and-review`. It verifies hashes again, refuses if source basename references remain, backs up and removes only the seven exact local originals. Historical docs and generated out/.next are not rendering sources and are not scanned. Rebuild after pruning and redeploy the new output; keep the external backups. The other About Us artwork is deliberately out of scope.

## Validation and limitations
Typecheck and targeted ESLint passed; local SHA-256 matches confirmed for all seven portraits. A disposable fixture mocked public downloads, successfully updated references and removed all seven copies after backup. Audit found four source/seed files containing old references in the supplied source. The full build stopped at the existing product SEO prebuild because hosted public credentials were unavailable. Hosted SQL, anonymous read, actual Storage downloads and browser tests are not verified here. The supplied tests/team-live.spec.ts covers live source, URL restrictions and no stale fallback when no rows are published; run it with the website's configured public environment and Playwright setup. No SQL was executed against hosted Supabase.

## Changelog
- TeamCarousel uses the existing published team loader unconditionally, renders the explicit empty/error/loading state, uses IDs as card keys and accepts only catalog-media portraits.
- Add an opt-in local cleanup utility with immutable image verification and backups.
- Add manually executed review, targeted publication and anonymous verification SQL; no migration or RLS policy changes.
