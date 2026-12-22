"use client";
import type { Section } from "@/lib/content";
import { z } from "zod";
import { isCatalogMediaUrl } from "@/lib/catalog-media";
import { loadServices, type Service } from "@/lib/supabase/editorial";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { DataStatus } from "@/components/data/DataStatus";
import { LiveFAQs } from "@/components/data/LiveFAQs";
import { Reveal } from "./Reveal";
import { MarketingSections } from "@/components/layout/Marketing";
import { heading, cards } from "./service.utils";
import { LogisticsCoverage } from "@/components/home/LogisticsCoverage";
import { ServiceHero } from "./ServiceHero";
import { ServiceIntroduction } from "./ServiceIntroduction";
import { ServiceBenefits } from "./ServiceBenefits";
import { ServiceConsultation } from "./ServiceConsultation";
import { Accent } from "./ServiceContent";
import styles from "./service.module.css";
export { isServicePage } from "./service.utils";

const item = z.discriminatedUnion("type",[
 z.object({type:z.literal("image"),image:z.object({src:z.string().refine(s=>isCatalogMediaUrl(s)||/^\/(assets|restgro)\/[\w.-]+$/.test(s)),alt:z.string()})}),
 z.object({type:z.enum(["p","h1","h2","h3","h4","h5","h6"]),text:z.string()}),
 z.object({type:z.literal("link"),text:z.string(),href:z.string().refine(s=>/^\/(?!\/)[\w/-]*$/.test(s)||/^https:\/\/[^\s]+$/.test(s))}),
]);
const detailsSchema=z.array(z.object({source_id:z.string(),items:z.array(item)}));
function ServiceBody({service}:{service:Service}){
 const pageId="services_"+service.key;
 const hero:Section={id:pageId+"-hero",type:"hero",sortOrder:0,isVisible:true,items:[{type:"h2",text:service.name},...(service.description?[{type:"p" as const,text:service.description}]:[])]};
 const parsed=detailsSchema.safeParse(service.details);
 const sections:Section[]=parsed.success?parsed.data.map((s,i)=>({id:s.source_id,type:"content",sortOrder:i,isVisible:true,items:s.items})):[];
 const [intro,...body]=sections;
 const feature=body.find(s=>cards(s).length>=3);
 const consultation=body.find(s=>s.id.endsWith("-708a0c9"));
 const remaining=body.filter(s=>s!==feature&&s!==consultation&&!/newsletter|dream kitchen/i.test(heading(s)));
 return <><ServiceHero hero={hero} pageId={pageId} image={service.image_src}/>
 {!parsed.success&&<p role="status" className={styles.wrap}>Service details are temporarily unavailable.</p>}
 {intro&&<ServiceIntroduction intro={intro}/>}
 {feature&&<ServiceBenefits feature={feature} surveySteps={service.key==="on-site-survey-services"} phonePage={service.key==="phone-consultation"}/>}
 {remaining.map(s=>service.key==="on-site-survey-services" && s.id==="services_on-site-survey-services-f907de3" ? <LogisticsCoverage key={s.id}/> : <ServiceIntroduction key={s.id} intro={s}/>)}
 <ServiceConsultation consultation={consultation} pageId={pageId}/>
 <section className={`${styles.faq} ${styles.wrap}`}><Reveal direction="fade"><h2><Accent text="Frequently Asked Questions"/></h2></Reveal><LiveFAQs pageKey={"services/"+service.key} service openFirst/></section>
 </>;
}
export function ServicePage({slug}:{slug:string}){
 const {state,retry}=usePublicData(loadServices);
 const key=slug|| (typeof window==="undefined"?"":new URLSearchParams(window.location.search).get("service"))
 const service=state.status==="ready"?state.data.find(s=>s.key===key):undefined;
 return <main className={styles.page}>
 {state.status!=="ready"?<DataStatus variant="page" status={state.status} retry={retry} label="service"/>:service?<ServiceBody service={service}/>:<DataStatus status="empty" retry={retry} label="service"/>}
 <MarketingSections wrapNewsletter={content=><Reveal direction="up">{content}</Reveal>} wrapCTA={content=><Reveal direction="fade">{content}</Reveal>}/>
 </main>;
}
