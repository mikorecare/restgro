# RestGro Website

Static corporate site migration in progress. Review docs/migration-audit.md before any release.

Use Node 24 LTS and npm ci. Run npm run dev for local editing. Run npm run lint, npm run typecheck, npm run build and npm run test:e2e in order. The browser tests need Microsoft Edge installed. Run npm start to serve out/ locally on port 4173. Upload the contents of out/ to static hosting after approval.

Edit src/content/site.json for navigation, contact labels and footer. Edit src/content/pages/*.json for page metadata and ordered sections. Rebuild after edits. See docs/content-schema.md.

Copy .env.example to .env.local as needed. Light is the default. NEXT_PUBLIC_THEME_SWITCH=true exposes a switch after the footer. NEXT_PUBLIC_FORM_URL accepts multipart name, email and message and must return HTTP success with JSON {"success":true}. Without it, the form directs visitors to call. NEXT_PUBLIC_COMMERCE_URL supplies the external store base. Missing destinations fall back to /contact-us/. Leave NEXT_PUBLIC_INDEX=false for preview builds. Never include private tokens in public variables.