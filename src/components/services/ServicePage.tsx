import type { Page } from "@/lib/content";
import { Reveal } from "./Reveal";
import { MarketingSections } from "@/components/layout/Marketing";
import { heading, cards } from "./service.utils";
import { ServiceHero } from "./ServiceHero";
import { ServiceIntroduction } from "./ServiceIntroduction";
import { ServiceBenefits } from "./ServiceBenefits";
import { ServiceConsultation } from "./ServiceConsultation";
import { ServiceFAQ } from "./ServiceFAQ";
import styles from "./service.module.css";
export { isServicePage } from "./service.utils";
export function ServicePage({ page }: {
    page: Page;
}) {
    const [hero, intro, ...rest] = page.sections;
    const faq = rest.find(s => s.items.some(i => i.type === "faq"));
    const body = rest.filter(s => s !== faq && !/newsletter|dream kitchen/i.test(heading(s)));
    const feature = body.find(s => cards(s).length >= 3);
    const consultation = body.find(s => s.id.endsWith("-708a0c9"));
    const remaining = body.filter(s => s !== feature && s !== consultation);
    return (<main className={styles.page}>
   <ServiceHero hero={hero} pageId={page.id}/>
   <ServiceIntroduction intro={intro}/>
   {feature && <ServiceBenefits feature={feature} phonePage={page.id === "services_phone-consultation"}/>}
   {remaining.map(section => <ServiceIntroduction key={section.id} intro={section}/>)}
   <ServiceConsultation consultation={consultation} pageId={page.id}/>
   {faq && <ServiceFAQ faq={faq}/>}
   <MarketingSections
     wrapNewsletter={content => <Reveal direction="up">{content}</Reveal>}
     wrapCTA={content => <Reveal direction="fade">{content}</Reveal>}
   />
  </main>);
}
