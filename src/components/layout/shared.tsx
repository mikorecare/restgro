import { existsSync } from "node:fs";
import site from "@/content/site.json";
import { destination } from "@/config/site";

// The extracted project may have full-resolution originals in public/assets.
export function asset(original: string, fallback: string) {
  return original && existsSync("public" + original) ? original : fallback;
}
export const phone = site.phone.href;
export const commerce = process.env.NEXT_PUBLIC_COMMERCE_URL;
export const shop = commerce ? destination("/shop/") : "/#equipment";
export const account = destination("commerce:/my-account/");
const icons = {
  phone: "M5 2 2 4c0 9 9 18 18 18l2-3-5-4-3 2c-3-1-6-4-7-7l2-3z",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0",
  user: "M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21a8 7 0 0 1 16 0zM20 8v6m-3-3h6",
  cart: "M1 2h3l4 14h11l3-10H5M10 20a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M20 20a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0",
  bag: "M4 7h16v15H4zM9 10V5a3 3 0 1 1 6 0v5",
  search: "M17 10A7 7 0 1 1 3 10a7 7 0 1 1 14 0M15 15l7 7",
  arrow: "M3 12h17m-7-7 7 7-7 7",
  mail: "M2 4h20v16H2zM2 5l10 8L22 5",
  pin: "M12 22Q-4 3 12 2q16 1 0 20M14 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  time: "M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 5v7l4 3",
  home: "M1 12 12 2l11 10M5 9v12h5v-7h4v7h5V9",
  page: "M4 3h16v18H4zM8 8h8m-8 4h8m-8 4h5",
  service: "M4 2l5 5-2 2-5-5q-1 8 7 7l10 10 2-2-10-10q1-8-7-7z",
};
export function Icon({ name }: { name: keyof typeof icons }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill={name==="phone"?"currentColor":"none"}><path d={icons[name]} /></svg>;
}
