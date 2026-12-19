# Content contracts

Zod schemas in src/lib/content.ts define Site, Page and Section. Pages require a unique id, slash-delimited slug, kind, published or draft status, SEO title, description string, canonical URL and sections. The SEO image is optional. Each section needs a unique id, approved type, boolean isVisible, integer sortOrder and nonempty items.

Items are headings h1 through h6, paragraphs, links with text and href, images with local src and alt and optional href, or FAQ pairs with text and answer. Supply empty alt only for decorative images. Media references must exist. Items still use document order. Independent record IDs for nested items and normalized shared records remain future work.

Site requires logo, mascot, social, account, nav, services, footer, phone, call label, copyright and three form fields. The third nav record owns the service dropdown. Keep the order until a nested navigation schema replaces it.