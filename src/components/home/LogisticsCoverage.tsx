import LogisticsMap from "./logistics/LogisticsMap";
import styles from "./LogisticsCoverage.module.css";

export function LogisticsCoverage() {
  return (
    <section className={styles.section} aria-labelledby="rg-logistics-title">
      <h2 id="rg-logistics-title">National Logistics <span>&amp; Service Coverage</span></h2>
      <p className={styles.intro}>
        From our regional hubs to your kitchen doors. We navigate the complexities of heavy equipment transport with dedicated freight routes across <strong>Florida, Georgia, North Carolina, South Carolina, Alabama, Mississippi, and Virginia.</strong> We ensure your order of <strong>top selling restaurant equipment in Moultrie, GA</strong> arrives calibrated, secure, and ready for immediate service.
      </p>
      <LogisticsMap />
    </section>
  );
}
