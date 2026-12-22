"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { z } from "zod";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { loadPosts } from "@/lib/supabase/sections";
import { DataStatus } from "../data/DataStatus";
import { picture, RichContent, safeHref } from "../data/RichContent";
import { BlogGrid } from "./BlogGrid";
const item = z.object({
  type: z.string(),
  text: z.string().optional(),
  answer: z.string().optional(),
  href: z.string().optional(),
  image: z.object({ src: z.string(), alt: z.string().nullish() }).optional(),
});
function legacy(block: unknown, i: number) {
  const result = item.safeParse(block);
  if (!result.success) return null;
  const b = result.data;
  if (b.type === "h1") return null;
  if (b.type === "faq")
    return (
      <details key={i}>
        <summary>{b.text}</summary>
        <p>{b.answer}</p>
      </details>
    );
  if (b.type === "image" && b.image && picture(b.image.src))
    return (
      <Image
        unoptimized
        width={1000}
        height={600}
        key={i}
        alt={b.image.alt ?? ""}
        src={picture(b.image.src)}
      />
    );
  if (b.type === "link" && b.href && safeHref(b.href))
    return (
      <p key={i}>
        <a href={b.href}>{b.text}</a>
      </p>
    );
  const Tag = /^h[2-6]$/.test(b.type) ? (b.type as "h2") : "p";
  return <Tag key={i}>{b.text}</Tag>;
}
export function LiveBlog({ slug }: { slug?: string }) {
  return (
    <Suspense fallback={<p>Loading posts…</p>}>
      <BlogContent slug={slug} />
    </Suspense>
  );
}
function BlogContent({ slug }: { slug?: string }) {
  const search = useSearchParams();
  const { state, retry } = usePublicData(loadPosts);
  if (state.status !== "ready")
    return <DataStatus label="blog" retry={retry} status={state.status} />;
  const selected = slug ?? search.get("post");
  if (!selected)
    return (
      <BlogGrid
        posts={state.data.map((p) => ({
          slug: p.key,
          title: p.title,
          image: picture(p.image_src),
          date: new Date(p.published_at).toLocaleDateString(),
          excerpt: p.excerpt ?? "",
        }))}
      />
    );
  const post = state.data.find((x) => x.key === selected);
  return (
    <article className="rg-blog-article">
      <Link prefetch={false} className="rg-blog-more" href="/blog/">
        Back to RestGro Insights
      </Link>
      {!post ? (
        <p>Article unavailable.</p>
      ) : (
        <>
          <h1>{post.title}</h1>
          <time dateTime={post.published_at}>
            {new Date(post.published_at).toLocaleDateString()}
          </time>
          {post.rich_html ? (
            <RichContent html={post.rich_html} />
          ) : (
            post.article_body.map(legacy)
          )}
        </>
      )}
    </article>
  );
}
