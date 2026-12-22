// Node 24+. Deliberate phases: download original bytes locally; upload verified hash objects; generate SQL to link.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
const [mode, dirArg] = process.argv.slice(2);
if (!['download','upload'].includes(mode)||!dirArg) throw Error('Usage: node scripts/restgro-woo-media.mjs download|upload <output-directory>');
const dir=path.resolve(dirArg), cache=path.join(dir,'media-cache');
const catalog=JSON.parse(await fs.readFile(path.join(dir,'catalog.json'),'utf8'));
await fs.mkdir(cache,{recursive:true});
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const urls=[...new Set([...catalog.products,...catalog.variants].flatMap(x=>x.images))];
const mime=b=>{
 if(b.length>12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return ['webp','image/webp'];
 if(b.length>8&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return ['png','image/png'];
 if(b.length>3&&b[0]===255&&b[1]===216&&b[2]===255)return ['jpg','image/jpeg'];
 if(b.length>6&&/^GIF8[79]a$/.test(b.toString('ascii',0,6)))return ['gif','image/gif'];
 if(b.length>16&&b.toString('ascii',4,8)==='ftyp'&&['avif','avis'].includes(b.toString('ascii',8,12)))return ['avif','image/avif'];
 throw Error('Unsupported image bytes');
};
const max=6*1024*1024;
async function bytes(res){
 if(!res.ok)throw Error('HTTP '+res.status);
 if(Number(res.headers.get('content-length'))>max)throw Error('Image exceeds 6 MiB');
 const parts=[];let n=0;
 for await(const chunk of res.body){n+=chunk.length;if(n>max)throw Error('Image exceeds 6 MiB');parts.push(Buffer.from(chunk));}
 const b=Buffer.concat(parts); mime(b);return b;
}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const fail=[];const records=[];
async function source(u){
 const a=new URL(u);
 if(a.origin!=='https://restgro.com'||!a.pathname.startsWith('/wp-content/uploads/')||a.username||a.password||a.search||a.hash)throw Error('Unexpected source URL');
 const f=path.join(cache,hash(u)+'.bin');
 let b;
 try{b=await fs.readFile(f);mime(b);if(b.length>max)throw Error('Oversize cache');}catch{
  if(mode==='upload')throw Error('Download/cache missing; run download first');
  for(let i=0;i<3;i++){try{b=await bytes(await fetch(a,{redirect:'error',signal:AbortSignal.timeout(45000)}));break;}catch(e){if(i===2)throw e;await pause(1000*(i+1));}}
  await fs.writeFile(f+'.tmp',b);await fs.rename(f+'.tmp',f);
 }
 const [ext,type]=mime(b);return {u,b,ext,type,sha:hash(b)};
}
let origin,headers;
if(mode==='upload'){
 origin=process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL;
 if(origin?.replace(/\/$/,'')!=='https://iisnwaemlyoqlamayrid.supabase.co')throw Error('Incorrect Supabase project origin');
 origin=origin.replace(/\/$/,'');
 const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!key)throw Error('Set service credential locally');
 headers={apikey:key};
 if(!key.startsWith('sb_secret_')){
  const data=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString());
  if(data.role!=='service_role')throw Error('Service role required');headers.Authorization='Bearer '+key;
 }
}
const objects=new Map();
async function upload(x){
 if(objects.has(x.sha))return objects.get(x.sha);
 const prefix=origin+'/storage/v1/object/public/catalog-media/products/';
 // Existing content-addressed objects may use jpg/jpeg extension; verify exact bytes before reuse.
 const exts=[x.ext,...(x.ext==='jpg'?['jpeg']:[])];
 for(const e of exts){
  const url=prefix+x.sha+'.'+e;
  const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(60000)});
  if(r.ok){if(hash(await bytes(r))!==x.sha)throw Error('Existing SHA object differs; stop');objects.set(x.sha,url);return url;}
  if(![400,404].includes(r.status))throw Error('Storage lookup HTTP '+r.status);
 }
 const obj='products/'+x.sha+'.'+x.ext;
 const target=origin+'/storage/v1/object/catalog-media/'+obj;
 const r=await fetch(target,{method:'POST',headers:{...headers,'Content-Type':x.type,'x-upsert':'false'},body:x.b,redirect:'error',signal:AbortSignal.timeout(60000)});
 if(!r.ok&&r.status!==409)throw Error('Upload HTTP '+r.status);
 const url=prefix+x.sha+'.'+x.ext;
 const check=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(60000)});
 if(hash(await bytes(check))!==x.sha)throw Error('Public verification failed');
 objects.set(x.sha,url);return url;
}
let consecutive=0;
for(let i=0;i<urls.length;i++){
 try{
  const x=await source(urls[i]);const stored=mode==='upload'?await upload(x):null;
  records.push({source:x.u,sha256:x.sha,bytes:x.b.length,stored});consecutive=0;
  console.log(i+1+'/'+urls.length,mode==='upload'?'verified':'downloaded',x.sha.slice(0,12));
 }catch(e){fail.push({source:urls[i],error:e.message});consecutive++;console.error(i+1+'/'+urls.length,e.message);if(consecutive>=3){console.error('Stopped after three consecutive failures.');break;}}
 if(mode==='download')await pause(150);
}
await fs.writeFile(path.join(dir,mode+'-report.json'),JSON.stringify({total:urls.length,successful:records.length,failures:fail,records},null,2));
if(fail.length||records.length!==urls.length){console.error('Incomplete media batch. No gallery SQL generated. Re-run to resume cached downloads.');process.exitCode=1;}
else if(mode==='upload'){
 const lookup=new Map(records.map(x=>[x.source,x.stored]));
 const links=[];
 for(const p of catalog.products){const unique=[...new Set(p.images.map(u=>lookup.get(u)))];unique.forEach((src,i)=>links.push({product:p.key,variant:null,src,alt:p.name,order:i}));}
 for(const v of catalog.variants){const unique=[...new Set(v.images.map(u=>lookup.get(u)))];unique.forEach((src,i)=>links.push({product:v.parent,variant:v.key,existing_key:v.existing_key,sku:v.sku,src,alt:v.name,order:i}));}
 const q=s=>"'"+s.replaceAll("'","''")+"'";
 const sql=`begin;
set local row_security=off;
set local lock_timeout='8s';
set local standard_conforming_strings=on;
lock table public.products,public.product_variants,public.product_images,public.product_variant_images in share row exclusive mode;
create temp table gallery_links on commit drop as
select x->>'product' product_key,x->>'variant' variant_key,x->>'existing_key' existing_key,x->>'sku' sku,x->>'src' src,x->>'alt' alt,(x->>'order')::integer sort_order
from jsonb_array_elements(${q(JSON.stringify(links))}::jsonb) x;
-- All links must point to verified, existing public catalog-media objects, in this project.
do $$ begin
 if not exists(select 1 from storage.buckets where id='catalog-media' and public) or exists(
 select 1 from gallery_links g where not starts_with(g.src,'https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/products/')
 or not exists(select 1 from storage.objects o where o.bucket_id='catalog-media' and o.name=substr(g.src,length('https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/')+1))
 ) then raise exception 'Storage validation failed'; end if;
 if exists(select 1 from gallery_links g left join public.products p on p.key=g.product_key where p.id is null) then raise exception 'Missing product; apply catalog alignment first'; end if;
end $$;
create temp table gallery_products on commit drop as
select p.id,g.src,g.alt,g.sort_order from gallery_links g join public.products p on p.key=g.product_key where g.variant_key is null;
create temp table gallery_variants on commit drop as
select v.id,g.src,g.alt,g.sort_order,g.product_key,g.variant_key from gallery_links g join public.products p on p.key=g.product_key
join public.product_variants v on v.product_id=p.id and (v.key=g.variant_key or v.key=g.existing_key or (g.sku is not null and lower(v.sku)=lower(g.sku))) where g.variant_key is not null;
do $$ begin
 if exists(select 1 from gallery_links g where g.variant_key is not null and (select count(*) from gallery_variants v where v.product_key=g.product_key and v.variant_key=g.variant_key and v.src=g.src)<>1) then raise exception 'Missing or ambiguous variant'; end if;
end $$;
-- Source images first in exported order; preserve extra existing gallery views at the end.
with ranked as (
 select i.id,(select max(g.sort_order)+1 from gallery_products g where g.id=i.product_id)+(row_number() over(partition by i.product_id order by i.sort_order,i.id)-1)::integer rn
 from public.product_images i where exists(select 1 from gallery_products g where g.id=i.product_id) and not exists(select 1 from gallery_products g where g.id=i.product_id and g.src=i.src)
) update public.product_images i set sort_order=r.rn from ranked r where i.id=r.id;
insert into public.product_images(product_id,src,alt,sort_order) select id,src,alt,sort_order from gallery_products
on conflict(product_id,src) do update set sort_order=excluded.sort_order;
with ranked as (
 select i.id,(select max(g.sort_order)+1 from gallery_variants g where g.id=i.variant_id)+(row_number() over(partition by i.variant_id order by i.sort_order,i.id)-1)::integer rn
 from public.product_variant_images i where exists(select 1 from gallery_variants g where g.id=i.variant_id) and not exists(select 1 from gallery_variants g where g.id=i.variant_id and g.src=i.src)
) update public.product_variant_images i set sort_order=r.rn from ranked r where i.id=r.id;
insert into public.product_variant_images(variant_id,src,alt,sort_order) select id,src,alt,sort_order from gallery_variants
on conflict(variant_id,src) do update set sort_order=excluded.sort_order;
select (select count(*) from gallery_products) as product_views,(select count(*) from gallery_variants) as variant_views;
rollback;
`;
 await fs.writeFile(path.join(dir,'02_align_gallery_preview.sql'),sql);
 console.log('Generated 02_align_gallery_preview.sql. Preview and commit manually.');
}
