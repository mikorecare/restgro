import Image from "next/image";
import { productHref } from "@/lib/product-route";
import { ProductActions } from "./ProductActions";
import type { Product } from "./types";

export function ProductCard({
  product,
  onPreview,
}: {
  product: Product;
  onPreview: (p: Product) => void;
}) {
  const preview = () => onPreview(product);
  return (
    <article className="rg-shop-card">
      <a
        className="rg-shop-photo"
        href={productHref(product.key)}
        aria-label={`View ${product.name}`}
      >
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            width={320}
            height={320}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
          />
        ) : (
          <span>Image unavailable</span>
        )}
      </a>
      <div className="rg-shop-card-copy">
        <small>{product.category}</small>
        <a className="rg-shop-name" href={productHref(product.key)}>
          {product.name}
        </a>
        <strong>{product.price}</strong>
        {product.sold && <span className="rg-sold">Sold</span>}
        <ProductActions name={product.name} onPreview={preview} />
      </div>
    </article>
  );
}
