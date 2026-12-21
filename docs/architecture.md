# Architecture baseline
Next.js App Router / TypeScript. Shared layout owns header, footer and floating controls. Shared Marketing and WhyChooseRestGro components should not be duplicated.

Home is composed of Hero, Divisions, HomeServices, Partners, FeaturedInventory, Shipping, LogisticsCoverage, Testimonials, WhyChooseRestGro, FAQ and MarketingSections. Keep logistics immediately after Shipping. Showroom components live under src/components/showroom; preserve scene assets, transitions, pins and modal behavior. Keep page-specific styles scoped and reuse existing content JSON where applicable.

The Home hero lives in `src/components/home/Hero.tsx`. It owns the showroom wrapper, while `Home.tsx` composes the page. `SiteControls.tsx` animates main content on client route changes. `route-motion.css` reveals new main elements on document navigation. App Router changes reuse that animation when available. Hash changes stay inside the page. Both respect reduced motion. `ThemePreference` in `src/components/client.tsx` restores the saved theme after hydration and on browser history restores without injecting inline scripts. `Hero.tsx` provides the showroom button markup, and `Showroom.tsx` supplies the click handler.

3D logistics: the checkout includes `LogisticsCoverage` and `home/logistics/LogisticsMap.tsx` after Shipping. The original plan described an isolated canvas, fixed map-like camera, seven state flags and landmarks, Moultrie hub, animated trucks and aircraft. Keep static map fallback; routes are illustrative, not live tracking. Verify actual implementation before editing.


FeaturedInventory owns both Home product rows and reads `home/products.json`. Its scoped inventory styles are in `src/app/home.css`; product images use containment and existing native preview dialogs remain connected through layout interactions. Shop cards are independent.

WhyChooseRestGro stores its values in RESTGRO reading order. Its colocated CSS module uses column-first grid placement above 760px to preserve the original REST / GRO columns; mobile inherits the single-column layout in home.css.


Business JSON is now grouped under `src/content/data/`; the local provider scans its service, blog, job and vendor document folders plus `src/content/pages/`. Navigation, static pages and rendering remain local. The review export under `supabase/seed-data/` is not a runtime content source. See `docs/CONTENT-MIGRATION.md`.

Phase 3B introduces live anonymous Supabase reads for the canonical catalog and service/FAQ sections, preserving static export. See [SUPABASE_LIVE_READS.md](SUPABASE_LIVE_READS.md) for deployment, ownership and review limitations. Local route/metadata documents are retained for now.
