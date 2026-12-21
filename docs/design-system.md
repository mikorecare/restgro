# Design system

## Public cards

Use `src/app/cards.css` for shared surfaces inside `.rg-site`. Add `.rg-card` to a new standalone panel. Existing grids use their semantic selectors so legacy pages inherit the same finish without new wrappers. Reuse the card padding, corner, stroke, depth and ink variables. Keep text readable over the base surface even when gradients are unavailable.

- Product and featured inventory tiles use a neutral, softly lit image area. Preserve intrinsic proportions and cap the display size with `object-fit: contain`. Keep availability, prices and the shared `ProductActions` footer clear of the photograph. Let long names wrap.
- Category cards separate labels from photos. Keep brand marks on a light backing in either theme and preserve their aspect ratios.
- Service panels use blue linework and orange highlights. Editorial, testimonial and form panels use quieter framing so the text or inputs lead.
- Use native links and buttons with visible keyboard focus. Keep actions available on touch. Reserve lift for hover-capable devices and respect reduced motion. Entry effects must leave content visible without JavaScript or animation support.

After an export, run `npm run test:e2e -- tests/cards.spec.ts`. Check the shop, home inventory, service details, legacy grids, forms and editorial pages in both themes. Include narrow phones, tablets, long titles, small images, sold stock, dialog dismissal and keyboard filtering.

See src/app/globals.css for immutable blue #00AEEF, black #000000, white #FFFFFF, orange #F6891F, green #34A937 and red #ED0000. Suggested proportions are 45/20/20/10/5 with the last share split across status colors. Semantic variables change under .dark. CTA labels use black on orange for contrast.

The captured desktop hero used a system sans stack at 600 and 72px with 100.8px line height. Its static counterpart uses system UI. Comfortaa, Quicksand and Open Sans use local Latin variable fonts from Fontsource via next/font/local. Arial is the fallback accent in place of unavailable Agrandir Narrow. Preserve original logo proportions and white backing on dark surfaces.
