"use client";
import Image from "next/image";
import Link from "next/link";
import { loadBrands, placedBrands } from "@/lib/supabase/catalog";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { DataStatus } from "@/components/data/DataStatus";
import { VendorReveal } from "./VendorReveal";
const vendorRoutes: Record<string,string> = {
  pitco:"/vendor/pitco-commercial-equipment/", vulcan:"/vendor/vulcan-equipment/",
  perlick:"/vendor/perlick-commercial/", true:"/vendor/true-refrigeration/",
  vollrath:"/vendor/vollrath/", vitamix:"/vendor/vitamix/"
};
export function VendorGrid() {
  const {state,retry}=usePublicData(loadBrands);
  if(state.status!=="ready") return <DataStatus status={state.status} retry={retry} label="brands"/>;
  const vendors=placedBrands(state.data,"vendor",true).flatMap(b=>b.image?[{src:b.image,alt:b.name,href:vendorRoutes[b.key]}]:[]);
  if(!vendors.length)return <DataStatus status="empty" retry={retry} label="brands"/>;
  return <VendorReveal><ul className="rg-vendor-grid">
    {vendors.map((vendor, index) => {
      const logo = <Image src={vendor.src} alt={vendor.alt} fill sizes="(max-width: 600px) 40vw, (max-width: 900px) 28vw, 220px" />;
      return <li key={vendor.src} style={{ "--vendor-delay": `${index % 4 * 65}ms` } as React.CSSProperties}>
        {vendor.href ? <Link prefetch={false} className="rg-vendor-logo" href={vendor.href}>{logo}</Link> : <div className="rg-vendor-logo">{logo}</div>}
      </li>;
    })}
    <li><div className="rg-vendor-logo"><Image src="/assets/3f1e51f4254d84-Reverse-Businessman-Coolio-with-Shadow-240x300.webp" alt="RestGro Coolio mascot" fill sizes="220px"/></div></li>
  </ul></VendorReveal>;
}
