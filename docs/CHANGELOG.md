# Change history — external patch baseline

## 2026-12-21 - Delivery truck loading states

Added five responsive SVG loader variants for live reads, static reduced-motion rendering and one placeholder row per pending product grid. Shop reports empty brand and category lists. Added a Playwright regression for delayed catalog responses, failure, retry, success and empty results.

## Earlier changes
These changes were prepared in prior ChatGPT work; installation and current behavior must be verified in Git.
- Dedicated App Router pages and modular service pages; shared marketing components.
- Services mega menu and navigation fixes.
- Products, blog, equipment purchase, influencer and vendor page patches.
- Recovered showroom-enabled Home; restored logistics section; split Home into section components.
- Showroom pins: always-visible labels and destination preview modals.
- 3D logistics map patch discussed/provided; verify actual files and integration.

Add dated entries for subsequent verified changes, including files, checks and unresolved issues.

## 2026-12-20 — Reception and browser history

- Rendered a silent, 6.4-second [approach to Matt and Coolio](../public/showroom/entrance-to-reception.mp4) at both sizes and refreshed the [walkthrough](showroom/walkthrough.mp4). The new offline performance in `scripts/reception-motion.h` includes gaze changes, blinking, alternating mouth movements and gestures. It settles before the still image takes over. The exit stays neutral.
- Moved the showroom button markup into the server-rendered hero. Replaced the theme provider's injected script with a saved preference listener and used a CSS page reveal to avoid interrupted native document transitions. Extended Back coverage to check the button, theme, active stop and console diagnostics.
- TypeScript, targeted ESLint, the 67-page build and all nine Playwright tests passed with one worker. The repository lint command still reports 13 errors and 22 warnings in other files. Also checked Back on the development server in Edge with desktop and emulated phone viewports. An older tab with out-of-date scripts may need a hard refresh.

- Updated only Matt’s performance in the approach video and refreshed both sizes and the walkthrough preview. He faces forward with subtle speech and hand gestures. Tests were not rerun for this video revision.

## 2026-12-20 — Homepage and showroom

- Verified the split Home sections, logistics map and destination previews in the current checkout. Updated the existing showroom wrapper and styles for glass doors, a matching exit, focus restoration, text balloons and more prominent controls. Kept the refactored Home composition intact.
- Brought Matt and Coolio closer in both entrance WebPs and recalibrated the camera. Rebuilt the eight adjacent MP4s and refreshed the [tour preview and captures](showroom/README.md).
- Added reduced-motion-aware transitions for App Router and supported same-origin document navigation. Disabled broken segment prefetches on vendor and blog cards in the static export. Added a string guard for blog FAQ answers to restore the TypeScript build.
- Fixed narrow-screen overflow on the homepage logo rails and inventory heading. Updated the tests to exercise service previews and the revised keyboard and speech balloon behavior.
- Typecheck, the production export of 67 pages, targeted ESLint and nine Playwright tests passed. Verified the entry and exit on emulated touch and desktop in Edge. Physical phones and other browser engines remain untested. Repository-wide ESLint still reports existing errors in other files.

## 2026-12-21 — Featured inventory cards

- Restyled both Home inventory rows using existing brand tokens, contained product photography, aligned pricing and bottom action controls. Preserved existing data, links, preview dialogs and responsive horizontal scrolling. No assets or dependencies added. Runtime checks pending (dependencies not supplied).

## 2026-12-21 — RESTGRO value sequence

- Corrected the shared WhyChooseRestGro value data to follow RESTGRO in DOM and mobile reading order. A scoped CSS module preserves the desktop REST / GRO column arrangement above 760px. Existing typography, copy, assets and inventory styles are unchanged.
- Source-level checks passed for copy preservation, acronym order and desktop placement. Full build and browser testing not run (dependencies and Chromium executable unavailable).


## Content migration preparation

- Relocated business JSON and archived inactive WordPress imports; preserved published document slugs and the existing frontend. Added a review-only consolidated seed export. No database connection or SQL migration was performed.
