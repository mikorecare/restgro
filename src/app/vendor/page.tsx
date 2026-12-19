import type { Metadata } from "next";
import content from "@/content/pages/vendor.json";
import { VendorPage } from "@/components/vendor/VendorPage";
import "./vendor.css";

export const metadata: Metadata = {
  title: content.seo.title,
  description: content.seo.description,
  alternates: { canonical: content.seo.canonical },
  openGraph: { title: content.seo.title, description: content.seo.description, url: content.seo.canonical, images: [content.seo.image] },
};
export default function Page() { return <VendorPage />; }
