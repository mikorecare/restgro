import { Reveal } from "./Reveal";
import type { Section } from "@/lib/content";
import { heading, cards, heroImages } from "./service.utils";
import { Accent, Copy, Photos } from "./ServiceContent";
import styles from "./service.module.css";
export function ServiceFAQ({ faq }: {
    faq: Section;
}) {
    return <section className={`${styles.faq} ${styles.wrap}`}><Reveal direction="fade"><h2><Accent text="Frequently Asked Questions"/></h2></Reveal>{faq.items.map((i, n) => i.type === "faq" ? <Reveal key={n} direction="up" delay={Math.min(n * 65, 300)}><details open={n === 1}><summary>{i.text}<span aria-hidden="true"/></summary><p>{i.answer}{faq.items.slice(n + 1).filter((_, j) => j < faq.items.slice(n + 1).findIndex(x => x.type === "faq") || faq.items.slice(n + 1).findIndex(x => x.type === "faq") === -1).map((extra, j) => extra.type === "p" ? <span className={styles.extra} key={j}>{extra.text}</span> : null)}</p></details></Reveal> : null)}</section>;
}
