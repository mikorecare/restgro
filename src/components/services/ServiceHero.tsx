import {picture} from "@/components/data/RichContent";
import { Reveal } from "./Reveal";
import type { Section } from "@/lib/content";
import { heading, cards, heroImages } from "./service.utils";
import { Accent, Copy, Photos } from "./ServiceContent";
import styles from "./service.module.css";
export function ServiceHero({ hero, pageId,image }: {
    hero: Section;image?:string|null;
    pageId: string;
}) {
    const title = heading(hero);
    return <section className={styles.hero} style={{ backgroundImage: `linear-gradient(#000b,#000b),url('${picture(image).replaceAll("\u0027","%27")||heroImages[pageId]||"/assets/bdca8a67d4475f-food-preparation-1.webp"}')` }}><h1><Accent text={title}/></h1><Copy items={hero.items}/></section>;
}
