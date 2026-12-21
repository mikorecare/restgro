"use client";
import { loadBrands, placedBrands } from "@/lib/supabase/catalog";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { DataStatus } from "@/components/data/DataStatus";
import { BrandCarousel } from "./BrandCarousel";
export function LiveBrandCarousel(){
 const {state,retry}=usePublicData(loadBrands);
 if(state.status!=="ready") return <DataStatus status={state.status} retry={retry} label="brands"/>;
 const logos=placedBrands(state.data,"home",true).flatMap(b=>b.image?[{src:b.image,alt:b.name}]:[]);
 return logos.length ? <BrandCarousel logos={logos}/> : <DataStatus status="empty" retry={retry} label="brands"/>;
}
