import Image from "next/image";
import Link from "next/link";
import { vendors } from "./data";
import { VendorReveal } from "./VendorReveal";
export function VendorGrid() {
  return <VendorReveal><ul className="rg-vendor-grid">
    {vendors.map((vendor, index) => {
      const logo = <Image src={vendor.src} alt={vendor.alt} fill sizes="(max-width: 600px) 40vw, (max-width: 900px) 28vw, 220px" />;
      return <li key={vendor.src} style={{ "--vendor-delay": `${index % 4 * 65}ms` } as React.CSSProperties}>
        {vendor.href ? <Link prefetch={false} className="rg-vendor-logo" href={vendor.href}>{logo}</Link> : <div className="rg-vendor-logo">{logo}</div>}
      </li>;
    })}
  </ul></VendorReveal>;
}
