import { ServicePage } from "@/components/services/ServicePage";
import { pageMetadata, serviceSlugs } from "@/lib/page-route";
import { notFound } from "next/navigation";
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return serviceSlugs.map(slug => ({ slug })); }
async function pathFor({ params }: Props) {
  const { slug } = await params;
  if (!serviceSlugs.some(value => value === slug)) notFound();
  return `/services/${slug}/`;
}
export async function generateMetadata(props: Props) { return pageMetadata(await pathFor(props)); }
export default async function Page(props: Props) {
  const path=await pathFor(props);
  return <ServicePage slug={path.split("/")[2]} />;
}
