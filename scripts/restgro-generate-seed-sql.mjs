/** Run from the RestGro root after Phase 2 review export; no database/network access. */
import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
const dir="supabase/seed-data";
const data=n=>JSON.parse(fs.readFileSync(dir+"/"+n+".json","utf8"));
const rows={}; const add=(table,row)=>{ (rows[table]??=[]).push(row); };
function id(table,key){
 // Deterministic UUID v5 using a fixed RestGro seed namespace.
 const ns=Buffer.from("a39032e6a7a9478faea26e83a8f4d54f","hex");
 const b=crypto.createHash("sha1").update(ns).update(table+":"+key).digest().subarray(0,16);
 b[6]=(b[6]&15)|80;b[8]=(b[8]&63)|128;
 const h=b.toString("hex");return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);
}
const row=(table,key,fields)=>add(table,{id:id(table,key),...fields});
const label=k=>k.split("_").map(w=>w[0].toUpperCase()+w.slice(1)).join(" ");
const getId=(t,k)=>k==null?null:id(t,k);
const lookup=["product-types","product-statuses","product-tags"];
for(const name of lookup){
 const table=name.replaceAll("-","_");
 for(const x of data(name))row(table,x.key,{key:x.key,name:x.name??label(x.key),is_active:true});
}
const categories=data("product-categories"),catSet=new Set(categories.map(c=>c.key));
for(const c of categories)row("product_categories",c.key,{key:c.key,name:c.name,cover_image:c.cover_image??null,is_active:true});
// Category source paths remain in keys; parent assignments await review.
// Seed is insert-only, so do not issue updates that would overwrite a reviewed relationship.
for(const b of data("brands")){
 row("brands",b.key,{key:b.key,name:b.name,publication_status:"draft"});
 for(const [i,l] of b.logos.entries())row("brand_logos",b.key+"|"+l.src,{brand_id:id("brands",b.key),src:l.src,alt:l.alt,sort_order:i});
 for(const p of b.placements)row("brand_placements",b.key+"|"+p.section,{brand_id:id("brands",b.key),placement:p.section,logo_src:p.src,fallback_src:p.fallback??null,sort_order:p.sort_order});
}
for(const v of data("vendors"))row("vendors",v.key,{key:v.key,name:v.name,is_active:false});
const products=data("products"), productSet=new Set(products.map(p=>p.key));
assert.equal(productSet.size,products.length);
const catalogIds=new Set();
for(const p of products){
 if(p.catalog_id!==null){assert(!catalogIds.has(p.catalog_id));catalogIds.add(p.catalog_id);}
 row("products",p.key,{key:p.key,name:p.name,description_paragraphs:p.description_paragraphs??[],type_id:getId("product_types",p.type_key),status_id:getId("product_statuses",p.status_key),brand_id:getId("brands",p.brand_key),price_min_cents:p.price_min_cents,price_max_cents:p.price_max_cents,currency:p.currency,reference_price_label:p.reference_price_label,price_verified:false,publication_status:"draft"});
 for(const k of p.category_keys){assert(catSet.has(k));add("product_category_assignments",{product_id:id("products",p.key),category_id:id("product_categories",k)});}
 for(const k of p.tag_keys??[])add("product_tag_assignments",{product_id:id("products",p.key),tag_id:id("product_tags",k)});
 if(p.vendor_key)add("product_vendors",{product_id:id("products",p.key),vendor_id:id("vendors",p.vendor_key),supplier_sku:null});
 if(p.home_sort_order!==null){
  const group=p.groups.find(g=>["equipment","furniture"].includes(g));assert(group);
  row("product_placements",p.key+"|home-"+group,{product_id:id("products",p.key),placement:"home-"+group,sort_order:p.home_sort_order,display_name:p.home_name??null,image_src:p.home_image??null,fallback_src:p.home_fallback??null,category_label:null});
 }
 if(p.shop_group!==null){
  assert(Number.isInteger(p.catalog_id));
  row("product_placements",p.key+"|shop-"+p.shop_group,{product_id:id("products",p.key),placement:"shop-"+p.shop_group,sort_order:p.catalog_id,display_name:p.shop_name??null,image_src:p.shop_image??null,fallback_src:null,category_label:p.shop_category??null});
 }
 // Source references and title/image aliases remain staff-only, not part of public API records.
 row("migration_review","product:"+p.key,{key:"product:"+p.key,issue_type:"product_import_source",source_payload:{product_key:p.key,source_refs:p.source_refs,catalog_id:p.catalog_id,groups:p.groups,review_required:true}});
}
for(const i of data("product-images")){
 assert(productSet.has(i.product_key));
 row("product_images",i.product_key+"|"+i.src,{product_id:id("products",i.product_key),src:i.src,alt:i.alt,sort_order:i.sort_order});
}
const serviceOrder=["phone-consultation","service-plans-autocad-drawings","equipment-estimate-quotation","on-site-survey-services","delivery-service"];
for(const s of data("services"))row("services",s.key,{key:s.key,name:s.name,description:s.description,image_src:s.seo.image??null,seo_title:s.seo.title,seo_description:s.seo.description,details:s.sections,sort_order:Math.max(serviceOrder.indexOf(s.key),0),publication_status:"draft"});
for(const f of data("faqs"))row("faqs",f.page_key+"|"+f.sort_order,{page_key:f.page_key,question:f.question,answer:f.answer,extra_paragraphs:f.extra_paragraphs,sort_order:f.sort_order,is_active:false});
for(const p of data("blog-posts-review")){
 // Source date labels are retained privately; do not invent UTC publication timestamps.
 row("blog_posts",p.key,{key:p.key,title:p.title,excerpt:p.excerpt,description:p.description,image_src:p.image,article_body:p.body,published_at:null,publication_status:"draft"});
 row("migration_review","blog:"+p.key,{key:"blog:"+p.key,issue_type:"blog_import_source",source_payload:{published_date_label:p.published_date_label,listed_on_blog:p.listed_on_blog,migration_review_required:p.migration_review_required}});
}
for(const [i,t] of data("testimonials").entries())row("testimonials",i,{title:t.title,quote:t.quote,author_name:t.name,location_label:t.place,portrait_src:t.portrait||null,fallback_src:t.fallback||null,sort_order:i,publication_status:"draft"});
for(const [i,t] of data("team-members").entries())row("team_members",i,{name:t.name,position:t.role,bio:t.bio,photo_src:t.photo,sort_order:i,publication_status:"draft"});
for(const j of data("job-listings-review")){
 const key=j.slug.split("/").filter(Boolean).at(-1);
 const items=j.sections.flatMap(s=>s.items),title=items.find(i=>i.type==="h1")?.text;
 assert(title);
 const start=items.findIndex(i=>i.text==="Qualifications:"),end=items.findIndex((i,n)=>n>start&&i.text==="Apply Now");
 row("job_listings",key,{key,title,location_label:null,employment_type:null,description:null,qualifications:start>=0&&end>start?items.slice(start+1,end).filter(i=>i.type==="p").map(i=>i.text):[],image_src:j.seo.image??null,publication_status:"draft"});
 row("migration_review","job:"+key,{key:"job:"+key,issue_type:"job_import_source",source_payload:j});
}
for(const [i,r] of data("review-issues").entries())row("migration_review","issue:"+i,{key:"issue:"+i,issue_type:r.kind,source_payload:r});
// Explicit column identifiers, correct string escaping and transaction. No upserts that overwrite edits.
// Check cross-table identities and the unique placements before emitting SQL.
const keysByTable=Object.fromEntries(Object.entries(rows).map(([table,records])=>[table,new Set(records.map(r=>r.id).filter(Boolean))]));
const foreign={type_id:"product_types",status_id:"product_statuses",brand_id:"brands",product_id:"products",vendor_id:"vendors",category_id:"product_categories",tag_id:"product_tags"};
for(const [table,records] of Object.entries(rows)){
 const ids=records.filter(r=>r.id).map(r=>r.id);assert.equal(new Set(ids).size,ids.length,"Duplicate ids: "+table);
 for(const record of records)for(const [column,target] of Object.entries(foreign))if(record[column]!=null)assert(keysByTable[target]?.has(record[column]),"Missing "+target+" id: "+record[column]);
}
for(const [table,fields] of [["product_placements",["placement","sort_order"]],["brand_placements",["placement","sort_order"]],["faqs",["page_key","sort_order"]],["product_category_assignments",["product_id","category_id"]]]){
 const keys=(rows[table]??[]).map(r=>JSON.stringify(fields.map(f=>r[f])));assert.equal(new Set(keys).size,keys.length,"Duplicate ordering/assignment: "+table);
}
assert(rows.products.every(p=>p.publication_status==="draft"&&!p.price_verified));
assert(rows.faqs.every(f=>!f.is_active));
const quote=s=>"'"+String(s).replaceAll("'","''")+"'";
function sql(v,column){
 if(v===null||v===undefined)return "null";
 if(typeof v==="boolean")return v?"true":"false";
 if(typeof v==="number"){assert(Number.isSafeInteger(v));return String(v);}
 if(typeof v==="string")return quote(v);
 if(["details","article_body","source_payload"].includes(column))return quote(JSON.stringify(v))+"::jsonb";
 if(Array.isArray(v)&&v.every(x=>typeof x==="string"))return "array["+v.map(quote).join(",")+"]::text[]";
 return quote(JSON.stringify(v))+"::jsonb";
}
const order=["product_types","product_statuses","product_categories","product_tags","brands","brand_logos","brand_placements","vendors","products","product_vendors","product_images","product_category_assignments","product_tag_assignments","product_placements","services","faqs","blog_posts","testimonials","team_members","job_listings","migration_review"];
let out="-- REVIEW SEED ONLY. No live inventory/price verification. All business content remains draft.\n-- Insert-only deterministic IDs; rerunning skips existing IDs, never overwrites edits.\nbegin;\nset local standard_conforming_strings = on;\n";
for(const t of order){
 const records=rows[t]??[];if(!records.length)continue;
 const columns=Object.keys(records[0]);
 // Use chunks to keep SQL Editor statements manageable.
 for(let i=0;i<records.length;i+=100){
  const values=records.slice(i,i+100).map(r=>{
   assert.deepEqual(Object.keys(r),columns);
   return "  ("+columns.map(k=>sql(r[k],k)).join(", ")+")";
  });
  const conflict=columns.includes("id")?"(id)":"";
  out+="\ninsert into public."+t+" ("+columns.join(", ")+") values\n"+values.join(",\n")+"\non conflict "+conflict+" do nothing;\n";
 }
}
out+="\ncommit;\n";
const summary=Object.fromEntries(order.map(t=>[t,(rows[t]??[]).length]));
console.log(JSON.stringify(summary,null,2));
if(process.argv.includes("--write")){
 fs.writeFileSync("supabase/seed.sql",out);console.log("Wrote supabase/seed.sql. No remote execution.");
}else console.log("Dry run. Use --write to regenerate seed.sql from your current reviewed JSON.");
