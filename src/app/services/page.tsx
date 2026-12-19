import { Sections } from "@/components/site";
import { getSiteSettings } from "@/lib/content";
import { requirePage, pageMetadata } from "@/lib/page-route";
export const generateMetadata = () => pageMetadata("/services/");
export default async function Page() {
  const [page, site] = await Promise.all([requirePage("/services/"), getSiteSettings()]);
  return <Sections sections={page.sections} site={site} contact={false} />;
}
