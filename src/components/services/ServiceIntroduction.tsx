import { Reveal } from "./Reveal";
import type { Section } from "@/lib/content";
import { heading, cards, heroImages } from "./service.utils";
import { Accent, Copy, Photos } from "./ServiceContent";
import styles from "./service.module.css";
export function ServiceIntroduction({ intro }: {
    intro: Section;
}) {
    return <section className={`${styles.intro} ${styles.wrap}`}><Reveal direction="left"><h2>{heading(intro)}</h2><Copy items={intro.items.filter(i => i.type !== "h2")}/></Reveal><Reveal direction="right"><Photos items={intro.items}/></Reveal></section>;
}
