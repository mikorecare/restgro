import { MarketingSections } from '@/components/layout/Marketing';
import { EquipmentForm } from './EquipmentForm';
import { Reveal } from './Reveal';
import { BuyIcon } from './BuyIcon';
const steps = [ ['Submit Details','Fill out our simple form with equipment details and upload a few photos of your items.'], ['Expert Appraisal','Our team of specialists reviews your submission and provides a fair market valuation.'], ['Fast Payment','Once agreed, we arrange a hassle-free pickup and issue your payment promptly.'] ];
export const categories = ['Cooking Equipment','Refrigeration','Preparation Tables','Stainless Steel Sinks'];
export function BuyEquipmentPage() { return <main className="rg-buy">
<section className="rg-buy-hero"><h1>Turn Your Surplus Equipment into <span>Capital</span></h1><p>We buy pre-owned restaurant and food service equipment at competitive prices.</p></section>
<section className="rg-buy-section"><Reveal><h2>How It <span>Works</span></h2><p className="rg-buy-intro">Our streamlined process ensures you get the best value for your equipment with minimal effort.</p><div className="rg-buy-steps">{steps.map(([title,description],i)=><article key={title}><BuyIcon index={i}/><h3>{i+1}. {title}</h3><p>{description}</p></article>)}</div></Reveal></section>
<section className="rg-buy-section rg-buy-categories"><Reveal><h2>What We <span>Buy</span></h2><p className="rg-buy-intro">We are looking for high-quality, pre-owned equipment across all categories.</p><div className="rg-buy-category-grid">{categories.map((title,i)=><article key={title}><BuyIcon index={i+3}/><h3>{title}</h3></article>)}</div></Reveal></section>
<section className="rg-buy-form-section" aria-label="Sell your equipment"><EquipmentForm/></section>
<MarketingSections/>
</main>; }
