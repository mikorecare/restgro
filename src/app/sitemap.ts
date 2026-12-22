import { dedicatedPaths, getPages } from "@/lib/content";
import { seoProducts, productCanonical } from "@/lib/product-seo";
import { origin } from "@/config/site";
export const dynamic = "force-static";
export default async function sitemap() {
  return [
    ...seoProducts()
      .filter((p) => p.visibility !== "hidden")
      .map((p) => ({ url: productCanonical(p.key) })),
    ...dedicatedPaths.map((path) => ({ url: origin + path })),
    ...(await getPages())
      .filter((p) => !p.seo.canonical.includes("/product/"))
      .map((p) => ({ url: p.seo.canonical })),
  ];
}
