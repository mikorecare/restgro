import { LogisticsCoverage } from "./LogisticsCoverage";
import { MarketingSections } from "@/components/layout/Marketing";
import { WhyChooseRestGro } from "@/components/layout/WhyChooseRestGro";
import { Hero } from "./Hero";
import { Divisions } from "./Divisions";
import { Services } from "./HomeServices";
import { Partners } from "./Partners";
import { FeaturedInventory } from "./FeaturedInventory";
import { Shipping } from "./Shipping";
import { Testimonials } from "./Testimonials";
import { FAQ } from "./FAQ";

export function Home() {
  return (
    <main>
      <Hero/>
      <Divisions/>
      <Services/>
      <Partners/>
      <FeaturedInventory/>
      <Shipping/>
      <LogisticsCoverage/>
      <Testimonials/>
      <WhyChooseRestGro />
      <FAQ/>
      <MarketingSections />
    </main>
  );
}
