// Project-root check for relocated local documents and review seed relationships.
import fs from "node:fs";
const mediaConfig=JSON.parse(fs.readFileSync("src/config/catalog-media.json","utf8"));
const mediaExists=src=>{ try { const u=new URL(src); return u.origin===mediaConfig.origin&&u.pathname.startsWith(mediaConfig.pathname)&&!u.search&&!u.hash; } catch { return fs.existsSync("public"+src); } };

import path from "node:path";
import assert from "node:assert/strict";
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const walk=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(p+"/"+e.name):[p+"/"+e.name]);
const base="src/content";
const folders=["pages","data/services","data/blog","data/jobs","data/vendors"].map(p=>base+"/"+p);
const docs=folders.flatMap(d=>fs.readdirSync(d).filter(f=>f.endsWith(".json")).map(f=>read(d+"/"+f)));
assert.equal(new Set(docs.map(p=>p.slug)).size,docs.length,"Document slugs unique");
assert(docs.every(p=>p.status==="published"),"Only published page docs in active folders");
for(const f of walk("src").filter(f=>/\.(ts|tsx|js|jsx)$/.test(f))) {
 const src=fs.readFileSync(f,"utf8");
 for(const [, , spec] of src.matchAll(/(["'])([^"'\n]+\.json)\1/g)){
  const p=spec.startsWith("@/")?"src/"+spec.slice(2):spec.startsWith(".")?path.posix.normalize(path.posix.join(path.posix.dirname(f),spec)):null;
  if(p)assert(fs.existsSync(p),"Missing JSON import: "+f+" -> "+p);
 }
}
const seed=n=>read("supabase/seed-data/"+n+".json");
const products=seed("products"), images=seed("product-images"), cats=seed("product-categories"), brands=seed("brands"), faqs=seed("faqs");
function unique(rows,key){assert.equal(new Set(rows.map(key)).size,rows.length,"Duplicate record keys");}
unique(products,p=>p.key);unique(cats,c=>c.key);unique(brands,b=>b.key);unique(images,i=>i.product_key+"|"+i.src);
unique(faqs,f=>f.page_key+"|"+f.sort_order);
const keys=new Set(products.map(x=>x.key)), catKeys=new Set(cats.map(x=>x.key)), statusKeys=new Set(seed("product-statuses").map(x=>x.key)), typeKeys=new Set(seed("product-types").map(x=>x.key));
for(const p of products){
 assert(p.name&&images.some(i=>i.product_key===p.key));assert(statusKeys.has(p.status_key));assert(p.type_key===null||typeKeys.has(p.type_key));assert(p.category_keys.every(k=>catKeys.has(k)));
 assert((p.price_min_cents===null&&p.price_max_cents===null)||(Number.isInteger(p.price_min_cents)&&Number.isInteger(p.price_max_cents)&&p.price_min_cents<=p.price_max_cents));
}
for(const i of images){assert(keys.has(i.product_key));assert(mediaExists(i.src),"Missing image "+i.src);}
for(const b of brands)for(const l of b.logos)assert(mediaExists(l.src),"Missing brand logo "+l.src);
for(const f of faqs)assert(f.question&&f.answer);
assert.equal(seed("summary").products,products.length);
console.log("PASS: local document slugs, JSON imports, product relationships, prices, product/brand assets, and FAQ ordering.");
