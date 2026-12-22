import productPublicSelect from "@/config/product-public-select.json";
import { publicRows } from "./public-api";
import { isCatalogMediaUrl } from "@/lib/catalog-media";

type Taxonomy = { key: string; name: string };
export type Photo = { src: string; alt: string; sort_order: number };
type Placement = { placement: string; sort_order: number };
type ProductPlacement = Placement & {
  image_src: string | null;
  fallback_src: string | null;
};
type BrandPlacement = Placement & { logo_src: string };
export type Specification = { name: string; value: string; sort_order: number };
export type Variant = {
  id: string;
  key: string;
  name: string;
  sku: string | null;
  description: string | null;
  price_cents: number | null;
  price_verified: boolean;
  availability: string;
  is_active: boolean;
  sort_order: number;
};
export type ProductRow = {
  seo_title?: string | null;
  seo_description?: string | null;
  product_variants?: Variant[];
  product_specifications?: Specification[];
  sku?: string | null;
  rich_html?: string | null;
  description_paragraphs?: string[];
  id: string;
  key: string;
  name: string;
  catalog_group: "equipment" | "furniture" | "new";
  price_min_cents: number | null;
  price_max_cents: number | null;
  price_verified: boolean;
  currency: string;
  product_types: Taxonomy | null;
  product_statuses: Taxonomy | null;
  brands: Taxonomy | null;
  product_images: Photo[];
  product_placements: ProductPlacement[];
  product_category_assignments: { product_categories: Taxonomy | null }[];
  product_tag_assignments: { product_tags: Taxonomy | null }[];
};
type BrandRow = {
  id: string;
  key: string;
  name: string;
  brand_logos: Photo[];
  brand_placements: BrandPlacement[];
};
type CategoryRow = Taxonomy & { id: string; cover_image: string | null };
export type Product = {
  seoTitle?: string | null;
  seoDescription?: string | null;
  variants?: Variant[];
  priceMinCents?: number | null;
  priceMaxCents?: number | null;
  priceVerified?: boolean;
  currency?: string;
  gallery: Photo[];
  specifications: Specification[];
  brandName: string | null;
  statusKey: string | null;
  sku: string | null;
  richHTML?: string | null;
  paragraphs?: string[];
  id: string;
  key: string;
  group: string;
  image: string | null;
  name: string;
  category: string;
  price: string;
  sold: boolean;
  brandKey: string | null;
  searchText: string;
  categoryKeys: string[];
  placements: ProductPlacement[];
};
export type Brand = {
  id: string;
  key: string;
  name: string;
  image: string | null;
  placements: BrandPlacement[];
  logos: Photo[];
};
export type Category = CategoryRow;
export function media(src?: string | null) {
  return src && isCatalogMediaUrl(src) ? src : null;
}
const sorted = <T extends { sort_order: number }>(rows: T[]) =>
  [...rows].sort((a, b) => a.sort_order - b.sort_order);
