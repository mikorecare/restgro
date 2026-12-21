import { Newsletter } from '@/components/layout/Marketing';
import { CareersList } from '@/components/careers/CareersList';
import { pageMetadata } from '@/lib/page-route';
import job from '@/content/data/jobs/job_general-sales-manager-warehouse.json';
import careers from '@/content/pages/careers.json';
import './careers.css';

export const generateMetadata = () => pageMetadata('/careers/');
export default function Page() {
  const listing = careers.sections[1].items;
  const thumbnail = listing.find(item => item.type === 'image')?.image?.src;
  return <main className="rg-careers">
    <section className="rg-careers-hero">
      <div className="rg-careers-sign" aria-hidden="true">WE ARE<br/>HIRING</div>
      <div className="rg-careers-hero-copy"><h1>Join the Rest<span>Gro</span> Team</h1><p>Build the Future of Food Service with Us.</p></div>
    </section>
    <CareersList jobs={[{title: 'General Sales Manager (Warehouse)', category: 'General Manager', type: 'Full Time', href: job.slug, image: thumbnail ?? job.seo.image}]} />
    <Newsletter />
  </main>;
}
