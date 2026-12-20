'use client';
import { useState, useRef } from 'react';
import Image from 'next/image';
import source from '@/content/pages/used-furniture-accessories.json';
import catalog from './catalog.json';
import { ProductSection } from './ProductSection';
import type { Product } from './types';
const items = source.sections.find(s=>s.type==='gallery')?.items ?? [];
const knownPrices: Record<string,string> = {
 'commerce:/product/green-epoxy-5-shelf-wire-shelving-units-for-sale/':'$99.00 – $229.00',
 'commerce:/product/single-red-booth-48x47-for-sale/':'$459.00',
 'commerce:/product/double-yellow-booth-48x47-for-sale/':'$759.00',
 'commerce:/product/single-yellow-booth-48x47-for-sale/':'$459.00',
 'commerce:/product/30x48-gray-slatted-outdoor-table-for-sale/':'$379.00',
};
const products: Product[] = items.flatMap((item,i)=>{
 if(item.type!=='image' || !item.image || !item.href) return [];
 const next = items.slice(i+1); const end = next.findIndex(x=>x.type==='image');
 const links = next.slice(0,end<0?next.length:end);
 const title = links.find(x=>x.type==='link' && x.href===item.href)?.text ?? items.find(x=>x.type==='link' && x.href===item.href)?.text ?? item.image.alt;
 const existing = catalog.find(p=>p.image===item.image?.src);
 return [{id:i,group:'furniture',image:item.image.src,name:title,category:links.find(x=>x.type==='link' && x.href?.startsWith('commerce:/product-category/'))?.text ?? existing?.category ?? 'Furniture & Accessories',price:knownPrices[item.href] ?? existing?.price ?? 'Request pricing',sold:existing?.sold ?? false}];
});
export default function UsedFurniturePage(){
 const [query,setQuery]=useState(''); const [preview,setPreview]=useState<Product|null>(null); const dialog=useRef<HTMLDialogElement>(null); const results=useRef<HTMLDivElement>(null);
 const matches=products.filter(p=>`${p.name} ${p.category}`.toLowerCase().includes(query.trim().toLowerCase()));
 function open(p:Product){setPreview(p);dialog.current?.showModal();}
 return <main className="rg-shop rg-used-furniture"><section className="rg-furniture-hero"><h1>Used and Reconditioned<br/>Furniture/Accessories</h1><p>Give your space a fresh look with professional-grade furniture and accessories that are built to last. Every piece is inspected for structural stability and deep-cleaned, providing a high-end atmosphere for your guests at a fraction of the cost of new.</p><form role="search" onSubmit={e=>{e.preventDefault();results.current?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" aria-label="Search for products" placeholder="Search for products..." value={query} onChange={e=>setQuery(e.target.value)}/></form></section><div ref={results} className="rg-shop-results"><p className="rg-furniture-count" aria-live="polite">{query.trim()?`${matches.length} matching products`:''}</p>{matches.length?<ProductSection title="Top" accent="Products" products={matches} onPreview={open}/>:<p className="rg-furniture-empty">No matching products. <button onClick={()=>setQuery('')}>Clear search</button></p>}</div><dialog ref={dialog} className="rg-shop-dialog" aria-label="Product preview" onClose={()=>setPreview(null)} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}>{preview&&<><button className="rg-shop-close" onClick={()=>dialog.current?.close()} aria-label="Close preview">×</button><Image src={preview.image} alt={preview.name} width={420} height={320}/><h2>{preview.name}</h2><p>{preview.price}{preview.sold?' · Sold':''}</p><a className="rg-shop-btn" href={`/contact-us/?product=${encodeURIComponent(preview.name)}`}>Inquire about this product</a></>}</dialog></main>;
}
