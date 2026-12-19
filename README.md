# RestGro — About Us + shared global layout

This archive contains the updated full src/ directory and the full supplied public/ archive, plus the existing homepage assets. It is an update for your existing Next.js project. No packages or root configuration files have been changed.

## Install into the existing project

1. Back up the project or commit your current changes.
2. Extract this ZIP, then merge its src/ and public/ directories into your project root. Keep your existing package.json, next.config, lock file, Tailwind/PostCSS configuration, and environment variables.
3. Ensure there is only one catch-all directory: src/app/[...path]. Remove or move the obsolete src/app/[[...path]] outside app/ if present. The root page and /about-us/ have their own explicit routes.
4. The new shared components are in src/components/layout. The old src/components/home/ServicesMegaMenu.tsx, HomeControls.tsx and interactions.ts are no longer used. You may delete those old copies. The extracted src/content/pages/about-us.json and home.json are no longer used; if present from a merge, they are ignored by the loader and may be removed.
5. Keep output: "export", trailingSlash: true and images.unoptimized: true in next.config. Run npm run dev. Before deployment run npm run build and serve out/.
6. Test Home, About Us, Services, Contact Us, Blog, Careers and the 404 page. Test scroll/sticky navigation, Services hover and keyboard access, team pagination, dark mode and mobile view.

## Structure

- src/app/layout.tsx is the one root layout, with the top welcome strip, sticky header, desktop Services mega menu, mobile navigation, footer, call and inventory/commerce links, and cookie notice.
- src/components/layout/SiteChrome.tsx contains header and footer only once. ActiveLink.tsx handles current-route highlighting.
- src/components/layout/Marketing.tsx contains the shared newsletter and final CTA, included on Home and About Us.
- src/app/page.tsx and src/components/home/Home.tsx contain Home only.
- src/app/about-us/page.tsx and src/components/about/About.tsx contain About Us only, with dedicated markup for the hero, statistics, Who We Are, mission and vision, team and core values.
- src/components/about/team.json is the single new editable collection (seven team members with original photos, names, positions and biographies). The statistics, copy, layout and values live directly in JSX. Existing Home collections remain unchanged.
- src/app/globals.css defines Tailwind brand/color and font tokens, including dark mode. home.css contains shared site / Home styles; about.css contains About Us styles; legacy.css isolates remaining unconverted page content.
- Other legacy pages are still generated from the existing JSON records, but all use the new root chrome. They have not yet been visually redesigned page by page.
- src/lib/content.ts and sitemap.ts recognize the dedicated Home and About Us paths, preventing duplicate catch-all generation.

## Assets and limitations

All files from your supplied original public.zip are included unchanged. Existing extractions under public/restgro are preserved. No asset deduplication was performed. The full public/assets directory includes all original portraits and About Us artwork that was supplied.

The exact kitchen photograph behind the About Us hero was not among the supplied media. A similar hospitality photo already in the original public/assets archive is used as a temporary background (/assets/0236fe5a067b40-engroupcafe0020.webp); change the URL in about.css when the actual original is available. No screenshot is used as a page background.

The displayed four milestone figures were taken from the supplied reference screenshots. Verify they are still current before publishing. The team carousel opens with the founder and allows manual selection of every team member rather than forcing automatic movement while reading.

No WooCommerce backend, checkout, cart state, login or separate admin app has been implemented. Existing external commerce URL and contact fallbacks are retained. In the absence of a newsletter endpoint, the form opens an email request and does not falsely show a success message.

## Validation performed

- Parsed all TypeScript and TSX source files with a bundled Babel parser.
- Verified all extracted content asset references exist in the included public folder.
- Generated a static markup test for Home, About Us and one remaining Services page: exactly one header, one footer and one main in each; no missing image references or duplicate IDs in the tested markup; active nav routes were correct.
- Full Next.js dependency installation, production build and real browser rendering could not be executed in this environment. Run the project checks above in your existing local environment.
