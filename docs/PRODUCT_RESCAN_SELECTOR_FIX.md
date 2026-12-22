# Legacy product rescan — selector correction (2026-12-22)

Apply this patch to the website root only after the previous product-detail/recovery patch. Back up the two changed files or commit local changes first. No package changes, migrations, media uploads, admin changes or Supabase writes.

The live Green Epoxy shelving product verified in a browser uses H2 .product_title, Woolentor widgets for price, stock, categories and gallery, and form.variations_form with embedded data-product_variations. The prior H1-only selector rejected it. The page exposes six sizes with individual prices, category links (including duplicate labels with different URLs), gallery, condition and origin.

## Verify before rescanning

From the RestGro website directory, run:

```powershell
node --test tests/product-detail-review.test.mjs
node scripts/restgro-review-product-details.mjs scan green-epoxy-5-shelf-wire-shelving-units-for-sale
```

The single scan prints the captured record and writes timestamped JSONL under ../restgro-product-review. Compare the result with the original page. Expect the title, price range, 9 category links, six variations when embedded, description and additional information. These are live source observations, not guaranteed future values. If extraction fails, share the new error (now includes page title and headings). Do not run the full scan until the single item is verified.

```powershell
node scripts/restgro-review-product-details.mjs scan
```

The full scan stops after three consecutive errors. Old timestamped reports are retained. Use the newest report; no migration or database update occurs. See PRODUCT_DETAIL_AND_RESCAN.md for reconciliation rules.

Captured category_links preserve distinct category URLs even if categories deduplicates display names. Variation options, prices, stock, descriptions and images are review-only source candidates; variation_data_status identifies absent/invalid embedded data. Product tags can appear as source slugs without visible tag labels. No inferred availability; no reconstruction of missing variant data. Product schema image fallback requires matching heading and is used only if the observed gallery has no images. Some legacy pages may still have other templates or content absent in raw HTTP; inspect failures before attempting controlled backfill. The website does not yet implement a variant inventory model; plan that separately before import.

Browser markup on the supplied product was inspected, but the Node HTTP request was not executed against the live site from this environment. Four offline extraction tests pass. The source plan still contains 337 exact URLs, 249 exact seed matches. No rerender/build required for this review-only Node script and test patch.
