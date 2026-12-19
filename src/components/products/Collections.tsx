import Image from "next/image";
import data from "./collections.json";
import { Reveal } from "./Reveal";
export function Collections({ onFilter }: { onFilter: (value: string) => void }) {
 return <><section className="rg-shop-section"><div className="rg-shop-wide"><Reveal direction="left"><h2>Shop by <span>Category</span></h2></Reveal><div className="rg-shop-grid">{data.categories.map((c,i)=><Reveal key={c.name} delay={i*65}><button className="rg-shop-category" onClick={()=>onFilter(c.name)}><Image src={c.image} alt="" width={300} height={240}/><span>{c.name}</span></button></Reveal>)}</div></div></section><section className="rg-shop-section rg-shop-muted"><div className="rg-shop-wide"><Reveal direction="left"><div className="rg-shop-heading"><h2>Shop by <span>Brands</span></h2><a className="rg-shop-btn" href="/vendor/">Explore Our Trusted Brands →</a></div></Reveal><div className="rg-shop-brands">{data.brands.map((b,i)=><Reveal key={b.name} delay={i*55}><button onClick={()=>onFilter(b.name)} aria-label={`Shop ${b.name}`}><Image src={b.image} alt={b.name} width={180} height={90}/></button></Reveal>)}</div></div></section></>;
}
