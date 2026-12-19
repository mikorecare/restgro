import Image from "next/image";
import styles from "./LogisticsCoverage.module.css";

export function LogisticsCoverage() {
  return (
    <section className={styles.section} aria-labelledby="rg-logistics-title">
      <h2 id="rg-logistics-title">National Logistics <span>&amp; Service Coverage</span></h2>
      <p className={styles.intro}>
        From our regional hubs to your kitchen doors. We navigate the complexities of heavy equipment transport with dedicated freight routes across <strong>Florida, Georgia, North Carolina, South Carolina, Alabama, Mississippi, and Virginia.</strong> We ensure your order of <strong>top selling restaurant equipment in Moultrie, GA</strong> arrives calibrated, secure, and ready for immediate service.
      </p>
      <Image className={styles.map} src="/assets/41e596efb36eb1-MAP-NEW-1024x576.webp" width={1024} height={576} sizes="(max-width: 768px) 92vw, (max-width: 1400px) 80vw, 1216px" alt="RestGro regional freight coverage map from Moultrie, Georgia, serving seven southeastern states" />
    </section>
  );
}
