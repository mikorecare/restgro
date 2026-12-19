import { servicePath } from "@/components/showroom/plan";
import { asset, Icon } from "@/components/layout/shared";
import Image from "next/image";

const services = [
  {slug:"phone-consultation",icon:"21ddc818d99e6a-Phone-Consultation",title:"Phone Consultation",copy:"Expert guidance in selecting the right equipment for your restaurant, grocery store, or convenience store needs.",action:"Schedule Call"},
  {slug:"service-plans-autocad-drawings",icon:"aaeb7a175f2213-Service-Plans-AutoCAD-Drawings",title:<>• Food Services Plans<br/>• Interior Construction Documents<br/>• 3D Conceptual Renderings</>,copy:<>RestGro creates <strong>professional Food Service Plans and AutoCAD drawings</strong> that make building or remodeling your foodservice facility simple and stress-free.</>,action:"Get Plan"},
  {slug:"equipment-estimate-quotation",icon:"a7b5161220928c-Equipment-Estimate-Quotation",title:<>Equipment Estimate &amp;<br/> Quotation</>,copy:"Detailed quotations with competitive pricing and transparent cost forecasting to help you make informed purchasing decisions for your project.",action:"Get Quote"},
  {slug:"on-site-survey-services",icon:"a42bd4bf5fa065-On-Site-Survey-Services",title:"On-Site Survey Services",copy:"Professional field measurements and site analysis to ensure your equipment fits perfectly within your facility’s real-world dimensions.",action:"Book Survey"},
  {slug:"delivery-service",icon:"a0b181f90cbe0c-Delivery-Service",title:"Delivery Service",copy:"At RestGro, we deliver new, used, and reconditioned equipment straight to your facility—fast, safe, and on time.",action:"Learn More"},
];

export function Services() {
  return <section id="services" tabIndex={-1} className="rg-services rg-divider">
    <h2>Our <span>Services</span></h2>
    <p className="rg-intro">From initial consultation to final delivery, RestGro provides end-to-end solutions for all your commercial layout and inventory needs. We specialize in sourcing, reconditioning, and deploying <strong>top selling restaurant equipment in Moultrie, GA</strong>, ensuring your food service business operates at peak efficiency.</p>
    <div className="rg-cards rg-wrap">
      {services.map((s,i)=><article key={s.slug}>
        <Image width={116} height={116} alt="" src={asset(`/assets/${s.icon}.webp`,`/restgro/service${i}.webp`)}/>
        <h3>{s.title}</h3><p>{s.copy}</p>
        <a className="rg-btn blue" href={`/services/${s.slug}/`}>{s.action}</a>
      </article>)}
      <div className="rg-engineer"><Image width={400} height={500} alt="Coolio with a wrench and toolbox" src={asset("/assets/5c8b64635c600c-Reverse-Engineer-Coolio-with-Shadown-819x1024.webp","/restgro/maintenance.webp")}/></div>
    </div>
    <a className="rg-btn blue rg-more" href={servicePath}>View all services <Icon name="arrow"/></a>
  </section>;
}
