# Showroom regression tests — Phase 3B follow-up

After the live catalog patch, `products` in `src/components/showroom/plan.ts` contains pin positions, labels and productKey, not a JSON product record. The old Playwright file expected `p.record.name` and `p.record.image`, causing TS2339. The replacement is based on the actual test file supplied by the user.

Extract this ZIP into the current project root. It changes only `tests/showroom.spec.ts` and adds this note; no production code, environment configuration, Supabase database or assets change.

The updated test intercepts anonymous Data API calls and responds with a synthetic record for each productKey, a distinctly named product and unique simulated catalog-media URL, using the existing generated catalog-media config. It intercepts those image requests with existing local showroom WebP files (no new public files). All unrelated public catalog reads return empty arrays. It checks that requests are GET and filter products by published status. The seven pins still assert the corresponding product name and image, now also asserting nonzero decoded image width and Shop CTA. Existing desktop/mobile navigation, transitions, history, close/focus, screenshots and error monitoring remain. The manually created desktop/mobile pages receive the project's Playwright baseURL explicitly.

Run from the project root, with the previously configured NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY pointing to the same Supabase project as catalog-media config. Browser tests intercept the public read requests, never write to the database. Rebuild before testing exported pages:
```powershell
node --test tests/public-catalog.test.mjs
npx tsc --noEmit
npm run build
npx playwright test tests/showroom.spec.ts
```
The existing Playwright config expects the static export server and Microsoft Edge. Stop conflicting processes on its configured port before testing.

Verified in workspace: TypeScript syntax using Node type stripping, fixture keys/URLs, API pagination, publication-filter rejection, CORS preflight response, existing image bytes and preserved original test count. Full TypeScript project validation, Next build and Playwright browser execution need the installed project dependencies/browser and were not run here. These are deterministic UI regression tests, not live Supabase integration tests; real RLS/records and media still need separate live verification.
