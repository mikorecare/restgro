import type { Page, Section } from "@/lib/content";
export type Item = Section["items"][number];
export const heroImages: Record<string, string> = {
    "services_phone-consultation": "/assets/44f3e9e8398e68-phone-consultation-1.webp",
    "services_service-plans-autocad-drawings": "/assets/e55a1ceba83741-food-service-plan.webp",
    "services_equipment-estimate-quotation": "https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/services/0236fe5a067b4060c092f1b3a6c7d519fe2c1de24d41414be56eed96b33ed6c2.webp",
    "services_on-site-survey-services": "/assets/5472140e012e5e-site-survey.webp",
    "services_delivery-service": "/assets/7f25643dfa467e-delivery.webp",
};
export function isServicePage(p: Page) { return Object.prototype.hasOwnProperty.call(heroImages, p.id); }
export function heading(s: Section | undefined) { const item = s?.items.find(i => i.type === "h2" || i.type === "h1"); return item && "text" in item ? item.text : ""; }
export function cards(s: Section) { const result: {
    title: string;
    description: string[];
}[] = []; for (const i of s.items) {
    if (i.type === "h3")
        result.push({ title: i.text, description: [] });
    else if (i.type === "p" && result.length)
        result[result.length - 1].description.push(i.text);
} return result; }
