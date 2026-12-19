# Migration checklist

- [x] Reviewed robots.txt and all three sitemap aliases. All returned the same index of 12 child maps. The route inventory lists 629 entries. Exclusions include 556 product and taxonomy URLs, ten commerce templates, six transaction or catalog landing pages and five archives whose rendered heading was Shop.
- [x] Extracted 57 HTML documents. Published 52 static route previews including ten blog entries. Stored the five Shop archives as drafts. No private endpoints were queried.
- [x] Converted 445 image URLs into 443 distinct local WebP files at quality 88 with maximum width 1920. Added the original PNG favicon. See asset-inventory.md. These counts include unused source images.
- [x] Captured homepage references at three widths. Compare docs/visual/live-* with export-*.
- [ ] Reconcile extraction with each original. Generic section rendering flattens inline markup, lists, tables, gallery relationships and some repeated labels. Some text may be omitted or split. Review business and legal copy before release. Legacy /home-3/ and /careers-1/ remain previews alongside / and /careers/. Confirm redirects before indexing.
- [ ] Finish visual matching. Social icons, hero rotation and background slides, service graphics, video, card layouts, testimonial grouping and footer columns need work. Source desktop capture itself had partially styled sections. Cookie banner and transactional floating cart omitted. Some images lack useful alt text. Light and dark contrast need manual review.
- [ ] Restore specialized inquiry, application, newsletter and consultation workflows. Contact fields are a generic fallback. No original form schema or endpoint was verified. Protected email text omitted. Phone links remain available.
- [ ] Verify all links outside the sitemap and recover any additional landing pages. Compare structured data and social cards individually. Current JSON-LD is basic WebPage or Article data.
- [ ] Obtain the February brand PDF and licensed Agrandir Narrow if available. Only the directive was attached.
- Excluded by design — payments, cart, customer accounts, store logic, admin API and production deployment.