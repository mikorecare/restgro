# Migration log

## 2026-12-22 · CMS and public content

Prepared a forward-only product transaction and rich content and FAQ fields in 20261222000400_content_management.sql. Added public rich product previews, structured FAQ lists, generic service details and optional blog, team, careers and testimonial consumers. See [CMS rollout and rollback](docs/CMS.md). No hosted changes.

## 2026-12-21 · Public website cards

Unified catalog, service, editorial and legacy card surfaces across themes. Moved shop and featured inventory actions below contained photography, separated category captions and preserved brand logo backgrounds. Added keyboard, motion, filtering and image sizing coverage in `tests/cards.spec.ts`. See [design system](docs/design-system.md).

## 2026-12-21 · Staff administration

- Prepared the [staff lifecycle migration and rollback guide](docs/STAFF_LIFECYCLE.md). Tested only in disposable PostgreSQL. Added lifecycle RLS and concurrent membership tests. No public website runtime changes.

## 2026-12-19

- Initialized Next.js and the local JSON provider.
- Extracted corporate pages, local media, metadata and legacy route inventory.
- Added themed static templates, interactive controls and export tests.
- Kept five Shop archive duplicates unpublished. Remaining fidelity work is listed in docs/migration-audit.md.

## Content migration preparation

- Organized local business datasets and generated review-only Supabase seed JSON. See `docs/CONTENT-MIGRATION.md`.
