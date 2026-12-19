import { dedicatedPaths, getPages } from "@/lib/content";
import { origin } from "@/config/site";
export const dynamic = "force-static";
export default async function sitemap() {
  return [
    ...dedicatedPaths.map(path => ({ url: origin + path })),
    ...(await getPages()).map(p => ({ url: p.seo.canonical })),
  ];
}
