import type { Item } from "./service.utils";
import styles from "./service.module.css";
export function Accent({ text }: {
    text: string;
}) { const words = text.split(" "); const split = Math.max(1, Math.ceil(words.length / 2)); return <>{words.slice(0, split).join(" ")} <span>{words.slice(split).join(" ")}</span></>; }
export function Photos({ items }: {
    items: Item[];
}) { return <div className={styles.photos} data-multiple={items.filter(i => i.type === "image").length > 1}>{items.map((i, n) => i.type === "image" ? <img key={n} src={i.image.src} alt={i.image.alt} loading="lazy"/> : null)}</div>; }
export function Copy({ items }: {
    items: Item[];
}) { return <>{items.map((i, n) => i.type === "p" ? <p key={n}>{i.text}</p> : i.type === "h2" || i.type === "h3" ? <h3 key={n}>{i.text}</h3> : null)}</>; }
