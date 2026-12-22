# Editorial media migration

Follow the existing CATALOG_MEDIA_MIGRATION.md security and backup guidance. This separate script preserves the previous migration state. It selects blog, service, team, testimonial and job images from seed data and live database fields. It also rewrites exact matching references in other website source files. No schema changes.

Use a dedicated external backup directory and the existing private environment file configured for the website's Supabase project. Run from the website root with Node 20+.

1. `node scripts/restgro-migrate-editorial-media.mjs plan`
2. `node --env-file=../restgro-media.env scripts/restgro-migrate-editorial-media.mjs upload`
3. Review `.restgro-editorial-media-migration/database-update.sql` and execute in the development SQL Editor. If rows changed, regenerate using the same command with `database-sql` instead of `upload`.
4. `node --env-file=../restgro-media.env scripts/restgro-migrate-editorial-media.mjs rewrite`
5. Run `npm run typecheck`, `npm run lint`, `npm run build`; review all editorial pages, SEO images, and browser network requests. Check admin previews as well.
6. Only after review: `node --env-file=../restgro-media.env scripts/restgro-migrate-editorial-media.mjs prune --confirm-build-and-review`. Rebuild and review again.

The offline plan found 36 paths, 36 unique objects, 1,658,696 bytes. Live rows may add candidates. The script verifies remote bytes, checks database references and backs up local files before deletion. Do not commit operational state or secrets. Keep backups. If a remaining local reference blocks pruning, inspect it rather than bypassing the guard. This patch does not modify the admin editor, upload files, execute SQL or verify a live build. Shared workspace instructions were unavailable.
