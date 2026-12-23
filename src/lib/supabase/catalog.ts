import productPublicSelect from "@/config/product-public-select.json";
import { publicRows } from "./public-api";
import { isCatalogMediaUrl } from "@/lib/catalog-media";

export type Taxonomy = { key: string; name: string };
export type Stock = "in_stock" | "out_of_stock" | "reserved" | "unknown";
export type Visibility = "visible" | "catalog" | "search" | "hidden";
export type AttributeTerm = {
  key: string;
  name: string;
  sort_order: number;
  catalog_attributes:
    (Taxonomy & { is_global: boolean; sort_order: number }) | null;
};
type AttributeRow = {
  is_visible?: boolean;
  is_variation_option?: boolean;
  sort_order?: number;
  catalog_attribute_terms: AttributeTerm | null;
};
export type Attribute = {
  key: string;
  name: string;
  global: boolean;
  order: number;
  terms: { key: string; name: string; order: number }[];
};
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
  restgro_variant_stock?: Stock | null;
  product_variant_images?: Photo[];
  product_variant_attribute_values?: AttributeRow[];
  gallery?: Photo[];
  options?: Attribute[];
  stock?: Stock;
};
type GroupRow = Pick<
  ProductRow,
  | "id"
  | "key"
  | "name"
  | "price_min_cents"
  | "price_max_cents"
  | "price_verified"
  | "currency"
  | "product_images"
  | "catalog_visibility"
  | "restgro_product_stock"
>;
export type GroupMember = {
  id: string;
  key: string;
  name: string;
  price: string;
  image: string | null;
  stock: Stock;
};
export type ProductRow = {
  product_kind?: "simple" | "variable" | "grouped";
  catalog_visibility?: Visibility;
  is_featured?: boolean;
  restgro_product_stock?: Stock | null;
  short_description_html?: string | null;
  product_attribute_values?: AttributeRow[];
  product_group_members?: { sort_order: number; products: GroupRow | null }[];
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
  brands: (Taxonomy & { brand_logos?: (Photo & { id: string })[] }) | null;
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
type CategoryRow = Taxonomy & {
  id: string;
  cover_image: string | null;
  parent_id?: string | null;
};
export type Product = {
  kind?: "simple" | "variable" | "grouped";
  visibility?: Visibility;
  featured?: boolean;
  stock?: Stock;
  shortHTML?: string | null;
  attributes?: Attribute[];
  tags?: Taxonomy[];
  categories?: Taxonomy[];
  members?: GroupMember[];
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
  brandLogo?: string | null;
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
function price(
  row: Pick<
    ProductRow,
    "price_min_cents" | "price_max_cents" | "price_verified" | "currency"
  >,
) {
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
const stock = (value?: Stock | null): Stock =>
  value === "in_stock" || value === "out_of_stock" || value === "reserved"
    ? value
    : "unknown";
export function visibleInCatalog(p: Product, searching = false) {
  return (
    p.visibility !== "hidden" &&
    (searching ? p.visibility !== "catalog" : p.visibility !== "search")
  );
}
function attributes(rows: AttributeRow[], visibleOnly: boolean): Attribute[] {
  const result = new Map<string, Attribute>();
  const ordered = [...rows].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );
  for (const r of ordered) {
    if (visibleOnly && !r.is_visible) continue;
    const t = r.catalog_attribute_terms,
      a = t?.catalog_attributes;
    if (!t || !a) continue;
    const group = result.get(a.key) ?? {
      key: a.key,
      name: a.name,
      global: a.is_global,
      order: a.sort_order,
      terms: [],
    };
    if (!group.terms.some((x) => x.key === t.key))
      group.terms.push({ key: t.key, name: t.name, order: t.sort_order });
    result.set(a.key, group);
  }
  return [...result.values()]
    .map((a) => ({
      ...a,
      terms: a.terms.sort(
        (x, y) => x.order - y.order || x.name.localeCompare(y.name),
      ),
    }))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}
export function toProduct(row: ProductRow): Product {
  const categories = row.product_category_assignments.flatMap((x) =>
    x.product_categories ? [x.product_categories] : [],
  );
  const tags = row.product_tag_assignments.flatMap((x) =>
    x.product_tags ? [x.product_tags] : [],
  );
  const gallery = sorted(row.product_images).filter((x) => media(x.src));
  const attrs = attributes(row.product_attribute_values ?? [], true);
  return {
    gallery,
    kind: row.product_kind ?? "simple",
    visibility: row.catalog_visibility ?? "visible",
    featured: row.is_featured ?? false,
    stock: stock(row.restgro_product_stock),
    shortHTML: row.short_description_html,
    attributes: attrs,
    categories,
    tags,
    members: sorted(row.product_group_members ?? []).flatMap(
      ({ products: p }) =>
        p
          ? [
              {
                id: p.id,
                key: p.key,
                name: p.name,
                price: price(p),
                image:
                  sorted(p.product_images ?? []).find((x) => media(x.src))
                    ?.src ?? null,
                stock: stock(p.restgro_product_stock),
              },
            ]
          : [],
    ),
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    variants: sorted(row.product_variants ?? [])
      .filter((v) => v.is_active)
      .map((v) => ({
        ...v,
        gallery: sorted(v.product_variant_images ?? []).filter((x) =>
          media(x.src),
        ),
        options: attributes(v.product_variant_attribute_values ?? [], false),
        stock: stock(v.restgro_variant_stock),
      })),
    priceMinCents: row.price_min_cents,
    priceMaxCents: row.price_max_cents,
    priceVerified: row.price_verified,
    currency: row.currency,
    specifications: sorted(row.product_specifications ?? []),
    brandName: row.brands?.name ?? null,
    brandLogo: [...(row.brands?.brand_logos ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id))
      .map((logo) => media(logo.src))
      .find(Boolean) ?? null,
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
      ...tags.map((x) => x.name),
      ...attrs.flatMap((x) => [x.name, ...x.terms.map((t) => t.name)]),
      row.sku,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
    placements: row.product_placements,
  };
}
export function placedProducts(products: Product[], placement: string) {
  return products
    .filter((p) => visibleInCatalog(p))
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
    "product_images.order": "sort_order.asc,id.asc",
    "product_images.limit": "1",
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
        visibleInCatalog(p) &&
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
    select: "id,key,name,cover_image,parent_id",
    is_active: "eq.true",
    order: "name.asc,id.asc",
  });
  return rows.map((c) => ({ ...c, cover_image: media(c.cover_image) }));
}
