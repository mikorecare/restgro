import { pageMetadata } from "@/lib/page-route";
import { MarketingSections } from "@/components/layout/Marketing";
import { SupportFAQs } from "@/components/support/SupportFAQs";
import styles from "@/components/support/support.module.css";

export const generateMetadata = () => pageMetadata("/frequently-asked-questions/");

export default function Page() {
  return (
    <main>
      <section className={styles.hero}>
        <h1>Support <span>Center</span></h1>
        <p>Find answers to your questions about our industrial kitchen solutions and account management.</p>
      </section>
      <SupportFAQs />
      <MarketingSections />
    </main>
  );
}
