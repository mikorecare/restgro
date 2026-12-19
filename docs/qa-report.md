# Export verification

On Windows with Node 24.18.0, npm run lint, npm run typecheck and npm run build completed without reported errors. npm run test:e2e passed both tests against out/ served on port 4173 in Edge. The final sitemap contains 52 paths. Direct navigation, main visibility, local anchor and image file existence, browser errors, home navigation and a missing URL status were checked.

Homepage overflow and keyboard service dropdown checks ran at 360, 390, 768, 1024, 1280, 1440 and 1920 pixels. Additional checks covered mobile menu, testimonial advance, FAQ expansion, dark class after reload and unavailable contact form. No inquiries sent.

See visual/ for paired 900px-high homepage captures. Desktop logo and hero proportions are similar, but the social strip uses text and the hero starts higher. Mobile header and heading are close, while CTAs wrap differently, business icons are absent and body text breaks differently. The source shows cookie and commerce overlays excluded from this build. No pixel equivalence claimed.

Outstanding QA includes all-page visual comparison, detailed content and accessibility review, full dark rendering review, Lighthouse, live commerce mappings and endpoint simulation. npm reported four moderate dependency advisories during installation. Review dependency updates before release.