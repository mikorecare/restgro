import { existsSync } from "node:fs";
import { isCatalogMediaUrl } from "@/lib/catalog-media";
import site from "@/content/site.json";
import { destination } from "@/config/site";

// The extracted project may have full-resolution originals in public/assets.
export function asset(original: string, fallback: string) {
  return original && (isCatalogMediaUrl(original) || existsSync("public" + original)) ? original : fallback;
}
export const phone = site.phone.href;
export const commerce = process.env.NEXT_PUBLIC_COMMERCE_URL;
export const shop = commerce ? destination("/shop/") : "/#equipment";
export const account = destination("commerce:/my-account/");
export { Icon } from "./icons";
