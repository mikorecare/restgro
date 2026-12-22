import { publicRows } from "./public-api";
export function live(section: string) {
  return (process.env.NEXT_PUBLIC_CMS_SECTIONS ?? "")
    .split(",")
    .map((s) => s.trim())
    .includes(section);
}
const published = {
  publication_status: "eq.published",
  order: "sort_order.asc,id.asc",
};
export const loadTeam = () =>
  publicRows<{
    id: string;
    name: string;
    position: string;
    bio: string | null;
    photo_src: string | null;
  }>("team_members", {
    ...published,
    select: "id,name,position,bio,photo_src",
  });
export const loadReviews = () =>
  publicRows<{
    id: string;
    title: string;
    quote: string;
    author_name: string;
    location_label: string;
    portrait_src: string;
    fallback_src: string;
  }>("testimonials", {
    ...published,
    select:
      "id,title,quote,author_name,location_label,portrait_src,fallback_src",
  });
export const loadJobs = () =>
  publicRows<{
    key: string;
    title: string;
    employment_type: string;
    location_label: string;
    description: string;
    qualifications: string[];
    image_src: string;
  }>("job_listings", {
    ...published,
    select:
      "key,title,employment_type,location_label,description,qualifications,image_src",
    order: "title.asc,id.asc",
  });
export const loadPosts = () =>
  publicRows<{
    key: string;
    title: string;
    image_src: string;
    published_at: string;
    excerpt: string;
    rich_html: string;
    article_body: unknown[];
  }>("blog_posts", {
    ...published,
    select: "key,title,image_src,published_at,excerpt,rich_html,article_body",
    order: "published_at.desc,id.asc",
  });
