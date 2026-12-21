import { Reveal } from "./Reveal";
import type { Section } from "@/lib/content";
import { heading, cards, heroImages } from "./service.utils";
import { Accent, Copy, Photos } from "./ServiceContent";
import styles from "./service.module.css";
import { serviceIcons } from "@/components/layout/service-icons";
export function ServiceBenefits({ feature, phonePage }: {
    feature: Section;
    phonePage: boolean;
}) {
    return <section className={styles.features}><div className={styles.wrap}><Reveal direction="fade"><h2><Accent text={heading(feature)}/></h2></Reveal>{feature.items.slice(1, 2).map((i, n) => i.type === "p" ? <p className={styles.lead} key={n}>{i.text}</p> : null)}<div className={styles.cards}>{phonePage && <Reveal direction="up"><article className="rg-service-feature"><img src="/assets/9f9f50ebf0732e-Coolio-with-Shadow.webp" alt="RestGro mascot"/></article></Reveal>}{cards(feature).map((c, n) => <Reveal key={n} direction="up" delay={(n % 3) * 100}><article className="rg-service-feature"><img src={`/assets/${serviceIcons[n % serviceIcons.length]}.webp`} alt=""/><h3>{c.title}</h3>{c.description.map((d, j) => <p key={j}>{d}</p>)}</article></Reveal>)}</div></div></section>;
}
