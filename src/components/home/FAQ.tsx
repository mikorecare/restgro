import { LiveFAQs } from "@/components/data/LiveFAQs";

export function FAQ() {
  return <section className="rg-faq">
    <h2>Frequently <span>Asked Questions</span></h2>
    <h3>Commonly Asked Questions</h3>
    <div className="rg-wide"><LiveFAQs pageKey="home" openFirst/></div>
    <a className="rg-btn orange" href="/frequently-asked-questions/">See More FAQs</a>
  </section>;
}
