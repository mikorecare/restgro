// Server-only build-time snapshot reader. Never import into a client component.
import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import {
  toProduct,
  type Product,
  type ProductRow,
} from "@/lib/supabase/catalog";
import { origin, production } from "@/config/site";
let memo: Product[] | undefined;
export function seoProducts() {
  if (memo) return memo;
  const file = path.resolve(".restgro-seo/products.json");
  if (!fs.existsSync(file)) {
    if (production)
      throw Error("Run npm run catalog:seo before building product routes.");
    return [];
  }
  const rows = JSON.parse(fs.readFileSync(file, "utf8")) as (ProductRow & {
    publication_status: string;
  })[];
  memo = rows
    .filter((r) => r.publication_status === "published")
    .map(toProduct);
  return memo;
}
export const productCanonical = (key: string) =>
  origin + "/product/" + encodeURIComponent(key) + "/";
export function productSEO(p: Product): Metadata {
  const title = p.seoTitle?.trim() || p.name + " | RestGro";
  const description = (
    p.seoDescription?.trim() ||
    p.paragraphs?.find((t) => t.trim().length > 25) ||
    p.name + " — commercial restaurant equipment at RestGro."
  ).slice(0, 160);
  const url = productCanonical(p.key);
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: {
      index: production && p.visibility !== "hidden",
      follow: production,
    },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      images: p.image ? [{ url: p.image, alt: p.name }] : [],
    },
    twitter: {
      card: p.image ? "summary_large_image" : "summary",
      title,
      description,
      images: p.image ? [p.image] : [],
    },
  };
}
export function productSchema(p: Product) {
  const result: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    url: productCanonical(p.key),
    description: productSEO(p).description,
  };
  if (p.gallery.length) result.image = p.gallery.map((i) => i.src);
  if (p.sku) result.sku = p.sku;
  if (p.brandName) result.brand = { "@type": "Brand", name: p.brandName };
  // Avoid fictitious offers, availability and ratings.
  if (
    p.priceVerified &&
    p.priceMinCents != null &&
    p.priceMaxCents != null &&
    p.currency
  ) {
    result.offers =
      p.priceMinCents === p.priceMaxCents
        ? {
            "@type": "Offer",
            price: p.priceMinCents / 100,
            priceCurrency: p.currency,
            url: productCanonical(p.key),
            ...(p.sold
              ? { availability: "https://schema.org/OutOfStock" }
              : {}),
          }
        : {
            "@type": "AggregateOffer",
            lowPrice: p.priceMinCents / 100,
            highPrice: p.priceMaxCents / 100,
            priceCurrency: p.currency,
            url: productCanonical(p.key),
          };
  }
  return result;
}
