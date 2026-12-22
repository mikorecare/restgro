import { getPage } from "@/lib/content";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

export async function requirePage(path: string) {
  return (await getPage(path)) ?? notFound();
}
export async function pageMetadata(path: string): Promise<Metadata> {
  const { seo } = await requirePage(path);
  return {
    title: seo.title, description: seo.description,
    alternates: { canonical: seo.canonical },
    openGraph: {
      title: seo.title, description: seo.description,
      url: seo.canonical, images: seo.image ? [seo.image] : []
    }
  };
}
export const serviceSlugs = ["phone-consultation", "service-plans-autocad-drawings", "equipment-estimate-quotation", "on-site-survey-services", "delivery-service"] as const;
export const dedicatedRoutePaths = new Set<string>(["/", "/about-us/", "/frequently-asked-questions/", "/services/", "/shop/", "/used-reconditioned-equipment/", ...serviceSlugs.map(slug => `/services/${slug}/`)]);
