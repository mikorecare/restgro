import content from "@/content/pages/vendor.json";

type Item = { type: string; text?: string; image?: { src: string; alt: string }; href?: string };
const items = (index: number): Item[] => content.sections[index].items;
const text = (index: number, type: string) => items(index).find(item => item.type === type)?.text ?? "";
export const vendorContent = {
  title: text(0, "h1"), description: text(0, "p"),
  intro: text(1, "p"), ctaTitle: text(2, "h2"), ctaText: text(2, "p"),
  ctaLink: items(2).find(item => item.type === "link"),
};
