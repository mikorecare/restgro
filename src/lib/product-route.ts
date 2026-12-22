import keys from "@/config/product-route-keys.json";
const exportedKeys = new Set(keys);
export const productRouteKeys = keys;
export function productHref(key: string) {
  return exportedKeys.has(key)
    ? "/product/" + encodeURIComponent(key) + "/"
    : "/product/?key=" + encodeURIComponent(key);
}
