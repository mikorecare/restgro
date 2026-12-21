import { z } from "zod";
import fs from "node:fs";
import { isCatalogMediaUrl } from "@/lib/catalog-media";
import settings from "@/content/site.json";
const text = z.string().min(1);
const asset = text.refine((p) => isCatalogMediaUrl(p) || (/^\/assets\/[\w.-]+$/.test(p) && fs.existsSync("public" + p)));
const image = z.object({ src: asset, alt: z.string() });
const href = text.regex(
  /^(?:\/(?!\/)|https?:\/\/|mailto:|tel:|commerce:\/)[^\\\s]*$/,
);
const link = z.object({ text, href });
const links = link.array();
const site = z.object({
  logo: image,
  mascot: image,
  nav: links.min(3),
  social: links,
  account: links,
  services: links,
  footer: links,
  phone: link,
  call: text,
  copyright: z.string(),
  fields: text.array().length(3),
});
const item = z.discriminatedUnion("type", [
  z.object({ type: z.literal("image"), image, href: href.optional() }),
  link.extend({ type: z.literal("link") }),
  z.object({ type: z.literal("faq"), text, answer: text }),
  z.object({ type: z.enum(["p", "h1", "h2", "h3", "h4", "h5", "h6"]), text }),
]);
const section = z.object({
  id: text,
  type: z.enum([
    "hero",
    "gallery",
    "content",
    "testimonials",
    "partners",
    "business",
  ]),
  sortOrder: z.number().int(),
  isVisible: z.boolean(),
  items: item.array().min(1),
});
const page = z.object({
  id: text,
  slug: text.regex(/^\/(?:[\w-]+\/)*$/),
  kind: text,
  status: z.enum(["published", "draft"]),
  seo: z.object({
    title: text,
    description: z.string(),
    image: asset.optional(),
    canonical: z.url(),
  }),
  sections: section.array().min(1),
});
export const dedicatedPaths = [
  "/",
  "/about-us/",
  "/shop/",
  "/services/",
  "/services/phone-consultation/",
  "/services/service-plans-autocad-drawings/",
  "/services/equipment-estimate-quotation/",
  "/services/on-site-survey-services/",
  "/services/delivery-service/",
] as const;
export type Page = z.infer<typeof page>;
export type Site = z.infer<typeof site>;
export type Section = z.infer<typeof section>;
export interface ContentProvider {
  getPages(): Promise<Page[]>;
  getSiteSettings(): Promise<Site>;
}
const pageDirectories = [
  "src/content/pages",
  "src/content/data/services",
  "src/content/data/blog",
  "src/content/data/jobs",
  "src/content/data/vendors"
];
class LocalJsonContentProvider implements ContentProvider {
  async getSiteSettings() {
    return site.parse(settings);
  }

  async getPages() {
    const ids = new Set<string>();

    const pages = pageDirectories
      .flatMap((dir) =>
        fs.readdirSync(dir)
          .filter((f) => f.endsWith(".json") && f !== "about-us.json")
          .map((f) => ({ file: dir + "/" + f, name: f })),
      )
      .sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
      .map(({ file }) => {
        const p = page.parse(JSON.parse(fs.readFileSync(file, "utf8")));

        for (const id of [
          p.id,
          p.slug,
          ...p.sections.map((s) => s.id),
        ]) {
          if (ids.has(id)) throw Error("Duplicate " + id);
          ids.add(id);
        }

        p.sections = p.sections
          .filter((s) => s.isVisible)
          .sort((a, b) => a.sortOrder - b.sortOrder);

        return p;
      })
      .filter((p) => p.status === "published");

    const paths = new Set<string>([
      ...dedicatedPaths,
      ...pages.map((p) => p.slug),
    ]);

    const site = await this.getSiteSettings();

    for (const l of [
      ...site.nav,
      ...site.services,
      ...site.footer,
      ...pages.flatMap((p) =>
        p.sections.flatMap((s) => s.items),
      ),
    ]) {
      if (
        "href" in l &&
        l.href?.startsWith("/") &&
        !paths.has(l.href)
      ) {
        throw Error("Unknown " + l.href);
      }
    }

    return pages;
  }
}

const provider: ContentProvider = new LocalJsonContentProvider();
export const getPages = () => provider.getPages();
export const getSiteSettings = () => provider.getSiteSettings();
export const getPage = async (slug: string) =>
  (await getPages()).find((p) => p.slug === slug);
export const getNavigation = async () => (await getSiteSettings()).nav;
export const getFooter = async () => (await getSiteSettings()).footer;
export const getServices = async () =>
  (await getPages()).filter((p) => p.slug.startsWith("/services/"));
export const getArticles = async () =>
  (await getPages()).filter((p) => p.kind === "post");
export const getIndustries = async () =>
  (await getPages()).filter((p) =>
    ["restaurant", "grocery-equipment", "convenience-store"].includes(p.id),
  );
export const getFAQs = async () =>
  (await getPage("/frequently-asked-questions/"))?.sections.flatMap((s) =>
    s.items.filter((i) => i.type === "faq"),
  );

export const getServiceBySlug = async (slug: string) =>
  (await getServices()).find((p) => p.slug === slug);
export const getArticleBySlug = async (slug: string) =>
  (await getArticles()).find((p) => p.slug === slug);
export const getTestimonials = async () => (await import("@/content/data/testimonials.json")).default;
export const getEquipmentCategories = async () =>
  (await getPage("/restaurant/"))?.sections.flatMap((s) =>
    s.items.filter((i) => i.type === "link"),
  );
