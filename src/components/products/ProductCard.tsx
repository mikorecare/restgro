import Image from "next/image";
import { ProductActions } from "./ProductActions";
import type { Product } from "./types";

export function ProductCard({ product, onPreview }: {
  product: Product;
  onPreview: (p: Product) => void;
}) {
  const preview = () => onPreview(product);
  return (
    <article className="rg-shop-card">
      <div className="rg-shop-photo">
        {product.image ? (
          <Image src={product.image} alt={product.name} width={320} height={320}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw" />
        ) : <span>Image unavailable</span>}
      </div>
      <div className="rg-shop-card-copy">
        <small>{product.category}</small>
        <button type="button" className="rg-shop-name" onClick={preview}>
          {product.name}
        </button>
        <strong>{product.price}</strong>
        {product.sold && <span className="rg-sold">Sold</span>}
        <ProductActions name={product.name} onPreview={preview} />
      </div>
    </article>
  );
}
