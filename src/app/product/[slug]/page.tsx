import { ProductDetail } from "@/components/products/ProductDetail";
import { productRouteKeys } from "@/lib/product-route";
import { seoProducts, productSEO, productSchema } from "@/lib/product-seo";
import type { Metadata } from "next";
import "../product.css";
export const dynamicParams = false;
export function generateStaticParams() {
  const snapshot = seoProducts();
  return (snapshot.length ? snapshot.map((p) => p.key) : productRouteKeys).map(
    (slug) => ({ slug }),
  );
}
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = seoProducts().find((x) => x.key === slug);
  return product
    ? productSEO(product)
    : {
        title: "Product details | RestGro",
        robots: { index: false, follow: false },
      };
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const product = seoProducts().find((x) => x.key === slug);
  return (
    <>
      {product && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(productSchema(product)).replace(
              /</g,
              "\\u003c",
            ),
          }}
        />
      )}
      <ProductDetail productKey={slug} initialProduct={product} />
    </>
  );
}
