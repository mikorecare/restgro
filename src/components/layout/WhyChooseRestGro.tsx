import Image from "next/image";
import { asset } from "./shared";
import styles from "./WhyChooseRestGro.module.css";

const reasons = [
  ["Resourceful","Smart mix of used, reconditioned, and new equipment to save time & cost."],
  ["Excellent","Outstanding in every detail, superior quality that consistently exceeds expectations."],
  ["Service-Oriented","Client-focused solutions backed by culinary know-how."],
  ["Trustworthy","Transparent, honest guidance from concept to opening day."],
  ["Growth-Minded","Scalable designs that support future expansion and franchising."],
  ["Responsible","Sustainable, economical, and easy-to-clean layouts that retain staff."],
  ["Original","Unique, tailored spaces that set clients apart."],
];
export function WhyChooseRestGro() {
  return <section className="rg-why rg-wide">
    <Image width={490} height={680} alt="Coolio giving a thumbs up" src={asset("https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/services/9f9f50ebf0732e99ad30e1f28d13e0e7c57a104e1ce67b277159aec699ed1285.webp","/restgro/coolio.webp")}/>
    <div><h2>Why Choose Rest<span>Gro?</span></h2>
      <p>RestGro empowers <strong>restaurants, grocery stores, and convenience stores</strong> across the U.S. to succeed by combining <strong>35 years of construction expertise and 25 years of culinary experience.</strong> When operators search for <strong>top selling restaurant equipment in Moultrie, GA</strong>, they choose us because of our rigorous testing standards, deep technical knowledge, and dedicated industry expertise. Every reconditioned unit on our floor is meticulously detailed to align with <a href="https://www.nsf.org/">NSF International Commercial Sanitation Standards</a> so you can pass your local health inspections with flying colors.</p>
      <div className={`rg-values ${styles.values}`}>{reasons.map(([name,copy])=><div key={name}><b aria-hidden="true">{name[0]}</b><div><h3>{name}</h3><p>{copy}</p></div></div>)}</div>
    </div>
  </section>;
}
