"use client";
import { useState, useRef } from "react";
import Image from "next/image";
import catalog from "./catalog.json";
import data from "./collections.json";
import { ProductSection } from "./ProductSection";
import { Collections } from "./Collections";
import type { Product } from "./types";
export default function ShopPage() {
 const [query,setQuery]=useState(""); const [group,setGroup]=useState(""); const [preview,setPreview]=useState<Product|null>(null); const dialog=useRef<HTMLDialogElement>(null); const results=useRef<HTMLDivElement>(null);
 const filtering=!!(query.trim()||group); const matches=catalog.filter(p=>(!group||p.group===group)&&`${p.name} ${p.category}`.toLowerCase().includes(query.trim().toLowerCase()));
 function filter(value:string, collection="") {setQuery(value);setGroup(collection);requestAnimationFrame(()=>results.current?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));}
 function open(p:Product){setPreview(p);dialog.current?.showModal();}
 const section=(g:string,title:string,accent:string,muted=false,all=false)=><ProductSection title={title} accent={accent} products={catalog.filter(p=>p.group===g)} onPreview={open} muted={muted} onAll={all?()=>filter('',g):undefined}/>;
 return <main className="rg-shop"><section className="rg-shop-hero" style={{backgroundImage:`linear-gradient(#0009,#0009),url('${data.hero}')`}}><h1>Shop</h1><form role="search" onSubmit={e=>{e.preventDefault();filter(query);}}><span aria-hidden="true">⌕</span><input aria-label="Search for products" placeholder="Search for products..." value={query} onChange={e=>{setQuery(e.target.value);setGroup('');}}/></form></section><div ref={results} className="rg-shop-results">{filtering?<><div className="rg-shop-wide rg-shop-filter"><p>{matches.length} products in this preview catalog</p><button onClick={()=>{setQuery('');setGroup('');}}>Clear filters</button></div>{matches.length?<ProductSection title="Search" accent="Results" products={matches} onPreview={open}/>:<p className="rg-shop-wide">No matching products in this catalog. <a href="/contact-us/">Contact us</a> for more inventory.</p>}</>:<>{section('equipment','Used and Reconditioned','Equipment',false,true)}{section('furniture','Used and Reconditioned','Furniture/Accessories',true,true)}<Collections onFilter={filter}/>{section('featured','Featured','Products')}{section('new','New','Equipment',true)}</>}</div><dialog ref={dialog} className="rg-shop-dialog" onClose={()=>setPreview(null)}>{preview&&<><button className="rg-shop-close" onClick={()=>dialog.current?.close()} aria-label="Close preview">×</button><Image src={preview.image} alt={preview.name} width={420} height={320}/><h2>{preview.name}</h2><p>{preview.price}{preview.sold?' · Sold':''}</p><a className="rg-shop-btn" href={`/contact-us/?product=${encodeURIComponent(preview.name)}`}>Inquire about this product</a></>}</dialog></main>;
}
