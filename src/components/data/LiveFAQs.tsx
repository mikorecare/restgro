"use client";
import { AnswerList } from "./AnswerList";
import { loadFAQs } from "@/lib/supabase/editorial";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { DataStatus } from "./DataStatus";
import { Reveal } from "@/components/services/Reveal";
import styles from "@/components/services/service.module.css";

export function LiveFAQs({pageKey,service=false,openFirst=false}:{pageKey:string;service?:boolean;openFirst?:boolean}){
 const {state,retry}=usePublicData(loadFAQs);
 if(state.status!=="ready")return <DataStatus status={state.status} retry={retry} label="FAQs"/>;
 const rows=state.data.filter(f=>f.page_key===pageKey||(pageKey==="frequently-asked-questions"&&f.page_key.startsWith(pageKey+"/")));
 if(!rows.length)return <DataStatus status="empty" retry={retry} label="FAQs"/>;
 return rows.map((f,i)=>{
  const details=<details key={f.id} open={openFirst&&i===0}><summary>{f.question}{service&&<span aria-hidden="true"/>}</summary><p>{f.answer}{f.extra_paragraphs.map((p,j)=><span className={styles.extra} style={{display:"block"}} key={j}>{p}</span>)}</p><AnswerList list={f.answer_list}/></details>;
  return service?<Reveal key={f.id} direction="up" delay={Math.min(i*65,300)}>{details}</Reveal>:details;
 });
}
