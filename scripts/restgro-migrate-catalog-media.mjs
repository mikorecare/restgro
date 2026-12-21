// Node 20+. Run in RestGro root. No package dependency; no credential stored by this script.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import assert from "node:assert/strict";
const root=process.cwd(), mode=process.argv[2]||"plan", state=".restgro-media-migration";
const bucket="catalog-media", configPath="src/config/catalog-media.json";
const seed="supabase/seed-data";
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
const mime={".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".avif":"image/avif",".gif":"image/gif"};
const isLocal=v=>typeof v==="string" && /^\/(assets|restgro)\/[A-Za-z0-9_.-]+\.(webp|png|jpe?g|avif|gif)$/i.test(v);
const localLike=v=>typeof v==="string"&&/^\/(assets|restgro)\//.test(v);
const fail=m=>{throw Error(m)};
const exists=p=>fs.existsSync(p);
const out=(name,v)=>{fs.mkdirSync(state,{recursive:true});fs.writeFileSync(path.join(state,name),JSON.stringify(v,null,2)+"\n")};
const fromSeed=n=>read(seed+"/"+n+".json");
function seedPaths(){
 const map=new Map();
 const add=(x,kind)=>{if(localLike(x)&&!isLocal(x))fail("Unsupported local media path: "+x);if(isLocal(x)){if(!map.has(x))map.set(x,new Set());map.get(x).add(kind)}};
 for(const r of fromSeed("product-images"))add(r.src,"products");
 for(const r of fromSeed("products"))for(const k of ["home_image","home_fallback","shop_image"])add(r[k],"products");
 for(const r of fromSeed("product-categories"))add(r.cover_image,"categories");
 for(const r of fromSeed("brands")){
  for(const l of r.logos)add(l.src,"brands");
  for(const p of r.placements){add(p.src,"brands");add(p.fallback,"brands")}
 }
 return {map,add};
}
const catalog={
 product_images:["src"],product_placements:["image_src","fallback_src"],
 product_categories:["cover_image"],brand_logos:["src"],brand_placements:["logo_src","fallback_src"],
};
const shared={
 services:["image_src","details"],blog_posts:["image_src","article_body"],job_listings:["image_src"],
 testimonials:["portrait_src","fallback_src"],team_members:["photo_src"],
};
const jsonCols=new Set(["details","article_body"]);
function connection(){
 const raw=process.env.NEXT_PUBLIC_SUPABASE_URL||process.env.SUPABASE_URL||"";
 const u=new URL(raw);
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(raw)||u.username||u.password)fail("Set the exact https://PROJECT.supabase.co origin locally.");
 const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY||"";
 if(!key)fail("Set SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY) locally.");
 const headers={apikey:key};
 if(!key.startsWith("sb_secret_")){
  if(!/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(key))fail("Expected a secret or legacy service_role key, not a publishable key.");
  const payload=JSON.parse(Buffer.from(key.split(".")[1],"base64url"));
  if(payload.role!=="service_role")fail("Legacy credential is not service_role.");
  headers.Authorization="Bearer "+key;
 }
 const origin=u.origin, prefix=origin+"/storage/v1/object/public/"+bucket+"/";
 async function req(endpoint,options={},privileged=true){
  const url=new URL(endpoint,origin);
  if(url.origin!==origin)fail("Request outside configured Supabase project refused.");
  return fetch(url,{...options,headers:{...(privileged?headers:{}),...(options.headers||{})},redirect:"error",signal:AbortSignal.timeout(60000)});
 }
 async function rows(table,cols){
  const all=[];
  for(let offset=0;;offset+=500){
   const qs=new URLSearchParams({select:"id,"+cols.join(","),order:"id.asc",limit:"500",offset:String(offset)});
   const r=await req("/rest/v1/"+table+"?"+qs);
   if(!r.ok)fail("Cannot read "+table+" (HTTP "+r.status+"). Verify project/permissions; no deletion performed.");
   const batch=await r.json();if(!Array.isArray(batch))fail("Invalid table response.");
   all.push(...batch);if(batch.length<500)break;
  }
  return all;
 }
 async function database(){
  const tables={};for(const [t,c] of Object.entries({...catalog,...shared}))tables[t]=await rows(t,c);
  return tables;
 }
 return {origin,prefix,req,database};
}
function makeManifest(map,origin=null){
 const files=[];
 if(!map.size)fail("No local catalog images found. If migration is already complete, do not run upload again.");
 for(const [local,kinds] of [...map].sort(([a],[b])=>a.localeCompare(b))){
  const file="public"+local;
  if(!exists(file)||!fs.lstatSync(file).isFile())fail("Missing or non-regular source: "+file);
  assert(fs.realpathSync(file).startsWith(fs.realpathSync("public")+path.sep),"Unsafe media path");
  const bytes=fs.readFileSync(file),sha256=hash(bytes),ext=path.extname(local).toLowerCase();
  if(!bytes.length||bytes.length>6*1024*1024)fail("Empty or >6 MiB file; review manually: "+file);
  const kind=kinds.has("products")?"products":kinds.has("brands")?"brands":"categories";
  const object=kind+"/"+sha256+ext;
  files.push({local,object,sha256,bytes:bytes.length,mime:mime[ext],kinds:[...kinds].sort()});
 }
 // Deduplicate equal bytes across all kinds, including local fallback copies.
 const objects=new Map();
 for(const f of files){const k=f.sha256+path.extname(f.local).toLowerCase();if(objects.has(k))f.object=objects.get(k);else objects.set(k,f.object)}
 return {bucket,origin,files,objects:objects.size,total_bytes:files.reduce((n,f)=>n+f.bytes,0)};
}
function summary(m){console.log(JSON.stringify({local_paths:m.files.length,unique_objects:m.objects,local_bytes:m.total_bytes,bucket},null,2))}
function seedOrLive(db){
 const {map,add}=seedPaths();
 for(const [t,cols] of Object.entries(catalog))for(const r of db[t])for(const c of cols)add(r[c],t.startsWith("brand")?"brands":t==="product_categories"?"categories":"products");
 return map;
}
function mediaUrl(c,f){return c.prefix+f.object}
function currentManifest(c){
 if(!exists(state+"/uploaded.json"))fail("Complete upload first.");
 const m=read(state+"/uploaded.json");
 if(m.origin!==c.origin||m.bucket!==bucket)fail("Wrong Supabase project/bucket for this upload manifest.");
 for(const f of m.files){
  if(!isLocal(f.local)||!/^([a-z-]+)\/[0-9a-f]{64}\.(webp|png|jpe?g|avif|gif)$/.test(f.object))fail("Invalid manifest path.");
 }
 return m;
}
async function verify(c,m){
 const seen=new Set();
 for(const f of m.files){
  if(seen.has(f.object))continue;seen.add(f.object);
  const r=await c.req(mediaUrl(c,f),{},false);
  if(!r.ok)fail("Public fetch failed: "+f.object+" HTTP "+r.status);
  const buf=Buffer.from(await r.arrayBuffer());
  if(buf.length!==f.bytes||hash(buf)!==f.sha256)fail("Remote bytes differ: "+f.object);
 }
 console.log("Verified "+seen.size+" public objects by SHA-256.");
}
function transform(value,map){
 if(typeof value==="string")return map.get(value)||value;
 if(Array.isArray(value))return value.map(v=>transform(v,map));
 if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,transform(v,map)]));
 return value;
}
const q=v=>"'"+String(v).replaceAll("'","''")+"'";
const val=(v,j)=>v===null?"null":q(j?JSON.stringify(v):v)+(j?"::jsonb":"");
function sqlFor(c,m,db){
 const map=new Map(m.files.map(f=>[f.local,mediaUrl(c,f)]));
 let sql="-- Run only AFTER verified uploads. Exact old-value guards; no publication/status changes.\nbegin;\nset local standard_conforming_strings=on;\n";
 for(const [t,cols] of Object.entries({...catalog,...shared}))for(const col of cols){
  for(const r of db[t]){
   const a=r[col],b=transform(a,map);if(JSON.stringify(a)===JSON.stringify(b))continue;
   sql+="update public."+t+" set "+col+"="+val(b,jsonCols.has(col))+" where id="+q(r.id)+" and "+col+" is not distinct from "+val(a,jsonCols.has(col))+";\n";
  }
 }
 sql+="commit;\n";
 fs.mkdirSync(state,{recursive:true});fs.writeFileSync(state+"/database-update.sql",sql);
 console.log("Generated "+state+"/database-update.sql. Run in Supabase SQL Editor before rewrite.");
}
function assertDatabase(c,m,db){
 const map=new Map(m.files.map(f=>[f.local,mediaUrl(c,f)]));
 const missing=[];
 for(const [t,cols] of Object.entries({...catalog,...shared}))for(const row of db[t])for(const col of cols){
  if(JSON.stringify(transform(row[col],map))!==JSON.stringify(row[col]))missing.push(t+"."+col+" "+row.id);
  if(catalog[t]&&localLike(row[col]))missing.push("Unmigrated catalog path "+t+"."+col+" "+row[col]);
 }
 if(missing.length)fail("Database still has local references; apply database-update.sql first. "+missing.slice(0,8).join("; "));
}
const skipDirs=new Set(["node_modules",".git",".next","out",state,".turbo","coverage"]);
function walk(folder){
 if(!exists(folder))return [];
 return fs.readdirSync(folder,{withFileTypes:true}).flatMap(e=>{
  const p=path.join(folder,e.name);
  if(e.isSymbolicLink())return [];
  return e.isDirectory()?skipDirs.has(e.name)?[]:walk(p):e.isFile()?[p]:[];
 });
}
const textFile=f=>/\.(json|tsx?|jsx?|mjs|cjs|css|scss|html|svg|gltf|sql|md|txt|toml|vue|xml)$/i.test(f);
function replaceReferences(s,map){
 // Exact quoted strings and unquoted CSS url paths; avoid replacing substrings of external URLs.
 return s.replace(/(["'`])(\/(?:assets|restgro)\/[A-Za-z0-9_.-]+\.(?:webp|png|jpe?g|avif|gif))\1|url\((\/(?:assets|restgro)\/[A-Za-z0-9_.-]+\.(?:webp|png|jpe?g|avif|gif))\)/gi,(full,quote,local,css)=>{
  const remote=map.get(local||css);return remote?quote?quote+remote+quote:"url("+remote+")":full;
 });
}
function prepareRewrite(c,m){
 const map=new Map(m.files.map(f=>[f.local,mediaUrl(c,f)]));
 const edits=new Map();
 function edit(f,fn){
  if(!exists(f))fail("Expected project file missing: "+f);
  const old=edits.get(f)??fs.readFileSync(f,"utf8"),next=fn(old);
  if(next!==old)edits.set(f,next);
 }
 for(const f of [...walk("src"),...walk("public"),...walk("supabase/seed-data"),"supabase/seed.sql"].filter(f=>exists(f)&&textFile(f))){
  edit(f,s=>replaceReferences(s,map));
 }
 function replaceOnce(f,old,next){
  edit(f,s=>{
   if(s.includes(next))return s;
   if(!s.includes(old)||s.indexOf(old)!==s.lastIndexOf(old))fail("Unexpected code in "+f+"; review patch manually.");
   return s.replace(old,next);
  })
 }
 const cfg={origin:c.origin,pathname:"/storage/v1/object/public/"+bucket+"/"};
 if(exists(configPath)&&JSON.stringify(read(configPath))!==JSON.stringify(cfg))fail("Existing catalog-media config belongs to another project.");
 edits.set(configPath,JSON.stringify(cfg,null,2)+"\n");
 const helper="src/lib/catalog-media.ts";
 const helperSource='import catalogMedia from "@/config/catalog-media.json";\n\nexport function isCatalogMediaUrl(src: string): boolean {\n  try {\n    const url = new URL(src);\n    return url.origin === catalogMedia.origin && url.pathname.startsWith(catalogMedia.pathname) && !url.search && !url.hash && !url.username && !url.password;\n  } catch { return false; }\n}\n';
 if(exists(helper)&&fs.readFileSync(helper,"utf8")!==helperSource)fail("Unexpected existing helper "+helper);
 edits.set(helper,helperSource);
 replaceOnce("src/components/layout/shared.tsx",'import { existsSync } from "node:fs";','import { existsSync } from "node:fs";\nimport { isCatalogMediaUrl } from "@/lib/catalog-media";');
 replaceOnce("src/components/layout/shared.tsx",'return original && existsSync("public" + original) ? original : fallback;','return original && (isCatalogMediaUrl(original) || existsSync("public" + original)) ? original : fallback;');
 replaceOnce("src/lib/content.ts",'import fs from "node:fs";','import fs from "node:fs";\nimport { isCatalogMediaUrl } from "@/lib/catalog-media";');
 replaceOnce("src/lib/content.ts",'const asset = text\n  .regex(/^\\/assets\\/[\\w.-]+$/)\n  .refine((p) => fs.existsSync("public" + p));','const asset = text.refine((p) => isCatalogMediaUrl(p) || (/^\\/assets\\/[\\w.-]+$/.test(p) && fs.existsSync("public" + p)));');
 replaceOnce("next.config.ts",'import type { NextConfig } from "next";','import type { NextConfig } from "next";\nimport catalogMedia from "./src/config/catalog-media.json";');
 replaceOnce("next.config.ts",'images: { unoptimized: true },','images: { unoptimized: true, remotePatterns: [{ protocol: "https", hostname: new URL(catalogMedia.origin).hostname, port: "", pathname: catalogMedia.pathname + "**", search: "" }] },');
 // Preserve existing Phase 2 verification/export scripts after URL relocation.
 const checkHelper='\nconst mediaConfig=JSON.parse(fs.readFileSync("src/config/catalog-media.json","utf8"));\nconst mediaExists=src=>{ try { const u=new URL(src); return u.origin===mediaConfig.origin&&u.pathname.startsWith(mediaConfig.pathname)&&!u.search&&!u.hash; } catch { return fs.existsSync("public"+src); } };\n';
 for(const f of ["scripts/restgro-export-migration-data.mjs","scripts/restgro-verify-content.mjs"]){
  if(!exists(f))continue;
  edit(f,s=>{
   if(s.includes("const mediaConfig="))return s;
   let n=s.replaceAll('fs.existsSync("public"+src)','mediaExists(src)').replaceAll('fs.existsSync("public"+i.src)','mediaExists(i.src)').replaceAll('fs.existsSync("public"+l.src)','mediaExists(l.src)');
   if(n===s)fail("Phase 2 media checks changed: "+f);
   const anchor='import fs from "node:fs";';
   if(!n.includes(anchor))fail("Unexpected fs import in "+f);
   return n.replace(anchor,anchor+checkHelper);
  });
 }
 return edits;
}
function backupRoot(){
 const dir=process.env.RESTGRO_MEDIA_BACKUP_DIR;
 if(!dir)fail("Set RESTGRO_MEDIA_BACKUP_DIR to a separate directory OUTSIDE the repository.");
 const p=path.resolve(dir);
 const realRoot=fs.realpathSync(root);
 fs.mkdirSync(p,{recursive:true});const real=fs.realpathSync(p);
 if(real===realRoot||real.startsWith(realRoot+path.sep))fail("Backup must be outside project.");
 return real;
}
function backup(dir,file,expectedHash=null){
 const dest=path.join(dir,file);fs.mkdirSync(path.dirname(dest),{recursive:true});
 const bytes=fs.readFileSync(file);
 if(expectedHash&&hash(bytes)!==expectedHash)fail("Local file changed: "+file);
 if(exists(dest)){if(hash(fs.readFileSync(dest))!==hash(bytes))fail("Backup conflict: "+dest);}
 else fs.writeFileSync(dest,bytes,{flag:"wx"});
 return dest;
}
if(!exists("AGENTS.md")||!exists(seed+"/summary.json"))fail("Run from RestGro root after Phase 2.");
if(mode==="plan"){
 const m=makeManifest(seedPaths().map);out("plan.json",m);summary(m);console.log("Offline dry run; no uploads or source changes.");
}else if(mode==="upload"){
 if(exists(state+"/rewritten.json"))fail("Rewrite already performed. This is a one-time migration; handle new uploads via future media workflow.");
 const c=connection(), db=await c.database(), m=makeManifest(seedOrLive(db),c.origin);
 summary(m);
 // Never create or alter bucket policies automatically. User creates dedicated public bucket.
 const b=await c.req("/storage/v1/bucket/"+bucket);
 if(!b.ok)fail("Create the public catalog-media bucket in Supabase Storage first (HTTP "+b.status+").");
 const bucketInfo=await b.json();if(bucketInfo.public!==true)fail("catalog-media must be public for existing public website media.");
 const seen=new Set();
 for(const f of m.files){
  if(seen.has(f.object))continue;seen.add(f.object);
  const bytes=fs.readFileSync("public"+f.local);if(hash(bytes)!==f.sha256)fail("Source changed: "+f.local);
  const prior=await c.req(mediaUrl(c,f),{},false);
  if(prior.ok){
   if(hash(Buffer.from(await prior.arrayBuffer()))!==f.sha256)fail("Existing object has different bytes: "+f.object);
  }else{
   if(![400,404].includes(prior.status))fail("Unexpected public lookup HTTP "+prior.status);
   const r=await c.req("/storage/v1/object/"+bucket+"/"+f.object,{method:"POST",headers:{"Content-Type":f.mime,"cache-control":"max-age=31536000","x-upsert":"false"},body:bytes});
   if(!r.ok)fail("Upload failed for "+f.object+" HTTP "+r.status+"; rerun safely after checking.");
  }
  if(seen.size%25===0)console.log("Uploaded/reused "+seen.size+"/"+m.objects);
 }
 await verify(c,m);out("uploaded.json",m);sqlFor(c,m,db);
}else if(mode==="database-sql"){
 const c=connection(),m=currentManifest(c);await verify(c,m);sqlFor(c,m,await c.database());
}else if(mode==="rewrite"){
 const c=connection(),m=currentManifest(c);await verify(c,m);assertDatabase(c,m,await c.database());
 for(const f of m.files){const local="public"+f.local;if(exists(local)&&hash(fs.readFileSync(local))!==f.sha256)fail("Local image changed since upload: "+f.local);if(!exists(local)&&!exists(state+"/rewritten.json"))fail("Local file removed prematurely: "+f.local);}
 const dir=backupRoot(),edits=prepareRewrite(c,m);
 if(exists(".gitignore")){
  const old=fs.readFileSync(".gitignore","utf8");
  if(!old.split(/\r?\n/).includes("/.restgro-media-migration/"))edits.set(".gitignore",old.trimEnd()+"\n\n/.restgro-media-migration/\n");
 }
 for(const [f,s] of edits)if(exists(f)&&fs.readFileSync(f,"utf8")!==s)backup(dir,f);
 for(const [f,s] of edits){fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s);}
 out("rewritten.json",{origin:c.origin,files:[...edits.keys()]});
 console.log("Updated "+edits.size+" files. Run build and visual checks before prune.");
}else if(mode==="prune"){
 if(!process.argv.includes("--confirm-build-and-review"))fail("Run typecheck, build and browser checks first; then add --confirm-build-and-review.");
 const c=connection(),m=currentManifest(c);
 if(!exists(state+"/rewritten.json")||read(state+"/rewritten.json").origin!==c.origin)fail("Perform rewrite first.");
 await verify(c,m);assertDatabase(c,m,await c.database());
 const dir=backupRoot(),refs=[...walk("src"),...walk("public"),...walk("supabase/seed-data"),...walk("scripts"),"supabase/seed.sql","next.config.ts"].filter(f=>exists(f)&&textFile(f)).map(f=>({f,s:fs.readFileSync(f,"utf8")}));
 const retained=[],removed=[];
 // Check all remaining source bytes before any removal.
 for(const f of m.files){const file="public"+f.local;if(exists(file)&&hash(fs.readFileSync(file))!==f.sha256)fail("Local image changed since upload: "+file);}
 for(const f of m.files){
  const file="public"+f.local;
  if(!exists(file))continue;
  // Basename-only references are conservative protection for generated path constructions.
  const uses=refs.filter(x=>x.s.includes(path.basename(f.local))).map(x=>x.f);
  if(uses.length){retained.push({local:f.local,uses});continue;}
  backup(dir,file,f.sha256);fs.unlinkSync(file);removed.push(f.local);
 }
 out("pruned.json",{origin:c.origin,removed,retained});
 console.log(JSON.stringify({removed:removed.length,retained:retained.length,details:state+"/pruned.json"},null,2));
}else fail("Use plan | upload | database-sql | rewrite | prune.");
