'use client';
import {useEffect,useRef,useState} from 'react';
import {BlogCard} from './BlogCard';
import type {Post} from './data';
type Card = Pick<Post,'slug'|'title'|'image'|'date'|'excerpt'>;
export function BlogGrid({posts}:{posts:Card[]}) {
 const [query,setQuery]=useState(''); const [page,setPage]=useState(1); const root=useRef<HTMLDivElement>(null);
 const filtered=posts.filter(p=>(p.title+' '+p.excerpt).toLowerCase().includes(query.trim().toLowerCase()));
 const pages=Math.max(1,Math.ceil(filtered.length/9)); const visible=filtered.slice((page-1)*9,page*9);
 useEffect(()=>{if(!root.current || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches)return; const observer=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('rg-blog-visible');observer.unobserve(e.target);}});},{threshold:.08}); const cards=root.current.querySelectorAll('.rg-blog-card');cards.forEach(c=>{if(c.getBoundingClientRect().top>innerHeight){c.classList.add('rg-blog-reveal');observer.observe(c);}});return()=>{observer.disconnect();cards.forEach(c=>c.classList.remove('rg-blog-reveal'));};},[query,page]);
 return <div ref={root}><div className="rg-blog-grid">{visible.map(p=><BlogCard key={p.slug} post={p}/>)}</div>{!visible.length&&<p role="status">No matching articles.</p>}<div className="rg-blog-tools"><label>Search articles <input type="search" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}} placeholder="Search RestGro Insights"/></label>{pages>1&&<nav aria-label="Blog pages">{Array.from({length:pages},(_,i)=><button key={i} aria-current={page===i+1?'page':undefined} onClick={()=>setPage(i+1)}>{i+1}</button>)}</nav>}</div></div>;
}
