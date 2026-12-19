import { Home } from "@/components/home/Home";

const title = "Top Selling Restaurant Equipment in Moultrie GA | RestGro";
const description = "Shop top selling restaurant equipment in Moultrie, GA. RestGro offers premium new & reconditioned commercial kitchen gear. Save big on your setup!";
const url = "https://restgro.com/";
export const metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images: ["/restgro/vertical.webp"] },
};

export default function Page() {
  return <Home />;
}
