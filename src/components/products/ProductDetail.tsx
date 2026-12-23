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
  type Stock,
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
function stockText(stock?: Stock, fallback?: string | null) {
  if (stock === "in_stock") return "In stock — confirm with our team";
  if (stock === "out_of_stock" || fallback === "sold") return "Out of stock";
  if (stock === "reserved" || fallback === "reserved")
    return "Reserved — inquire for alternatives";
  return "Contact us to confirm availability";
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
  const gallery = variant?.gallery?.length
    ? [
        ...variant.gallery,
        ...product.gallery.filter(
          (p) => !variant.gallery!.some((v) => v.src === p.src),
        ),
      ]
    : product.gallery;
  const photo = gallery[index] ?? gallery[0];
  const currentStock = variant ? variant.stock : product.stock;
  const sold = variant ? variant.availability === "sold" : product.sold;
  const attrNames = new Set(
    (product.attributes ?? []).map((x) => x.name.toLowerCase().trim()),
  );
  const specs = product.specifications.filter(
    (x) => !attrNames.has(x.name.toLowerCase().trim()),
  );
  const information = [
    ...(product.attributes ?? []).map((a) => ({
      name: a.name,
      value: a.terms.map((t) => t.name).join(", "),
    })),
    ...specs,
  ];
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
          {gallery.length > 1 && (
            <div className="rg-product-thumbnails" aria-label="Product images">
              {gallery.map((p, i) => (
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
                onChange={(e) => {
                  setVariantId(e.target.value);
                  setIndex(0);
                }}
              >
                <option value="">Select an option</option>
                {product.variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.options?.length
                      ? v.options
                          .map(
                            (a) =>
                              a.name +
                              ": " +
                              a.terms.map((t) => t.name).join(", "),
                          )
                          .join(" / ")
                      : v.name}
                  </option>
                ))}
              </select>
              {variant?.sku && <p>Variation SKU: {variant.sku}</p>}
              {variant?.description && <p>{variant.description}</p>}
              {variant?.options?.length ? (
                <dl className="rg-variant-options">
                  {variant.options.map((a) => (
                    <div key={a.key}>
                      <dt>{a.name}</dt>
                      <dd>{a.terms.map((t) => t.name).join(", ")}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
          )}
          {product.kind === "variable" && !product.variants?.length && (
            <p>Contact us for available configurations.</p>
          )}
          {product.brandName && (
            <div className="rg-product-brand">
              {product.brandLogo && (
                <Image
                  src={product.brandLogo}
                  alt=""
                  width={120}
                  height={48}
                  className="rg-product-brand-logo"
                />
              )}
              <span>Brand: {product.brandName}</span>
            </div>
          )}
          {product.sku && <p>SKU: {product.sku}</p>}
          <p className="rg-product-availability" aria-live="polite">
            {product.kind === "grouped"
              ? "See individual products for availability"
              : sold
                ? "Sold"
                : stockText(
                    currentStock,
                    variant ? variant.availability : product.statusKey,
                  )}
          </p>
          {product.shortHTML && (
            <div className="rg-product-short">
              <RichContent html={product.shortHTML} />
            </div>
          )}
          <a
            className="rg-product-inquire"
            href={`/contact-us/?product=${encodeURIComponent(product.name + (variant ? " — " + variant.name : ""))}`}
          >
            {sold || currentStock === "out_of_stock"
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
        {information.length ? (
          <dl>
            {information.map((s, i) => (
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
      {product.kind === "grouped" && !!product.members?.length && (
        <section className="rg-product-related rg-product-grouped">
          <h2>Included product options</h2>
          <div>
            {product.members.map((p) => (
              <a key={p.id} href={productHref(p.key)} className="rg-card">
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
                <span>{stockText(p.stock)}</span>
              </a>
            ))}
          </div>
        </section>
      )}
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
