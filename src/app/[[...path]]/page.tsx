import { getPages, getPage, getSiteSettings } from "@/lib/content";
import { Sections } from "@/components/site";
import { notFound } from "next/navigation";
type Props = { params: Promise<{ path?: string[] }> };
export async function generateStaticParams() {
  return (await getPages()).map((p) => ({
    path: p.slug.split("/").filter(Boolean),
  }));
}
async function current({ params }: Props) {
  const path = (await params).path;
  return (
    (await getPage(path?.length ? "/" + path.join("/") + "/" : "/")) ??
    notFound()
  );
}
export async function generateMetadata(props: Props) {
  const { seo } = await current(props);
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: seo.canonical },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: seo.canonical,
      images: seo.image ? [seo.image] : [],
    },
  };
}
export default async function Page(props: Props) {
  const p = await current(props);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": p.kind === "post" ? "Article" : "WebPage",
            name: p.seo.title,
            url: p.seo.canonical,
          }).replace(/</g, "\\u003c"),
        }}
      />
      <Sections
        sections={p.sections}
        site={await getSiteSettings()}
        contact={[
          "contact-us",
          "apply-influencer-program",
          "we-buy-equipment",
          "job_general-sales-manager-warehouse",
        ].includes(p.id)}
      />
    </>
  );
}
