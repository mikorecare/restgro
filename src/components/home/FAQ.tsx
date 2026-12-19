import faqs from "./faqs.json";

export function FAQ() {
  return <section className="rg-faq">
    <h2>Frequently <span>Asked Questions</span></h2>
    <h3>Commonly Asked Questions</h3>
    <div className="rg-wide">{faqs.map((f,i)=><details key={f.question} open={i===0}><summary>{f.question}</summary><p>{f.answer}</p></details>)}</div>
    <a className="rg-btn orange" href="/frequently-asked-questions/">See More FAQs</a>
  </section>;
}
