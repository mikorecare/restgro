import Image from "next/image";
import type { Product } from "./types";
export function ProductCard({ product, onPreview }: { product: Product; onPreview: (p: Product) => void }) {
  return <article className="rg-shop-card">
    <div className="rg-shop-photo">{product.image ? <Image src={product.image} alt={product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw" /> : <span>Image unavailable</span>}
      <div className="rg-shop-tools"><button aria-label={`Preview ${product.name}`} onClick={() => onPreview(product)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button><a aria-label={`Inquire about ${product.name}`} href={`/contact-us/?product=${encodeURIComponent(product.name)}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 7h14l1 14H4L5 7Z M9 9V5a3 3 0 0 1 6 0v4"/></svg></a></div>
    </div><div className="rg-shop-card-copy"><small>{product.category}</small><button className="rg-shop-name" onClick={() => onPreview(product)}>{product.name}</button><strong>{product.price}</strong>{product.sold && <span>Sold</span>}</div>
  </article>;
}
