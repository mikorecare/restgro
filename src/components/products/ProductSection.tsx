import { ProductCard } from "./ProductCard";
import { Reveal } from "./Reveal";
import type { Product } from "./types";
export function ProductSection({ title, accent, products, onPreview, onAll, muted = false }: { title: string; accent: string; products: Product[]; onPreview: (p: Product) => void; onAll?: () => void; muted?: boolean }) {
  if (!products.length) return null;
  return <section className={`rg-shop-section ${muted ? 'rg-shop-muted' : ''}`}><div className="rg-shop-wide"><Reveal direction="left"><div className="rg-shop-heading"><h2>{title} <span>{accent}</span></h2>{onAll && <button className="rg-shop-btn" onClick={onAll}>View All Products →</button>}</div></Reveal><div className="rg-shop-grid">{products.map((p,i) => <Reveal key={p.id} delay={(i%5)*65}><ProductCard product={p} onPreview={onPreview}/></Reveal>)}</div></div></section>;
}
