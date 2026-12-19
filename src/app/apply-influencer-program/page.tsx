import type { Metadata } from "next";
import { InfluencerPage } from "@/components/influencer/InfluencerPage";
import content from "@/content/pages/apply-influencer-program.json";
import "./influencer.css";

export const metadata: Metadata = {
  title: content.seo.title,
  description: "Apply to represent RestGro through our influencer program.",
  alternates: { canonical: content.seo.canonical },
  openGraph: { title: content.seo.title, images: [content.seo.image] },
};

export default function Page() {
  return <InfluencerPage />;
}
