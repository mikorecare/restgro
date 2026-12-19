# Architecture baseline
Next.js App Router / TypeScript. Shared layout owns header, footer and floating controls. Shared Marketing and WhyChooseRestGro components should not be duplicated.

Home is composed of Hero, Divisions, HomeServices, Partners, FeaturedInventory, Shipping, LogisticsCoverage, Testimonials, WhyChooseRestGro, FAQ and MarketingSections. Keep logistics immediately after Shipping. Showroom components live under src/components/showroom; preserve scene assets, transitions, pins and modal behavior. Keep page-specific styles scoped and reuse existing content JSON where applicable.

3D logistics: proposed/patch-stage isolated canvas, fixed map-like camera, seven state flags and landmarks, Moultrie hub, animated trucks and aircraft. Keep static map fallback; routes are illustrative, not live tracking. Verify actual implementation before editing.
