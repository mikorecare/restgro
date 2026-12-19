import Link from "next/link";
import { VendorGrid } from "./VendorGrid";
import { vendorContent as content } from "./data";
export function VendorPage() {
  return <main className="rg-vendor-page">
    <section className="rg-vendor-hero"><h1>{content.title}</h1><p>{content.description}</p></section>
    <section className="rg-vendor-partners" aria-labelledby="vendor-partners-title">
      <h2 id="vendor-partners-title">Our Trusted <span>Partners</span></h2>
      <p>{content.intro}</p><VendorGrid />
    </section>
    <section className="rg-dream"><h2>{content.ctaTitle}</h2><p className="rg-intro">{content.ctaText}</p><Link className="rg-btn orange" href={content.ctaLink?.href ?? "/contact-us/"}>{content.ctaLink?.text ?? "Get My Free Quote"}</Link></section>
  </main>;
}
