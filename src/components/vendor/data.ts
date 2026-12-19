import content from "@/content/pages/vendor.json";

type Vendor = { src: string; alt: string; href?: string };
type Item = { type: string; text?: string; image?: { src: string; alt: string }; href?: string };
const items = (index: number): Item[] => content.sections[index].items;
const text = (index: number, type: string) => items(index).find(item => item.type === type)?.text ?? "";
export const vendorContent = {
  title: text(0, "h1"), description: text(0, "p"),
  intro: text(1, "p"), ctaTitle: text(2, "h2"), ctaText: text(2, "p"),
  ctaLink: items(2).find(item => item.type === "link"),
};
export const vendors: Vendor[] = [
  ...items(1).flatMap(item => item.image ? [{ ...item.image, href: item.href }] : []),
  { src: "/assets/fe3f3d7bc4b2ab-american-panel.webp", alt: "American Panel" },
  { src: "/assets/e7d89e8c402e7a-alto-shaam.webp", alt: "Alto-Shaam" },
  { src: "/assets/cd058c42b9eda0-advance-tabco.webp", alt: "Advance Tabco" },
  { src: "/assets/3f1e51f4254d84-Reverse-Businessman-Coolio-with-Shadow-240x300.webp", alt: "RestGro Coolio mascot" },
];
