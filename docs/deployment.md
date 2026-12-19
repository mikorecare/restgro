# Static hosting

Build with npm ci and npm run build. Serve out/ as the document root, including _next, assets and all nested index files. Resolve directory URLs to index.html. Send missing requests to /404.html with HTTP 404. Avoid SPA rewrites. Use access controls on staging and keep indexing disabled. Only set NEXT_PUBLIC_INDEX=true for an approved production rebuild.

Suggested host redirects after review

|Legacy path|Destination|
|---|---|
|/contact/|/contact-us/|
|/services/on-site-survey/|/services/on-site-survey-services/|
|/services/delivery-of-equipment/|/services/delivery-service/|
|/services/food-service-plans-autocad-drawings/|/services/service-plans-autocad-drawings/|

Preserve the prior deploy for rollback. Verify sitemap.xml, robots.txt, nested refresh, 404 and asset caching after upload.