// Run from project root: node --test tests/public-catalog.test.mjs
// The TS modules here are projection-only, no Next runtime or API credentials needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";

const asModule = code => "data:text/javascript;base64,"+Buffer.from(code).toString("base64");
const source = async path => stripTypeScriptTypes(await readFile(new URL("../"+path,import.meta.url),"utf8"));
const api = asModule(await source("src/lib/supabase/public-api.ts"));
const origin="https://test.supabase.co";
const image=origin+"/storage/v1/object/public/catalog-media/products/example.webp";
const guard=asModule(`export function isCatalogMediaUrl(s){try{const u=new URL(s);return u.origin==="${origin}"&&u.pathname.startsWith("/storage/v1/object/public/catalog-media/")&&!u.search&&!u.hash&&!u.username&&!u.password;}catch{return false;}}`);
const config=JSON.parse(await readFile(new URL("../src/config/product-public-select.json",import.meta.url),"utf8"));
const catalog=await import(asModule((await source("src/lib/supabase/catalog.ts")).replace('import productPublicSelect from "@/config/product-public-select.json";', "const productPublicSelect="+JSON.stringify(config)+";").replace('"./public-api"',JSON.stringify(api)).replace('"@/lib/catalog-media"',JSON.stringify(guard))));
const {publicRows,publicConfig}=await import(api);
const row={id:"id",key:"product-key",name:"Oven",catalog_group:"equipment",price_min_cents:19900,price_max_cents:29900,price_verified:false,currency:"USD",product_types:{key:"new",name:"New"},product_statuses:{key:"sold",name:"Sold"},brands:{key:"test-brand",name:"Test Brand"},product_images:[{src:"https://evil.example/image.webp",alt:"bad",sort_order:0},{src:image,alt:"Oven",sort_order:1}],product_placements:[{placement:"home-equipment",sort_order:0,image_src:image,fallback_src:null}],product_category_assignments:[{product_categories:{key:"cooking/ovens",name:"Ovens"}}],product_tag_assignments:[{product_tags:{key:"electric",name:"Electric"}}]};
test("projected records preserve classification, verified prices, allowed media and search",()=>{
 const p=catalog.toProduct(row);
 assert.equal(p.price,"Request pricing");assert.equal(p.sold,true);assert.equal(p.key,"product-key");assert.equal(p.image,image);assert.equal(p.brandKey,"test-brand");assert.match(p.searchText,/electric/);assert.deepEqual(p.categoryKeys,["cooking/ovens"]);
 assert.equal(catalog.toProduct({...row,price_verified:true}).price,"$199.00 – $299.00");
 assert.equal(catalog.placedProducts([p],"home-equipment")[0].name,"Oven");
 assert.equal(catalog.placedProducts([p],"shop-equipment").length,0);
 assert.equal(catalog.media("https://evil.example/image.webp"),null);
 assert.equal(catalog.media("/assets/old.webp"),null);
});
test("read-only API uses publishable key, explicit publication filter and paginates below API page cap",async()=>{
 process.env.NEXT_PUBLIC_SUPABASE_URL=origin;
 process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_test";
 const old=globalThis.fetch;
 const calls=[];
 globalThis.fetch=async(input,options)=>{
   const u=new URL(input); calls.push(u);
   assert.equal(u.pathname,"/rest/v1/products");assert.equal(options.headers.apikey,"sb_publishable_test");assert.equal(options.headers.Authorization,undefined);assert.equal(options.credentials,"omit");
   assert.equal(u.searchParams.get("publication_status"),"eq.published");
   const offset=Number(u.searchParams.get("offset"));
   return new Response(JSON.stringify(offset<3?[{...row,id:String(offset)}]:[]));
 };
 try{const products=await catalog.loadProducts();assert.equal(products.length,3);assert.equal(calls.length,4);assert.deepEqual(calls.map(u=>u.searchParams.get("offset")),["0","1","2","3"]);}finally{globalThis.fetch=old;}
});
test("error is not mistaken for an empty list; reject a secret key",async()=>{
 const old=globalThis.fetch;
 globalThis.fetch=async()=>new Response("not authorized",{status:401});
 try{await assert.rejects(publicRows("products",{select:"id",order:"id.asc"}),/401/);}finally{globalThis.fetch=old;}
 process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_secret_never";
 assert.throws(publicConfig,/configuration/);
});
test("detail reads only published records by exact key, preserves gallery/specifications",async()=>{
 process.env.NEXT_PUBLIC_SUPABASE_URL=origin;process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_test";
 const old=globalThis.fetch;
 globalThis.fetch=async(input)=>{
  const u=new URL(input);
  assert.equal(u.searchParams.get("key"),"eq.product-key");
  assert.equal(u.searchParams.get("publication_status"),"eq.published");
  assert.match(u.searchParams.get("select"),/product_specifications/);
  return new Response(JSON.stringify(u.searchParams.get("offset")==="0"?[{...row,product_specifications:[{name:"Condition",value:"Refurbished",sort_order:0}]}]:[]));
 };
 try{const p=await catalog.loadProductDetail("product-key");assert.equal(p.gallery.length,1);assert.equal(p.specifications[0].name,"Condition");assert.equal(p.statusKey,"sold");assert.equal(await catalog.loadProductDetail("../bad"),null);}finally{globalThis.fetch=old}
});

test("relational attributes, variant galleries, grouped members and coarse availability map safely",()=>{
 const attribute={key:"color",name:"Type Color",is_global:true,sort_order:0};
 const term={key:"blue",name:"Blue",sort_order:0,catalog_attributes:attribute};
 const p=catalog.toProduct({...row,product_kind:"variable",catalog_visibility:"search",restgro_product_stock:"in_stock",product_attribute_values:[
  {is_visible:true,sort_order:1,catalog_attribute_terms:term},
  {is_visible:false,sort_order:2,catalog_attribute_terms:{key:"secret",name:"Hidden",catalog_attributes:{...attribute,key:"hidden"}}}
 ],product_variants:[{id:"v1",key:"v",name:"Blue",is_active:true,sort_order:0,restgro_variant_stock:"out_of_stock",product_variant_images:[{src:image,alt:"Blue",sort_order:0},{src:"https://wrong.example/image.webp",sort_order:1}],product_variant_attribute_values:[{catalog_attribute_terms:term}]},{id:"v2",is_active:false,sort_order:1}],product_group_members:[{sort_order:0,products:{...row,key:"member"}}]});
 assert.equal(p.kind,"variable");assert.equal(p.stock,"in_stock");assert.equal(p.attributes.length,1);assert.equal(p.attributes[0].terms[0].name,"Blue");
 assert.equal(p.variants.length,1);assert.equal(p.variants[0].gallery.length,1);assert.equal(p.variants[0].stock,"out_of_stock");assert.equal(p.variants[0].options[0].key,"color");
 assert.equal(p.members[0].key,"member");assert.equal(catalog.visibleInCatalog(p),false);assert.equal(catalog.visibleInCatalog(p,true),true);
 assert.equal(catalog.visibleInCatalog({...p,visibility:"hidden"},true),false);
 assert.equal(catalog.visibleInCatalog({...p,visibility:"catalog"},true),false);
 assert.match(config.detail,/product_variant_images/);assert.doesNotMatch(config.detail,/quantity_on_hand|quantity_reserved|inventory_items|product_variant_inventory/);
});
