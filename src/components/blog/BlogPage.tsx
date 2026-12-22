import {live} from "@/lib/supabase/sections";
import {LiveBlog} from "./LiveBlog";
import {posts} from './data';
import {BlogGrid} from './BlogGrid';
import {MarketingSections} from '@/components/layout/Marketing';
export function BlogPage(){return <main className="rg-blog"><section className="rg-blog-hero"><h1>Rest<span>Gro</span> Insights</h1><p>Expert advice on restaurant design, equipment, and efficiency.</p></section><section className="rg-blog-list"><h2>Expert Tips for Restaurant Outfitting and Commercial Kitchen Design</h2>{live("blogs")?<LiveBlog/>:<BlogGrid posts={posts.map(({slug,title,image,date,excerpt})=>({slug,title,image,date,excerpt}))}/>}</section><MarketingSections/></main>}
