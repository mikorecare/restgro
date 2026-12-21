import catalogMedia from "@/config/catalog-media.json";

export function isCatalogMediaUrl(src: string): boolean {
  try {
    const url = new URL(src);
    return url.origin === catalogMedia.origin && url.pathname.startsWith(catalogMedia.pathname) && !url.search && !url.hash && !url.username && !url.password;
  } catch { return false; }
}
