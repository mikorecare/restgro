# RestGro — standing agent instructions

Read and follow [shared RestGro instructions](../restgro-workspace/AGENTS.md) alongside these website rules before starting work.

Treat the current Git working tree as the source of truth. External patches may have changed it since your last session. Before editing, inspect git status, recent commits, relevant files and docs. Never discard user changes or restore older files over newer work. Read docs/ARCHITECTURE.md, ROUTES.md and BRAND_GUIDELINES.md as relevant.

- Preserve existing working pages, showroom, navigation, animations and shared components. Make targeted changes; avoid wholesale rewrites.
- Use Next.js App Router, TypeScript and existing conventions. Preserve static export compatibility where configured.
- Reuse assets and content sources; do not duplicate JSON, images or GLBs. Use structured data for genuinely editable collections.
- Keep Services a dropdown, not an immediate navigation link; ensure header and footer menus remain clickable.
- Keep showroom labels visible without hover; destination pins open preview modals before navigation.
- Scope new styles; support mobile, keyboard access and reduced motion. Lazy-load expensive 3D scenes and pause offscreen rendering.
- Never claim a form, commerce integration or logistics tracking works without verification.
- Run available type checks, lint and build; report failures and untested behavior. Update relevant docs and changelog after changes. Do not commit unless requested.

## Synchronization
At the start of each session reconcile these documents against the actual repository. Record missing or conflicting patches rather than assuming they are installed. Preserve unrelated changes. Treat the accompanying docs as a baseline, not a verified inventory of the current checkout.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
