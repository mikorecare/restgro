import { Reveal } from "./Reveal";
import type { Section } from "@/lib/content";
import { heading, cards, heroImages } from "./service.utils";
import { Accent, Copy, Photos } from "./ServiceContent";
import styles from "./service.module.css";
export function ServiceHero({ hero, pageId }: {
    hero: Section;
    pageId: string;
}) {
    const title = heading(hero);
    return <section className={styles.hero} style={{ backgroundImage: `linear-gradient(#000b,#000b),url('${heroImages[pageId]}')` }}><h1><Accent text={title}/></h1><Copy items={hero.items}/></section>;
}
