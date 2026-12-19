import { getPages } from "@/lib/content";
export const dynamic = "force-static";
export default async function sitemap() {
  return (await getPages()).map((p) => ({ url: p.seo.canonical }));
}
