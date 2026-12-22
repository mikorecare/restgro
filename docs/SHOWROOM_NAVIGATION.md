# Responsive showroom navigation

## Changes
- Desktop: destination-labeled Previous (navy/cyan) and Next (RestGro orange) buttons on opposite sides of the scene, with Exit in the upper-right and existing department select in the upper-left. Move side buttons lower during Entrance/Reception to leave Matt and Coolio's greeting bubbles unobstructed. The old controls in the directory dock are removed, but View more equipment and View services remain.
- Mobile (760px and below): full-width uncropped 16:9 scene, compact department picker above and a three-item navy navigation bar beneath the scene with destination labels and Exit. The bar is in the scene rather than fixed over the rest of the website and respects the bottom safe area.
- Preserve all seven stops, looping, direct department picks, clip skip/arriving behavior, swipe and keyboard shortcuts, reduced motion, previews, deep links, door animation and directory links.
- Temporarily hide the floating cart and call shortcuts only while the scene intersects the viewport (header phone remains available); restore when scrolling away or exiting. No new media assets, packages, SQL, routes or admin changes.

## Apply
Extract into the website root, not restgro-admin. Back up and merge changes into Tour.tsx and tests/showroom.spec.ts if these have newer edits. The supplied docs/showroom-navigation-integration.patch contains the precise changes for those two existing files; copy navigation.css separately. Run npm run typecheck and npm run build with the configured public Supabase environment. Open the showroom, proceed to New equipment, confirm Reception on the left and Reconditioned equipment on the right, check every room on desktop and mobile, and test Exit, video skips and the mobile swipe. Observe the scene's hotspots and floating shortcuts while scrolling.

## Validation
TypeScript and targeted ESLint passed. Playwright discovered all 10 showroom tests, including three new responsive layout and navigation tests at 1440, 390 and 320 px. Browser execution was not available in this environment (Chromium executable missing). Production build stopped before compilation at the existing product SEO prebuild because the public Supabase environment was not configured. No hosted operation or media modification was performed. Visual fit and interactive behavior require verification on the user's current checkout.
