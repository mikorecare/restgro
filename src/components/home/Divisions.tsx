import Image from "next/image";

const divisions = [["Design","design-and-planning"],["Build","build"],["Equip","equip"],["Service","service-2"],["Restore","restore"]];

export function Divisions() {
  return <nav aria-label="What we do" className="rg-divisions">{divisions.map(([label,slug],i)=>
    <a key={slug} href={`/${slug}/`}><Image alt="" width={66} height={66} src={`/restgro/line${i}.webp`}/>{label}</a>)}</nav>;
}
