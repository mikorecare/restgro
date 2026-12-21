import { publicRows } from "./public-api";
import { isCatalogMediaUrl } from "@/lib/catalog-media";

type Taxonomy = { key: string; name: string };
type Photo = { src: string; alt: string; sort_order: number };
type Placement = { placement: string; sort_order: number };
type ProductPlacement = Placement & { image_src: string | null; fallback_src: string | null };
type BrandPlacement = Placement & { logo_src: string };
type ProductRow = {
  id: string; key: string; name: string; catalog_group: "equipment" | "furniture" | "new";
  price_min_cents: number | null; price_max_cents: number | null; price_verified: boolean; currency: string;
  product_types: Taxonomy | null; product_statuses: Taxonomy | null; brands: Taxonomy | null;
  product_images: Photo[]; product_placements: ProductPlacement[];
  product_category_assignments: { product_categories: Taxonomy | null }[];
  product_tag_assignments: { product_tags: Taxonomy | null }[];
};
type BrandRow = { id: string; key: string; name: string; brand_logos: Photo[]; brand_placements: BrandPlacement[] };
type CategoryRow = Taxonomy & { id: string; cover_image: string | null };
export type Product = {
  id: string; key: string; group: string; image: string | null; name: string; category: string; price: string;
  sold: boolean; brandKey: string | null; searchText: string; categoryKeys: string[]; placements: ProductPlacement[];
};
export type Brand = { id: string; key: string; name: string; image: string | null; placements: BrandPlacement[]; logos: Photo[] };
export type Category = CategoryRow;
export function media(src?: string | null) { return src && isCatalogMediaUrl(src) ? src : null; }
const sorted = <T extends {sort_order: number}>(rows: T[]) => [...rows].sort((a,b)=>a.sort_order-b.sort_order);
function price(row: ProductRow) {
  if (!row.price_verified || row.price_min_cents == null || row.price_max_cents == null) return "Request pricing";
  const format = new Intl.NumberFormat("en-US", { style: "currency", currency: row.currency });
  const min = format.format(row.price_min_cents / 100);
  return row.price_min_cents === row.price_max_cents ? min : min + " – " + format.format(row.price_max_cents / 100);
}
export function toProduct(row: ProductRow): Product {
  const categories = row.product_category_assignments.flatMap(x=>x.product_categories ? [x.product_categories] : []);
  const tags = row.product_tag_assignments.flatMap(x=>x.product_tags ? [x.product_tags.name] : []);
  return {
    id: row.id, key: row.key, group: row.catalog_group, name: row.name,
    category: categories.map(x=>x.name).join(" · "), categoryKeys: categories.map(x=>x.key),
    image: sorted(row.product_images).map(x=>media(x.src)).find(Boolean) ?? null,
    price: price(row), brandKey: row.brands?.key??null, sold: row.product_statuses?.key === "sold",
    searchText: [row.name, row.brands?.name, row.product_types?.name, row.product_statuses?.name, ...categories.map(x=>x.name), ...tags].filter(Boolean).join(" ").toLowerCase(),
    placements: row.product_placements,
  };
}
export function placedProducts(products: Product[], placement: string) {
  return products.flatMap(product => {
    const p = product.placements.find(x=>x.placement===placement);
    return p ? [{ product: {...product, image: media(p.image_src) ?? product.image ?? media(p.fallback_src)}, sort_order:p.sort_order }] : [];
  }).sort((a,b)=>a.sort_order-b.sort_order).map(x=>x.product);
}
export async function loadProducts() {
  const rows = await publicRows<ProductRow>("products", {
    select: "id,key,name,catalog_group,price_min_cents,price_max_cents,price_verified,currency,product_types(key,name),product_statuses(key,name),brands(key,name),product_images(src,alt,sort_order),product_placements(placement,sort_order,image_src,fallback_src),product_category_assignments(product_categories(key,name)),product_tag_assignments(product_tags(key,name))",
    publication_status: "eq.published", order: "name.asc,id.asc",
  });
  return rows.map(toProduct);
}
export async function loadBrands(): Promise<Brand[]> {
  const rows = await publicRows<BrandRow>("brands", {select:"id,key,name,brand_logos(src,alt,sort_order),brand_placements(placement,sort_order,logo_src)",publication_status:"eq.published",order:"name.asc,id.asc"});
  return rows.map(b=>({id:b.id,key:b.key,name:b.name,placements:b.brand_placements,logos:b.brand_logos,image:sorted(b.brand_logos).map(l=>media(l.src)).find(Boolean)??null}));
}
export function placedBrands(brands: Brand[], placement: string, includeUnplaced = false) {
  return brands.flatMap(b=>{
    const p=b.placements.find(x=>x.placement===placement);
    return p || includeUnplaced ? [{...b,image:media(p?.logo_src)??b.image,sort_order:p?.sort_order??Number.MAX_SAFE_INTEGER}] : [];
  }).sort((a,b)=>a.sort_order-b.sort_order || a.name.localeCompare(b.name));
}
export async function loadCategories() {
  const rows = await publicRows<CategoryRow>("product_categories",{select:"id,key,name,cover_image",is_active:"eq.true",order:"name.asc,id.asc"});
  return rows.map(c=>({...c,cover_image:media(c.cover_image)}));
}
