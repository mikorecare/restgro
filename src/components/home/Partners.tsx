import { asset } from "@/components/layout/shared";
import Image from "next/image";
import { BrandCarousel } from "./BrandCarousel";
import brands from "./brands.json";

const chains = ["Baskin-Robbins","Smoothie King","Burger King","Dunkin’","El Pollo Loco","Crumbl Cookies","Qdoba"];

function LogoRail({chain=false}:{chain?:boolean}) {
  const logos = chain ? chains.map((alt,i)=>({alt,src:`/restgro/chain${i}.webp`})) :
    brands.map(b=>({alt:b.alt,src:asset(b.src,b.fallback)})).filter(b=>b.src);
  if (!chain) return <BrandCarousel logos={logos}/>;
  return <div className="rg-rail rg-wrap" data-rail="">
    <button type="button" aria-label="Previous logos">‹</button>
    <div className="rg-track">{logos.map(l=><div key={l.src}><Image src={l.src} alt={l.alt} width={200} height={155}/></div>)}</div>
    <button type="button" aria-label="Next logos">›</button>
  </div>;
}

export function Partners() {
  return <>
    <section className="rg-brands rg-divider">
      <h2>Premium Brands &amp; <span>Top Selling Restaurant Equipment</span></h2>
      <p className="rg-intro">As trusted restaurant, grocery, and convenience outfitters, we bridge the gap between elite manufacturers and local business operators. We stock <strong>top selling restaurant equipment in Moultrie, GA</strong> to give your commercial kitchen unrivaled performance, durability, and everyday value. Many of our premium refrigeration and hot-food lines meet strict <a href="https://www.energystar.gov/products/commercial_food_service_equipment">ENERGY STAR Commercial Specifications</a> to help lower your restaurant’s monthly utility overhead.</p>
      <LogoRail/>
      <a className="rg-btn orange" href="/vendor/">Explore Our Trusted Brands</a>
    </section>
    <section className="rg-chains">
      <h2>Commercial Kitchen <span>Liquidations &amp; Setups</span></h2>
      <p className="rg-intro">From massive chain liquidations to independent restaurant setups, we buy and sell the premium gear that powers commercial hot and cold lines. When local operators need to source <strong>top selling restaurant equipment in Moultrie, GA</strong>, they turn to our liquidation network for unbeatable prices on major brands.</p>
      <LogoRail chain/>
    </section>
  </>;
}
