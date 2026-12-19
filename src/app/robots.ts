import { origin, production } from "@/config/site";
export const dynamic = "force-static";
export default function robots() {
  return {
    rules: { userAgent: "*", disallow: production ? [] : ["/"] },
    sitemap: origin + "/sitemap.xml",
  };
}
