# Route baseline (verify against checkout)
- / — Home
- /about-us/ — About
- /services/ and /services/[slug]/ — services; menu trigger should not navigate directly
- /shop/ — Products navigation must resolve locally
- /blog/ — Blog
- /we-buy-equipment/ — equipment submission
- /apply-influencer-program/ — influencer application
- /vendor/ — vendor grid; preserve existing vendor detail routes
- /careers/ and /contact-us/ — verify existing implementation

Keep dedicated route registry, legacy catchall and content validation consistent. Do not delete JSON used by service or vendor detail routes. Verify links and trailing slash behavior.
