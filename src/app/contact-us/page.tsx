import { Newsletter } from '@/components/layout/Marketing';
import { Icon } from '@/components/layout/shared';
import { pageMetadata } from '@/lib/page-route';
import './contact.css';
export const generateMetadata = () => pageMetadata('/contact-us/');
const address = '151 Hiers Ave, Moultrie, GA 31788';
export default function Page() {
 const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
 const query = encodeURIComponent(address);
 const map = key ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(key)}&q=${query}&zoom=15` : `https://maps.google.com/maps?q=${query}&z=15&output=embed`;
 return <main className="rg-contact">
 <section className="rg-contact-hero"><h1>Contact Rest<span>Gro</span></h1><p>Let’s Start Your Culinary Project Together.</p></section>
 <section className="rg-contact-body"><div className="rg-contact-grid">
 <section className="rg-contact-card"><h2>Contact Details</h2>
 <div className="rg-contact-detail"><Icon name="phone"/><div><strong>Phone</strong><a href="tel:+12292228997">(229) 222-8997</a></div></div>
 <div className="rg-contact-detail"><Icon name="mail"/><div><strong>Email</strong><a href="mailto:sales@restgro.com">sales@restgro.com</a></div></div>
 <div className="rg-contact-detail"><Icon name="pin"/><div><strong>Address</strong><a href="https://www.google.com/maps/search/?api=1&query=151%20Hiers%20Ave%2C%20Moultrie%2C%20GA%2031788" target="_blank" rel="noreferrer">{address}</a></div></div></section>
 <section className="rg-contact-card"><h2>Business Hours</h2><div className="rg-contact-detail"><Icon name="page"/>Monday to Friday</div><div className="rg-contact-detail"><Icon name="time"/>8AM to 5PM EST</div></section>
 </div></section>
 <section className="rg-contact-map" aria-label="RestGro location"><iframe title="RestGro location in Moultrie, Georgia" src={map} loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/><a href="https://www.google.com/maps/search/?api=1&query=151%20Hiers%20Ave%2C%20Moultrie%2C%20GA%2031788" target="_blank" rel="noreferrer">Open in Google Maps</a></section>
 <Newsletter />
 </main>;
}
