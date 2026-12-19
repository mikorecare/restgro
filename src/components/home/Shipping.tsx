import Image from "next/image";

const shipping = [
  ["Palletized Shipping","Secure and efficient transport for large equipment."],
  ["Full Truckload","Dedicated transport for large-scale kitchen fit-outs."],
  ["Curbside Delivery","Standard drop-off services for quick access."],
  ["White-Glove Delivery","Premium service including unboxing, inspection, and placement."],
  ["Self Pick-up","Free local pick-up available at our distribution centers. Skip the shipping fees and collect your equipment at your convenience."],
];

export function Shipping() {
  return <section className="rg-shipping">
    <h2>Shipping and <span>Delivery Options</span></h2>
    <p className="rg-intro">Fast, secure shipping on all orders. Choose from various delivery speeds and professional handling options designed specifically for moving <strong>top selling restaurant equipment in Moultrie, GA</strong> directly to your storefront without delay.</p>
    <div className="rg-wrap">{shipping.map(([name,copy],i)=><div key={name}>
      <Image width={61} height={59} alt="" src={`/restgro/shipping${i}.webp`}/><h3>{name}</h3><p>{copy}</p>
    </div>)}</div>
  </section>;
}
