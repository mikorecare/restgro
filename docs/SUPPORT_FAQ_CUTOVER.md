# Support Center — grouped FAQ page

The existing legacy route had 48 questions under one page_key; the new dedicated route keeps the original SEO metadata and uses the existing anonymous published FAQ loader, newsletter, call-to-action, header/footer and shared design tokens. The desktop topic sidebar becomes a native topic selector on phones. Accordions show the first answer initially and preserve answer intros, extra paragraphs and nested lists. The existing RestGro café photo is reused as the hero because the exact screenshot background was not identified; no new image or asset duplicate is added.

## Apply the website patch first

Back up the website. Extract the website ZIP into the RestGro website root, not the admin app. If the shared files src/lib/page-route.ts or src/components/data/LiveFAQs.tsx have changed since this baseline, merge the two small changes in docs/support-faq-integration.patch rather than overwriting them:
- register /frequently-asked-questions/ as dedicated (avoids a duplicate catch-all static export);
- allow the previous legacy FAQs consumer (/home-3/) to read the new child page keys as well as the old base key.

The new page handles legacy and classified keys so the website can be deployed before the SQL. Set the existing public Supabase URL and publishable key, run npm run typecheck and npm run build, and preview /frequently-asked-questions/. Ensure the existing newsletter endpoint NEXT_PUBLIC_NEWSLETTER_URL is configured if direct subscription is desired; otherwise the shared component uses its existing email-request fallback. No newsletter integration is changed.

## Group database records (no schema migration)

Run the SQL ZIP scripts in order in the existing Supabase SQL Editor. Review 01 first, back up data, then run 02 on the correct project. It updates only exact known legacy questions in the base FAQ collection; IDs, content, sorting and is_active remain unchanged. The unique(page_key,sort_order) constraint will reject any conflicting row. The statement is transactional and safe to rerun. Rows that have been edited and no longer match exact question text are retained under Other questions until manually categorized.
Run 03 to verify the new groups are anonymously readable. Inactive rows are intentionally NOT published; review and activate approved questions in the admin. Existing RLS is unchanged.

Admin already groups by page_key. To add or recategorize a question, use one of these keys:
- frequently-asked-questions/common — Commonly Asked Questions
- frequently-asked-questions/account — Account Information
- frequently-asked-questions/checkout — Checkout
- frequently-asked-questions/company — Company
- frequently-asked-questions/orders — Orders
- frequently-asked-questions/payment — Payment
- frequently-asked-questions/privacy — Privacy
- frequently-asked-questions/products — Products
- frequently-asked-questions/returns — Returns
- frequently-asked-questions/sales-tax — Sales Tax & Exemptions
- frequently-asked-questions/shipping — Shipping
- frequently-asked-questions/shopping — Shopping
- frequently-asked-questions/warranties — Warranties

Groups without active records are hidden. Unknown or unclassified keys remain visible under Other questions. Sort order is local to each page key; avoid duplicate values within a group. The password reset question is classified under Checkout to match the supplied reference. Home and service FAQ keys are not affected. No admin patch is required for the supplied admin baseline.

## Validation
TypeScript and targeted ESLint passed. Local data test confirmed 48 existing seed questions mapped once into all 13 topics, Checkout contains five, unrelated FAQs excluded, unknown questions retained. Main production build blocked by missing Supabase configuration in existing product SEO prebuild. New browser regression test is included but not executed; verify desktop/mobile, dark mode, keyboard, open/close, live data and newsletter locally. Hosted SQL has not been executed or verified. Content and publication state must be reviewed before going live.

## Changelog
- Dedicated Support Center route, responsive topic navigation and native accordion answers.
- Maintain legacy route compatibility while restoring server-managed FAQ categories through existing page_key fields.
- Existing site metadata, newsletter integration and unrelated FAQ groups retained.