function price(row: ProductRow) {
  if (
    !row.price_verified ||
    row.price_min_cents == null ||
    row.price_max_cents == null
  )
    return "Request pricing";
  const format = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: row.currency,
  });
  const min = format.format(row.price_min_cents / 100);
  return row.price_min_cents === row.price_max_cents
    ? min
    : min + " – " + format.format(row.price_max_cents / 100);
}
export function toProduct(row: ProductRow): Product {
  const categories = row.product_category_assignments.flatMap((x) =>
    x.product_categories ? [x.product_categories] : [],
  );
  const tags = row.product_tag_assignments.flatMap((x) =>
    x.product_tags ? [x.product_tags.name] : [],
  );
  const gallery = sorted(row.product_images).filter((x) => media(x.src));
  return {
    gallery,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    variants: sorted(row.product_variants ?? []).filter((v) => v.is_active),
    priceMinCents: row.price_min_cents,
    priceMaxCents: row.price_max_cents,
    priceVerified: row.price_verified,
    currency: row.currency,
    specifications: sorted(row.product_specifications ?? []),
    brandName: row.brands?.name ?? null,
    sku: row.sku ?? null,
    statusKey: row.product_statuses?.key ?? null,
    richHTML: row.rich_html,
    paragraphs: row.description_paragraphs,
    id: row.id,
    key: row.key,
    group: row.catalog_group,
    name: row.name,
    category: categories.map((x) => x.name).join(" · "),
    categoryKeys: categories.map((x) => x.key),
    image: gallery[0]?.src ?? null,
    price: price(row),
    brandKey: row.brands?.key ?? null,
    sold: row.product_statuses?.key === "sold",
    searchText: [
      row.name,
      row.brands?.name,
      row.product_types?.name,
      row.product_statuses?.name,
      ...categories.map((x) => x.name),
      ...tags,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
    placements: row.product_placements,
  };
}
export function placedProducts(products: Product[], placement: string) {
  return products
    .flatMap((product) => {
      const p = product.placements.find((x) => x.placement === placement);
      return p
        ? [
            {
              product: {
                ...product,
                image:
                  media(p.image_src) ?? product.image ?? media(p.fallback_src),
              },
              sort_order: p.sort_order,
            },
          ]
        : [];
    })
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((x) => x.product);
}
const productSelect = productPublicSelect.list;
export async function loadProducts() {
  const rows = await publicRows<ProductRow>("products", {
    select: productSelect,
    publication_status: "eq.published",
    order: "name.asc,id.asc",
  });
  return rows.map(toProduct);
}
export async function loadProductDetail(key: string) {
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(key)) return null;
  const rows = await publicRows<ProductRow>("products", {
    select: productPublicSelect.detail,
    key: "eq." + key,
    publication_status: "eq.published",
    order: "id.asc",
  });
  return rows[0] ? toProduct(rows[0]) : null;
}
export function relatedProducts(product: Product, catalog: Product[]) {
  return catalog
    .filter(
      (p) =>
        p.id !== product.id &&
        (p.group === product.group ||
          p.categoryKeys.some((k) => product.categoryKeys.includes(k))),
    )
    .sort(
      (a, b) =>
        Number(b.categoryKeys.some((k) => product.categoryKeys.includes(k))) -
          Number(
            a.categoryKeys.some((k) => product.categoryKeys.includes(k)),
          ) || a.name.localeCompare(b.name),
    )
    .slice(0, 4);
}
export async function loadBrands(): Promise<Brand[]> {
  const rows = await publicRows<BrandRow>("brands", {
    select:
      "id,key,name,brand_logos(src,alt,sort_order),brand_placements(placement,sort_order,logo_src)",
    publication_status: "eq.published",
    order: "name.asc,id.asc",
  });
  return rows.map((b) => ({
    id: b.id,
    key: b.key,
    name: b.name,
    placements: b.brand_placements,
    logos: b.brand_logos,
    image:
      sorted(b.brand_logos)
        .map((l) => media(l.src))
        .find(Boolean) ?? null,
  }));
}
export function placedBrands(
  brands: Brand[],
  placement: string,
  includeUnplaced = false,
) {
  return brands
    .flatMap((b) => {
      const p = b.placements.find((x) => x.placement === placement);
      return p || includeUnplaced
        ? [
            {
              ...b,
              image: media(p?.logo_src) ?? b.image,
              sort_order: p?.sort_order ?? Number.MAX_SAFE_INTEGER,
            },
          ]
        : [];
    })
    .sort(
      (a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name),
    );
}
export async function loadCategories() {
  const rows = await publicRows<CategoryRow>("product_categories", {
    select: "id,key,name,cover_image",
    is_active: "eq.true",
    order: "name.asc,id.asc",
  });
  return rows.map((c) => ({ ...c, cover_image: media(c.cover_image) }));
}
