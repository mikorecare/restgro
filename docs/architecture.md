# Architecture

The optional catch-all App Router route enumerates published slugs at build time. LocalJsonContentProvider validates source files with Zod. Server Components map approved section kinds to React elements. Text is escaped by React. JSON-LD is serialized with less-than escaping. Only themes, carousel and contact state need client code. Navigation and FAQ disclosures use native details. No application server is required.

The migration used public HTML and sitemap snapshots. Raw captures remain untracked in .crawl. The source of truth for subsequent edits is the validated JSON in Git.