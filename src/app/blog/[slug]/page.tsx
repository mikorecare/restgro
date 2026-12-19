import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {findPost,posts} from '@/components/blog/data';
import {BlogArticle} from '@/components/blog/BlogArticle';
import '../blog.css';
type Props={params:Promise<{slug:string}>};
export function generateStaticParams(){return posts.map(p=>({slug:p.slug}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{const p=findPost((await params).slug);if(!p)notFound();return {title:p.title+' | RestGro',description:p.description,alternates:{canonical:`https://restgro.com/blog/${p.slug}/`},openGraph:{type:'article',title:p.title,description:p.description,images:[p.image]}};}
export default async function Page({params}:Props){const p=findPost((await params).slug);if(!p)notFound();return <BlogArticle post={p}/>;}
