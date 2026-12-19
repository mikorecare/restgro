# RestGro — 3D Logistics Coverage patch

Applies to the modular Home from RestGro-Home-Refactor-Patch.zip.

## Installation

1. Extract the ZIP at the root of your existing Next.js application. Merge the `src` directory and overwrite **only** the two existing LogisticsCoverage files. The `logistics` folder is new.
2. Install the Three.js dependency if the codebase does not already contain it:

   ```sh
   npm install three
   npm install -D @types/three
   ```

   If Three.js is already installed (for a showroom, for example), retain the installed version and add matching types only if missing.
3. Confirm the existing Home component still imports `LogisticsCoverage` and places it beneath Shipping. There is no change to Home.tsx, app routes, global layout, shared components, app configuration, styles outside this section, or the public folder.
4. Run `npm run dev`; scroll to National Logistics & Service Coverage. Then run the project's usual type check and `npm run build`.

## Files

- `src/components/home/LogisticsCoverage.tsx`: existing section, now delegates to the map.
- `src/components/home/LogisticsCoverage.module.css`: section-scoped styles.
- `src/components/home/logistics/LogisticsMap.tsx`: accessible HTML flags, dialogs, viewport lifecycle, pause control and existing-map fallback.
- `LogisticsMap.module.css`: responsive scoped styling.
- `scene.ts`: WebGL creation, fixed orthographic camera, lighting, rendering and disposal.
- `geometry.ts` / `boundaries.json`: geographic geometry.
- `models.ts`: stylized low-poly meshes for seven landmarks, a RestGro headquarters, trucks and cargo planes.
- `transport.ts`: illustrative vehicle paths and animation.
- `regions.ts`: the seven regions, landmark display positions, modal copy, delivery link and headquarters coordinates.
- `flags.ts`: local embedded PNGs of real state flags. No public assets copied and no remote image requests.

## Behavior

- Fixed, north-up elevated scene; no camera rotation, hover-dependent labels or external map SDK.
- Click a state flag to open its coverage details and access `/services/delivery-service/`.
- A user may pause motion. Reduced-motion preferences stop vehicle animation by default; off-screen/hidden-tab animation is stopped.
- The original static map is shown before the map is loaded and if WebGL is unavailable or lost:
  `/assets/41e596efb36eb1-MAP-NEW-1024x576.webp`.
- All seven flags and state boundaries render locally. Landmark miniatures are interpretive models positioned within each corresponding state for readability, not accurate site-scale geometry or exact landmark coordinates.
- Routes are decorative illustrations of regional delivery coverage, not actual truck routes, guaranteed air service, or live tracking.
- No GLB files, new public assets, API keys, server endpoints or package.json replacements are required.

## Verification

The changed components were independently checked with TypeScript and actual Chromium WebGL rendering on desktop and mobile. Flag modal opening/closing and responsive overflow were checked. Your complete local Next.js application was not available, so run the full application build after merging.
See RESTGRO-3D-MAP-NOTICES.md for sources and third-party notices.
