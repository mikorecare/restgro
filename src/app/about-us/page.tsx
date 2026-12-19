import type { Metadata } from "next";
import { About } from "@/components/about/About";
import content from "@/content/pages/about-us.json";

export const metadata: Metadata = {
  title: content.seo.title,
  description: content.seo.description,

  alternates: {
    canonical: content.seo.canonical,
  },

  openGraph: {
    title: content.seo.title,
    description: content.seo.description,
    url: content.seo.canonical,
    images: content.seo.image ? [content.seo.image] : [],
  },
};

export default function Page() {
  return <About />;
}
