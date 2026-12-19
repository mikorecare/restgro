import Image from "next/image";
import Link from "next/link";
import { InfluencerForm } from "./InfluencerForm";

export function InfluencerPage() {
  return (
    <main className="rg-influencer">
      <div className="rg-influencer-visual" aria-hidden="true" />
      <section className="rg-influencer-content" aria-labelledby="influencer-title">
        <Link href="/" className="rg-influencer-logo">
          <Image src="/assets/451c6b7a61c67a-restgro-logo-revised-1024x851.webp" alt="RestGro home" width={1024} height={851} sizes="220px" />
        </Link>
        <h1 id="influencer-title">Apply to our <span>Influencer Program</span></h1>
        <p>Do you have what it takes to represent RestGro? Let’s do this!</p>
        <InfluencerForm />
      </section>
    </main>
  );
}
