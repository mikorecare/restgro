# Repository conventions

Preserve live RestGro layouts, copy, paths and approved artwork. Keep the six brand values in globals.css unchanged. Use local assets with appropriate alt text. Keep business data in validated JSON and read it via src/lib/content.ts. Add section types to both the schema and the component registry. Prefer Server Components. Keep output export-compatible and all commerce external. Never embed WordPress scripts, credentials, tracking or admin features. Respect robots rules and do not send real form submissions. Run lint, typecheck, build and Playwright on out/ before committing. Record gaps and compare against docs/visual. Production deployment requires approval.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
