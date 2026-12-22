import index from '@/content/pages/blog.json';
import post0 from "@/content/data/blog/uncategorized_beyond-the-blueprint-why-an-on-site-survey-is-non-negotiable-for-your-food-service-plan.json";
import post1 from "@/content/data/blog/uncategorized_convenience-store-equipment-efficiency-meets-accessibility.json";
import post2 from "@/content/data/blog/uncategorized_cooking-equipment-the-heart-of-every-kitchen.json";
import post3 from "@/content/data/blog/uncategorized_grocery-equipment-smart-tools-for-smarter-operations.json";
import post4 from "@/content/data/blog/uncategorized_how-restgro-helps-you-design-equip-your-restaurant-from-start-to-finish.json";
import post5 from "@/content/data/blog/uncategorized_how-to-choose-the-right-restaurant-equipment-for-your-business.json";
import post6 from "@/content/data/blog/uncategorized_the-benefits-of-buying-used-reconditioned-restaurant-equipment.json";
import post7 from "@/content/data/blog/uncategorized_top-5-mistakes-to-avoid-when-setting-up-a-commercial-kitchen.json";
import post8 from "@/content/data/blog/uncategorized_unlock-clarity-and-convenience-the-power-of-a-phone-consultation.json";
import post9 from "@/content/data/blog/uncategorized_what-is-a-food-service-plan-and-why-does-your-business-need-one.json";
const documents = [post0,post1,post2,post3,post4,post5,post6,post7,post8,post9];
const cards = [
  {
    "slug": "beyond-the-blueprint-why-an-on-site-survey-is-non-negotiable-for-your-food-service-plan",
    "title": "Beyond the Blueprint: Why an On-Site Survey is Non-Negotiable for Your Food Service Plan",
    "image": "https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/blogs/fd2637968f5e6bb74bffd6d2c5650dd0853f1fe002ecf921ba27f6ca58e04431.webp",
    "date": "November 20, 2025",
    "excerpt": "You’ve got a fantastic concept, the numbers look great on the spreadsheet, and the floor plan seems right. But in..."
  },
  {
    "slug": "unlock-clarity-and-convenience-the-power-of-a-phone-consultation",
    "title": "Streamline Your Success: The Essential Food Service Plan Consultation",
    "image": "https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/blogs/2b98378abdff3dc6db3a1b5b3fc085822e7df3493a749c0cee4e18e135f2702f.webp",
    "date": "November 20, 2025",
    "excerpt": "Are you launching a new restaurant concept, scaling up your catering business, or optimizing your current kitchen operations? Food service..."
  },
  {
    "slug": "grocery-equipment-smart-tools-for-smarter-operations",
    "title": "Grocery Equipment: Smart Tools for Smarter Operations",
    "image": "https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/blogs/42f4ad288b0c7c5650cbb7dd3040c9d6475473c7f22fa8e4e5eb275e7cce2050.webp",
    "date": "October 28, 2025",
    "excerpt": "Running a grocery store efficiently is both an art and a science. Beyond great products and friendly service, success comes..."
  },
  {
    "slug": "convenience-store-equipment-efficiency-meets-accessibility",
    "title": "Convenience Store Equipment: Efficiency Meets Accessibility",
    "image": "https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/blogs/c157fe858c75992081471ce7e0e771681c270a563a8e32544b09b1dc8c640bc0.webp",
    "date": null,
    "excerpt": "In today’s fast-paced world, convenience stores are more than just quick stops — they’re essential destinations for customers on the..."
  },
  {
    "slug": "cooking-equipment-the-heart-of-every-kitchen",
    "title": "Cooking Equipment: The Heart of Every Kitchen",
    "image": "https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/blogs/f691cb1ee6ba1f265ca72cef79b825bba63b0e06494abc815f99c4c590289450.webp",
    "date": null,
    "excerpt": "In every successful restaurant or food business, the kitchen is more than just a workspace — it’s the engine that..."
  },
  {
    "slug": "how-restgro-helps-you-design-equip-your-restaurant-from-start-to-finish",
    "title": "How RestGro Helps You Design & Equip Your Restaurant from Start to Finish",
    "image": "https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/blogs/1060bc44db2b587205fdef78300ce7c660860e9f222333b29dd2a608c7489428.webp",
    "date": "September 8, 2025",
    "excerpt": "When opening or upgrading a restaurant or grocery store, one of the biggest challenges is figuring out how to design..."
  },
  {
    "slug": "top-5-mistakes-to-avoid-when-setting-up-a-commercial-kitchen",
    "title": "Top 5 Mistakes to Avoid When Setting Up a Commercial Kitchen",
    "image": "https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/blogs/90241722facd2ebe1336828a475f83d861e80b1c2e9ef955f91377f3ad884dde.webp",
    "date": null,
    "excerpt": null
  },
  {
    "slug": "what-is-a-food-service-plan-and-why-does-your-business-need-one",
    "title": "What Is a Food Service Plan and Why Does Your Business Need One?",
    "image": "https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/blogs/383c925087435e8679f4d9222604d64effd68e85ff2bd4d08cfcded9ab9f9474.webp",
    "date": null,
    "excerpt": null
  },
  {
    "slug": "the-benefits-of-buying-used-reconditioned-restaurant-equipment",
    "title": "The Benefits of Buying Used & Reconditioned Restaurant Equipment",
    "image": "https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/blogs/085b6b4574a31a1cfa37e6b94b5bc8e707d910f798f6c56168ec60ee30e9d079.webp",
    "date": null,
    "excerpt": null
  }
];
export const blogSeo = index.seo;
export const posts = cards.flatMap(card => {
 const doc = documents.find(d => d.slug === `/uncategorized/${card.slug}/` && d.status === 'published');
 if (!doc) return [];
 const items = doc.sections.filter(s=>s.isVisible).sort((a,b)=>a.sortOrder-b.sortOrder).flatMap(s=>s.items);
 const intro = items.find(i=>i.type==='p')?.text || '';
 return [{...card, excerpt:card.excerpt || (intro.length>150 ? intro.slice(0,150).trimEnd()+'…' : intro), items, description:intro.slice(0,155), legacy:doc.slug}];
});
export type Post = (typeof posts)[number];
export const findPost = (slug:string) => posts.find(p=>p.slug===slug);
