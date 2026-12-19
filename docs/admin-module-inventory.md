# Editorial modules

All endpoint suggestions are read-only build inputs. Fields are required unless marked optional in content-schema.md.

|Module|Source under src/content|Type and fields|Consumer|Proposed GET|
|---|---|---|---|---|
|Identity and contact|site.json|Site logo, mascot, phone, call, copyright|Header and Footer|/site|
|Menus and social|site.json|Site nav, services, account, footer, social link arrays|Navigation and Links|/site|
|Form labels|site.json|Site fields, three strings|ContactForm|/site|
|Services, industries, business lines, blog, careers, policies, vendors and SEO|pages/*.json|Page fields, metadata and optional preview image|Page and metadata generator|/pages|
|Hero, promotions and CTAs|pages/*.json|Section visibility, order, headings, text and links|Hero and Content|/pages/{id}|
|Equipment, brand partners and business cards|pages/*.json|Section items with media and links|Gallery, Partners and Business|/pages/{id}|
|Testimonials and questions|pages/*.json|Section quotes, images, names or question and answer pairs|Testimonials and Blocks|/pages/{id}|
|Media library|Embedded images and docs/asset-inventory.md|Local src and alt|Image|/media|

Future work includes normalizing repeated content, independent testimonial IDs, nested navigation, hours, application fields, newsletter settings and video records. No dashboard is implemented.