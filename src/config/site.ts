const base = process.env.NEXT_PUBLIC_COMMERCE_URL?.replace(/\/+$/, "");
export const commerce = {
  shop: "/shop/",
  products: "/products/",
  category: "/product-category/",
  detail: "/product/",
  account: "/my-account/",
  cart: "/cart/",
  checkout: "/checkout/",
};
export function destination(path: string) {
  if (path === "/shop/") return "/shop/";
  if (!path.startsWith("commerce:")) return path;
  return base && /^https?:\/\//.test(base)
    ? base + path.slice(9)
    : "/contact-us/";
}
export const origin = "https://restgro.com";
export const production = process.env.NEXT_PUBLIC_INDEX === "true";

export const homePath = "/";
