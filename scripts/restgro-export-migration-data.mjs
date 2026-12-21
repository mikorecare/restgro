// Review-only JSON export. Does not connect to Supabase or write SQL.
import fs from "node:fs";
const mediaConfig=JSON.parse(fs.readFileSync("src/config/catalog-media.json","utf8"));
const mediaExists=src=>{ try { const u=new URL(src); return u.origin===mediaConfig.origin&&u.pathname.startsWith(mediaConfig.pathname)&&!u.search&&!u.hash; } catch { return fs.existsSync("public"+src); } };

import path from "node:path";
const read = file=>JSON.parse(fs.readFileSync(file,"utf8"));
const data="src/content/data", pages="src/content/pages";
const dest="supabase/seed-data";
const readDir=dir=>fs.readdirSync(dir).filter(f=>f.endsWith(".json")).sort().map(f=>read(dir+"/"+f));
const slug=s=>s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const productKey=href=>href.match(/^commerce:\/product\/([^/]+)\/$/)?.[1];
const categoryKey=href=>href.match(/^commerce:\/product-category\/(.+)\/$/)?.[1];
const list = v=>[...new Set(v)];
const issues=[];
const products=new Map(), cats=new Map(), images=new Map();
const addCategory=(name,sourcePath=null)=>{
 if(!name || /^(used|new|reconditioned)$/i.test(name))return null;
 const key=sourcePath || slug(name);
 if(!cats.has(key))cats.set(key,{key,name,source_path:sourcePath,cover_image:null});
 return key;
};
const findCategory=name=>{
 if(!name || /^(used|new|reconditioned)$/i.test(name))return null;
 const existing=[...cats.values()].filter(c=>c.name.toLowerCase()===name.toLowerCase());
 if(existing.length===1)return existing[0].key;
 if(existing.length>1){issues.push({kind:"ambiguous_category",name,keys:existing.map(c=>c.key)});return null;}
 return addCategory(name);
};
const addImage=(p,src,alt)=>{
 if(!src)return;
 const key=p.key+"|"+src;
 if(!images.has(key))images.set(key,{product_key:p.key,src,alt:alt||p.name,sort_order:[...images.values()].filter(x=>x.product_key===p.key).length});
};
const typeFor=(key,name,sourceCategories,group)=>{
 if(group==="new")return "new";
 if(/reconditioned/i.test(name+" "+key))return "reconditioned";
 if(sourceCategories.some(x=>/^used$/i.test(x)))return "used";
 return ["equipment","furniture"].includes(group)?"used_or_reconditioned":null;
};
const record=(key,name,group)=>({key,name,groups:[group],category_keys:[],type_key:null,status_key:"unverified",reference_price_label:null,price_min_cents:null,price_max_cents:null,currency:"USD",brand_key:null,vendor_key:null,tag_keys:[],description_paragraphs:[],source_refs:[],catalog_id:null,home_sort_order:null,shop_group:null});
const notePrice=(p,label,source)=>{
 if(!label||label==="Request pricing")return;
 if(p.reference_price_label && p.reference_price_label!==label)issues.push({kind:"price_conflict",product_key:p.key,previous:p.reference_price_label,next:label,source});
 p.reference_price_label=label;
 const match=label.match(/^\$(\d[\d,]*\.\d{2})(?:\s*[–-]\s*\$(\d[\d,]*\.\d{2}))?$/);
 if(!match){p.price_min_cents=null;p.price_max_cents=null;issues.push({kind:"unparsed_price",product_key:p.key,label});return;}
 const cents=s=>Math.round(Number(s.replaceAll(",",""))*100);
 p.price_min_cents=cents(match[1]);p.price_max_cents=cents(match[2]||match[1]);
};
for(const [filename,group] of [["used-reconditioned-equipment","equipment"],["used-furniture-accessories","furniture"]]){
 const doc=read(pages+"/"+filename+".json");
 const gallery=doc.sections.find(s=>s.type==="gallery");
 if(!gallery)throw Error("Missing product gallery: "+filename);
 const items=gallery.items;
 for(let i=0;i<items.length;i++){
  const item=items[i];if(item.type!=="image")continue;
  const key=productKey(item.href||"");
  if(!key){issues.push({kind:"non_product_gallery_image",source:filename,src:item.image?.src});continue;}
  const next=items.slice(i+1), end=next.findIndex(x=>x.type==="image"), tail=next.slice(0,end<0?next.length:end);
  const label=tail.find(x=>x.type==="link"&&x.href===item.href)?.text;
  if(!label)throw Error("No name for "+key);
  const p=products.get(key)||record(key,label,group);
  if(p.name!==label)issues.push({kind:"title_alias",product_key:key,name:label});
  p.groups=list([...p.groups,group]);p.source_refs.push({file:filename+".json",item_index:i});
  const links=tail.filter(x=>x.type==="link"&&categoryKey(x.href||""));
  p.category_keys=list([...p.category_keys,...links.map(x=>addCategory(x.text,categoryKey(x.href))).filter(Boolean)]);
  p.description_paragraphs=list([...p.description_paragraphs,...tail.filter(x=>x.type==="p"&&x.text.trim()!=="–").map(x=>x.text)]);
  p.type_key=typeFor(key,p.name,links.map(x=>x.text),group);
  products.set(key,p);addImage(p,item.image.src,item.image.alt);
 }
}
// Home is the exact source of its current titles, prices and display order.
const home=read(data+"/home-products.json");
for(const [group,items] of Object.entries(home))for(const [i,x] of items.entries()){
 const key=productKey(x.href);if(!key)throw Error("Invalid Home product href");
 const p=products.get(key)||record(key,x.name,group);
 p.home_sort_order=i;p.groups=list([...p.groups,group]);p.home_name=x.name;p.home_image=x.image;p.home_fallback=x.fallback;
 p.source_refs.push({file:"home-products.json",group,index:i});p.category_keys=list([...p.category_keys,findCategory(x.category)].filter(Boolean));notePrice(p,x.price,"home-products.json");
 products.set(key,p);addImage(p,x.image,x.name);
}
const catalog=read(data+"/catalog.json");
for(const x of catalog){
 let matches=[...products.values()].filter(p=>p.name===x.name||p.home_name===x.name||images.has(p.key+"|"+x.image));
 // Verified alias: same price range, Home shelving item and archived product; preserve both images.
 if(!matches.length&&x.name==="Green Epoxy 5-Shelf Wire Shelving Unit"&&x.price==="$99.00 – $229.00"){
  const p=products.get("green-epoxy-5-shelf-wire-shelving-units-for-sale");
  if(p?.home_name==="Green Epoxy 5-Shelf Mobile Wire Shelving Unit"&&p.reference_price_label===x.price){matches=[p];issues.push({kind:"review_alias",product_key:p.key,catalog_id:x.id,reason:"Name variant and different image; matching shelving price and source."});}
 }
 if(matches.length>1)throw Error("Ambiguous catalog match "+x.id);
 const p=matches[0]||record("catalog-"+x.id,x.name,x.group);
 p.catalog_id=x.id;p.shop_group=x.group;p.shop_name=x.name;p.shop_image=x.image;p.shop_category=x.category;
 p.groups=list([...p.groups,x.group]);p.type_key=x.group==="new"?"new":p.type_key||typeFor(p.key,x.name,[x.category],x.group);
 if(x.sold===true)p.status_key="sold"; // false is not evidence of live stock
 p.category_keys=list([...p.category_keys,findCategory(x.category)].filter(Boolean));
 p.source_refs.push({file:"catalog.json",id:x.id});notePrice(p,x.price,"catalog.json");
 products.set(p.key,p);addImage(p,x.image,x.name);
}
// Existing dedicated furniture page has 5 explicit reference-price overrides.
const furnitureSource=fs.readFileSync("src/components/products/UsedFurniturePage.tsx","utf8");
const priceMap=furnitureSource.match(/const knownPrices[^=]*=\s*\{([\s\S]*?)\};/);
if(!priceMap)throw Error("Furniture reference-price map changed; review before exporting.");
for(const m of priceMap[1].matchAll(/['"](commerce:\/product\/[^'"]+)['"]\s*:\s*['"]([^'"]+)['"]/g)){
 const p=products.get(productKey(m[1]));if(!p)throw Error("Furniture price missing product: "+m[1]);notePrice(p,m[2],"UsedFurniturePage.tsx");
}
const collections=read(data+"/shop-collections.json");
for(const c of collections.categories){const k=findCategory(c.name);if(k)cats.get(k).cover_image=c.image;}
const brands=new Map();
function addBrand(name,src,slot,sortOrder,extra={}){
 const key=slug(name);
 if(!brands.has(key))brands.set(key,{key,name,logos:[],placements:[]});
 const b=brands.get(key);if(src&&!b.logos.some(l=>l.src===src))b.logos.push({src,alt:name});
 b.placements.push({section:slot,sort_order:sortOrder,src,...extra});
}
read(data+"/brands.json").forEach((b,i)=>addBrand(b.alt,b.src,"home",i,{fallback:b.fallback}));
const vendor=read(pages+"/vendor.json");
vendor.sections.find(s=>s.type==="gallery").items.filter(i=>i.type==="image").forEach((b,i)=>addBrand(b.image.alt.replace(/ commercial kitchen gear and restaurant equipment at RestGro$/i,""),b.image.src,"vendor",i));
collections.brands.forEach((b,i)=>addBrand(b.name,b.image,"shop",i));
// These three listed brands are already captured by Home; do not make Coolio a brand.
for(const name of ["American Panel","Alto Shaam","Advance Tabco"]){
 const b=brands.get(slug(name));if(!b)throw Error("Missing vendor brand "+name);
 b.placements.push({section:"vendor",sort_order:28+["American Panel","Alto Shaam","Advance Tabco"].indexOf(name),src:b.logos[0].src});
}
const activePages=[...readDir(pages),...readDir(data+"/services"),...readDir(data+"/blog"),...readDir(data+"/jobs"),...readDir(data+"/vendors")].filter(p=>p.status==="published");
const faqRows=[];
const faqKey=(p)=>p.slug==="/"?"home":p.slug.split("/").filter(Boolean).join("/");
read(data+"/home-faqs.json").forEach((f,i)=>faqRows.push({page_key:"home",question:f.question,answer:f.answer,extra_paragraphs:[],sort_order:i,is_active:true}));
for(const p of activePages){
 if(["/home-3/","/careers-1/"].includes(p.slug)||p.kind==="post")continue;
 let order=0;
 for(const s of p.sections.filter(s=>s.isVisible).sort((a,b)=>a.sortOrder-b.sortOrder)){
  for(const [i,f] of s.items.entries()){
   if(f.type!=="faq")continue;
   // The service FAQ component includes subsequent paragraph items up to next question.
   const after=s.items.slice(i+1);const stop=after.findIndex(x=>x.type==="faq");
   const extra=p.slug.startsWith("/services/")?after.slice(0,stop<0?after.length:stop).filter(x=>x.type==="p").map(x=>x.text):[];
   faqRows.push({page_key:faqKey(p),question:f.text,answer:f.answer,extra_paragraphs:extra,sort_order:order++,is_active:true});
  }
 }
}
const services=readDir(data+"/services").map(p=>{
 const visible=p.sections.filter(s=>s.isVisible).sort((a,b)=>a.sortOrder-b.sortOrder);
 const text=(s,t)=>s?.items.find(i=>i.type===t)?.text||null;
 return {key:p.slug.split("/").filter(Boolean).at(-1),name:text(visible[0],"h1"),description:text(visible[0],"p"),seo:{title:p.seo.title,description:p.seo.description,image:p.seo.image??null},status:p.status,
  sections:visible.slice(1).filter(s=>!s.items.some(i=>i.type==="faq")&&!/newsletter|dream kitchen/i.test(text(s,"h2")||"")).map(s=>({source_id:s.id,items:s.items.filter(i=>i.type!=="link"&&i.type!=="faq").map(i=>i.type==="image"?{type:"image",image:i.image}:i)}))};
});
const blogSource=fs.readFileSync("src/components/blog/data.ts","utf8");
const cardsLiteral=blogSource.match(/const cards = (\[[\s\S]*?\]);/);
if(!cardsLiteral)throw Error("Blog card data changed; review before exporting.");
const blogCards=JSON.parse(cardsLiteral[1]);
const posts=readDir(data+"/blog").map(p=>{
 const key=p.slug.split("/").filter(Boolean).at(-1);
 const card=blogCards.find(c=>c.slug===key);
 if(!card)issues.push({kind:"legacy_only_blog",key,reason:"WordPress article has no current dedicated Blog card; retain for review, not automatic publishing."});
 const body=p.sections.filter(s=>s.isVisible).sort((a,b)=>a.sortOrder-b.sortOrder).flatMap(s=>s.items);
 const intro=body.find(i=>i.type==="p")?.text||"";
 return {key,title:card?.title||p.seo.title,description:intro.slice(0,155),image:card?.image||p.seo.image||null,published_date_label:card?.date??null,
  excerpt:card?.excerpt||(intro.length>150?intro.slice(0,150).trimEnd()+"…":intro),status:p.status,listed_on_blog:!!card,migration_review_required:!card,body};
});
const rows=[...products.values()];
for(const p of rows){if(!p.name||![...images.values()].some(i=>i.product_key===p.key))throw Error("Invalid product "+p.key);for(const k of p.category_keys)if(!cats.has(k))throw Error("Unknown category "+k);}
const payloads={
 "products.json":rows,"product-images.json":[...images.values()],"product-categories.json":[...cats.values()],
 "product-types.json":["new","used","reconditioned","used_or_reconditioned"].map(key=>({key})),
 "product-statuses.json":["unverified","available","reserved","sold","archived"].map(key=>({key})),
 "product-tags.json":[],"vendors.json":[],"brands.json":[...brands.values()],
 "faqs.json":faqRows,"services.json":services,"blog-posts-review.json":posts,
 "testimonials.json":read(data+"/testimonials.json"),"team-members.json":read(data+"/team.json"),
 "job-listings-review.json":readDir(data+"/jobs"),"review-issues.json":issues,
};
const summary={products:rows.length,product_images:images.size,categories:cats.size,brands:brands.size,faq_rows:faqRows.length,services:services.length,blog_posts:posts.length,reference_priced:rows.filter(p=>p.price_min_cents!==null).length,sold_marked:rows.filter(p=>p.status_key==="sold").length,unverified:rows.filter(p=>p.status_key==="unverified").length,issues:issues.length};
const missing=[...new Set([...images.values()].map(i=>i.src).concat([...brands.values()].flatMap(b=>b.logos.map(l=>l.src))))].filter(src=>!mediaExists(src));
summary.missing_product_brand_assets=missing;
payloads["summary.json"]=summary;
if(process.argv.includes("--write")){
 fs.mkdirSync(dest,{recursive:true});
 for(const [name,value] of Object.entries(payloads))fs.writeFileSync(path.join(dest,name),JSON.stringify(value,null,2)+"\n");
}
console.log(JSON.stringify(summary,null,2));
console.log(process.argv.includes("--write")?"Review JSON written to "+dest+"; no database changes.":"Dry run; pass --write to generate review JSON.");
