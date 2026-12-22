import {live} from "@/lib/supabase/sections";
import Image from 'next/image';
import Link from 'next/link';
import type {Post} from './data';
export function BlogCard({post}:{post:Pick<Post,'slug'|'title'|'image'|'date'|'excerpt'>}) {
 const href=live("blogs")?"/blog/?post="+encodeURIComponent(post.slug):`/blog/${post.slug}/`;
 return <article className="rg-blog-card"><Link prefetch={false} href={href} className="rg-blog-photo" tabIndex={-1} aria-hidden="true">{post.image&&<Image src={post.image} alt="" fill sizes="(max-width: 640px) 92vw, (max-width: 1000px) 45vw, 420px" />}</Link><div className="rg-blog-copy"><h3><Link prefetch={false} href={href}>{post.title}</Link></h3>{post.date && <p className="rg-blog-meta">{post.date}{!live("blogs")&&" | by rporquiado"}</p>}<p>{post.excerpt}</p><Link prefetch={false} className="rg-blog-more" href={href} aria-label={`Read more: ${post.title}`}>Read More →</Link></div></article>;
}
