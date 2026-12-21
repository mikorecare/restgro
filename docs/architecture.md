# Architecture baseline
Next.js App Router / TypeScript. Shared layout owns header, footer and floating controls. Shared Marketing and WhyChooseRestGro components should not be duplicated.

Home is composed of Hero, Divisions, HomeServices, Partners, FeaturedInventory, Shipping, LogisticsCoverage, Testimonials, WhyChooseRestGro, FAQ and MarketingSections. Keep logistics immediately after Shipping. Showroom components live under src/components/showroom; preserve scene assets, transitions, pins and modal behavior. Keep page-specific styles scoped and reuse existing content JSON where applicable.

The Home hero lives in `src/components/home/Hero.tsx`. It owns the showroom wrapper, while `Home.tsx` composes the page. `SiteControls.tsx` animates main content on client route changes. `route-motion.css` reveals new main elements on document navigation. App Router changes reuse that animation when available. Hash changes stay inside the page. Both respect reduced motion. `ThemePreference` in `src/components/client.tsx` restores the saved theme after hydration and on browser history restores without injecting inline scripts. `Hero.tsx` provides the showroom button markup, and `Showroom.tsx` supplies the click handler.

3D logistics: the checkout includes `LogisticsCoverage` and `home/logistics/LogisticsMap.tsx` after Shipping. The original plan described an isolated canvas, fixed map-like camera, seven state flags and landmarks, Moultrie hub, animated trucks and aircraft. Keep static map fallback; routes are illustrative, not live tracking. Verify actual implementation before editing.


FeaturedInventory owns both Home product rows and reads published Supabase products via `loadProducts` and `placedProducts`. Its scoped inventory styles are in `src/app/home.css`; product images use containment and existing native preview dialogs remain connected through layout interactions. Shop cards are independent.

WhyChooseRestGro stores its values in RESTGRO reading order. Its colocated CSS module uses column-first grid placement above 760px to preserve the original REST / GRO columns; mobile inherits the single-column layout in home.css.


Business JSON is now grouped under `src/content/data/`; the local provider scans its service, blog, job and vendor document folders plus `src/content/pages/`. Navigation, static pages and rendering remain local. The review export under `supabase/seed-data/` is not a runtime content source. See `docs/CONTENT-MIGRATION.md`.

Phase 3B introduces live anonymous Supabase reads for the canonical catalog and service/FAQ sections, preserving static export. See [SUPABASE_LIVE_READS.md](SUPABASE_LIVE_READS.md) for deployment, ownership and review limitations. Local route/metadata documents are retained for now.

## Public data loading

Static exports use client-side `usePublicData` for live reads. Concurrent requests share a promise. Each REST page has a 20-second timeout. Render `DataStatus` while pending or on failure, and pass empty after a successful read with no displayable entries. Retry starts a new request. Synchronous filters and previews with available data need no loader.

`src/components/ui/TruckLoader.tsx` provides a CSS-animated SVG with a static reduced-motion state. Use `inline` in compact controls, `card` in previews, `section` for collections, `page` for the main content area and `overlay` inside a positioned container with reserved height. Pass a visible `message`, optional accessible `label` and optional CSS width or pixel number as `size`. The overlay leaves controls clickable. Home and shop pass `grid` to DataStatus to reserve one responsive card row with a single status announcement. Future admin screens can import TruckLoader independently of public reads.
