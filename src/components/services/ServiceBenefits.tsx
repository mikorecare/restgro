import { Reveal } from "./Reveal";
import type { Section } from "@/lib/content";
import { heading, cards, heroImages } from "./service.utils";
import { Accent, Copy, Photos } from "./ServiceContent";
import styles from "./service.module.css";
import { serviceIcons } from "@/components/layout/service-icons";
export function ServiceBenefits({ feature, phonePage, surveySteps = false }: {
    feature: Section;
    phonePage: boolean;
    surveySteps?: boolean;
}) {
    return <section className={styles.features}><div className={styles.wrap}><Reveal direction="fade"><h2><Accent text={heading(feature)}/></h2></Reveal>{feature.items.slice(1, 2).map((i, n) => i.type === "p" ? <p className={styles.lead} key={n}>{i.text}</p> : null)}<div className={`${styles.cards} ${surveySteps ? styles.surveySteps : ""}`}>{phonePage && <Reveal direction="up"><article className="rg-service-feature"><img src="https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/services/9f9f50ebf0732e99ad30e1f28d13e0e7c57a104e1ce67b277159aec699ed1285.webp" alt="RestGro mascot"/></article></Reveal>}{cards(feature).map((c, n) => <Reveal key={n} direction="up" delay={(n % (surveySteps ? 4 : 3)) * 100}><article className="rg-service-feature"><img src={`/assets/${serviceIcons[n % serviceIcons.length]}.webp`} alt=""/>{surveySteps && <span className={styles.stepNumber}>STEP {String(n + 1).padStart(2, "0")}</span>}<h3>{c.title}</h3>{c.description.map((d, j) => <p key={j}>{d}</p>)}</article></Reveal>)}</div></div></section>;
}
