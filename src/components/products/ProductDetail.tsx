"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  loadProductDetail,
  loadProducts,
  relatedProducts,
  type Product,
} from "@/lib/supabase/catalog";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { productHref } from "@/lib/product-route";
import { DataStatus } from "@/components/data/DataStatus";
import { RichContent } from "@/components/data/RichContent";

export function ProductDetailQuery() {
  const key = useSearchParams().get("key") ?? "";
  return <ProductDetail key={key} productKey={key} />;
}
export function ProductDetail({
  productKey,
  initialProduct,
}: {
  productKey: string;
  initialProduct?: Product;
}) {
  const load = useCallback(() => loadProductDetail(productKey), [productKey]);
  const { state, retry } = usePublicData(load);
  const product =
    state.status === "ready"
      ? state.data
      : state.status === "loading"
        ? initialProduct
        : null;
  return (
    <main className="rg-product-detail">
      <nav aria-label="Breadcrumb">
        <Link href="/shop/">Shop</Link>
        <span aria-hidden="true"> / </span>
        <span>{product?.name ?? "Product details"}</span>
      </nav>
      {product ? (
        <Detail key={product.id} product={product} />
      ) : state.status !== "ready" ? (
        <DataStatus
          status={state.status}
          retry={retry}
          label="product"
          variant="page"
        />
      ) : (
        <div className="rg-product-empty">
          <h1>Product unavailable</h1>
          <p>This product may no longer be published.</p>
          <Link href="/shop/">Browse products</Link>
        </div>
      )}
    </main>
  );
}
function Detail({ product }: { product: Product }) {
  const [index, setIndex] = useState(0);
  const [variantId, setVariantId] = useState("");
  const variant = product.variants?.find((v) => v.id === variantId);
  const displayPrice = variant
    ? variant.price_verified && variant.price_cents != null
      ? new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: product.currency || "USD",
        }).format(variant.price_cents / 100)
      : "Request pricing"
    : product.price;
  const photo = product.gallery[index] ?? product.gallery[0];
  const { state, retry } = usePublicData(loadProducts);
  const related =
    state.status === "ready" ? relatedProducts(product, state.data) : [];
  return (
    <>
      <div className="rg-product-overview">
        <div className="rg-product-gallery">
          <div className="rg-product-photo">
            {photo ? (
              <Image
                src={photo.src}
                alt={photo.alt || product.name}
                width={720}
                height={720}
                sizes="(max-width: 800px) 90vw, 44vw"
                priority
              />
            ) : (
              <span>Image unavailable</span>
            )}
          </div>
          {product.gallery.length > 1 && (
            <div className="rg-product-thumbnails" aria-label="Product images">
              {product.gallery.map((p, i) => (
                <button
                  type="button"
                  key={p.src}
                  aria-label={`View image ${i + 1}`}
                  aria-pressed={i === index}
                  onClick={() => setIndex(i)}
                >
                  <Image
                    src={p.src}
                    alt={p.alt || product.name}
                    width={90}
                    height={90}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="rg-product-info">
          <h1>{product.name}</h1>
          {product.category && (
            <p className="rg-product-category">{product.category}</p>
          )}
          <strong className="rg-product-price">{displayPrice}</strong>
          {!!product.variants?.length && (
            <div className="rg-product-variant">
              <label htmlFor="product-variant">Choose a variation</label>
              <select
                id="product-variant"
                value={variantId}
                onChange={(e) => setVariantId(e.target.value)}
              >
                <option value="">Select an option</option>
                {product.variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
              {variant?.sku && <p>Variation SKU: {variant.sku}</p>}
              {variant?.description && <p>{variant.description}</p>}
              {variant && (
                <p>
                  {variant.availability === "available"
                    ? "Available — confirm with our team"
                    : variant.availability === "sold"
                      ? "Sold"
                      : variant.availability === "reserved"
                        ? "Reserved"
                        : "Contact us to confirm availability"}
                </p>
              )}
            </div>
          )}
          {product.brandName && <p>Brand: {product.brandName}</p>}
          {product.sku && <p>SKU: {product.sku}</p>}
          <p className="rg-product-availability">
            {product.sold
              ? "Sold"
              : product.statusKey === "available"
                ? "Available — confirm with our team"
                : product.statusKey === "reserved"
                  ? "Reserved — inquire for alternatives"
                  : "Contact us to confirm availability"}
          </p>
          <a
            className="rg-product-inquire"
            href={`/contact-us/?product=${encodeURIComponent(product.name + (variant ? " — " + variant.name : ""))}`}
          >
            {product.sold
              ? "Ask about similar products"
              : "Inquire about this product"}
          </a>
          <div className="rg-product-description">
            <h2>Product description</h2>
            {product.richHTML || product.paragraphs?.some((x) => x.trim()) ? (
              <RichContent
                html={product.richHTML}
                paragraphs={product.paragraphs}
              />
            ) : (
              <p>
                Detailed description is not yet available. Contact our team for
                further information.
              </p>
            )}
          </div>
        </div>
      </div>
      <section className="rg-product-specs">
        <h2>Additional information</h2>
        {product.specifications.length ? (
          <dl>
            {product.specifications.map((s, i) => (
              <div key={i}>
                <dt>{s.name}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>Additional specifications are not yet available.</p>
        )}
      </section>
      {state.status !== "ready" ? (
        <DataStatus
          status={state.status}
          retry={retry}
          label="related products"
        />
      ) : (
        related.length > 0 && (
          <section className="rg-product-related">
            <h2>Related products</h2>
            <div>
              {related.map((p) => (
                <a href={productHref(p.key)} key={p.id} className="rg-card">
                  <span className="rg-product-related-photo">
                    {p.image ? (
                      <Image
                        src={p.image}
                        alt={p.name}
                        width={300}
                        height={240}
                      />
                    ) : (
                      "Image unavailable"
                    )}
                  </span>
                  <b>{p.name}</b>
                  <strong>{p.price}</strong>
                  {p.sold && <span>Sold</span>}
                </a>
              ))}
            </div>
          </section>
        )
      )}
    </>
  );
}
