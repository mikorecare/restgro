import { Icon } from "@/components/layout/icons";
import site from "@/content/site.json";
const phone=site.phone.href;
import styles from "./service.module.css";
export function BookingCalendar() { const url = process.env.NEXT_PUBLIC_BOOKING_URL; return <aside className={`rg-card ${styles.booking}`} id="book-consultation"><h3>Book A Consultation</h3><p><Icon name="time"/> 30 min</p>{url && /^https:\/\//.test(url) ? <iframe src={url} title="Book a consultation" loading="lazy"/> : <><p>Contact our team to arrange your preferred consultation time.</p><a className="rg-btn blue" href={phone}>Call to book</a><a className={styles.contact} href="/contact-us/">Request a consultation</a></>}</aside>; }
