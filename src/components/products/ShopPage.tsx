"use client";
import { RichContent } from "@/components/data/RichContent";
import { useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  loadProducts,
  loadCategories,
  placedProducts,
  visibleInCatalog,
} from "@/lib/supabase/catalog";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { productHref } from "@/lib/product-route";
import { DataStatus } from "@/components/data/DataStatus";
import { ProductSection } from "./ProductSection";
import { Collections } from "./Collections";
import type { Product } from "./types";
const shopHero =
  "https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/blogs/f691cb1ee6ba1f265ca72cef79b825bba63b0e06494abc815f99c4c590289450.webp";
const pageSize = 30;
function options(values: { key: string; name: string }[]) {
  return [...new Map(values.map((x) => [x.key, x])).values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}
export default function ShopPage() {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [tag, setTag] = useState("");
  const [terms, setTerms] = useState<Record<string, string>>({});
  const [limit, setLimit] = useState(pageSize);
  const [preview, setPreview] = useState<Product | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const { state, retry } = usePublicData(loadProducts);
  const categoryData = usePublicData(loadCategories);
  const catalog = state.status === "ready" ? state.data : [];
  const searching = !!query.trim();
  const publicCatalog = catalog.filter((p) => visibleInCatalog(p, searching));
  const categoryRows =
    categoryData.state.status === "ready" ? categoryData.state.data : [];
  const names = new Map(categoryRows.map((c) => [c.key, c.name]));
  for (const p of publicCatalog)
    for (const c of p.categories ?? [])
      if (!names.has(c.key)) names.set(c.key, c.name);
  const paths = new Set<string>();
  for (const p of publicCatalog)
    for (const k of p.categoryKeys) {
      const nodes = k.split("/");
      for (let i = 1; i <= nodes.length; i++)
        paths.add(nodes.slice(0, i).join("/"));
    }
  const categoryOptions = [...paths]
    .sort((a, b) => a.localeCompare(b))
    .map((key) => ({
      key,
      name: key
        .split("/")
        .map(
          (_, i) =>
            names.get(
              key
                .split("/")
                .slice(0, i + 1)
                .join("/"),
            ) ?? key.split("/")[i].replace(/-/g, " "),
        )
        .join(" › "),
    }));
  const brands = options(
    publicCatalog.flatMap((p) =>
      p.brandKey && p.brandName ? [{ key: p.brandKey, name: p.brandName }] : [],
    ),
  );
  const tags = options(publicCatalog.flatMap((p) => p.tags ?? []));
  const attributes = new Map<
    string,
    {
      key: string;
      name: string;
      order: number;
      terms: { key: string; name: string; order: number }[];
    }
  >();
  for (const p of publicCatalog)
    for (const a of p.attributes ?? []) {
      if (!a.global) continue;
      const current = attributes.get(a.key);
      if (!current) attributes.set(a.key, { ...a, terms: [...a.terms] });
      else
        for (const t of a.terms)
          if (!current.terms.some((x) => x.key === t.key))
            current.terms.push(t);
    }
  const activeTerms = Object.entries(terms).filter(([, v]) => v);
  const filtering = !!(
    searching ||
    group ||
    category ||
    brand ||
    tag ||
    activeTerms.length
  );
  const matches = publicCatalog.filter(
    (p) =>
      (!group || group === "all" || p.group === group) &&
      (!category ||
        p.categoryKeys.some(
          (k) => k === category || k.startsWith(category + "/"),
        )) &&
      (!brand || p.brandKey === brand) &&
      (!tag || p.tags?.some((t) => t.key === tag)) &&
      activeTerms.every(([a, t]) =>
        p.attributes?.some(
          (x) => x.key === a && x.terms.some((y) => y.key === t),
        ),
      ) &&
      p.searchText.includes(query.trim().toLowerCase()),
  );
  function scrollResults() {
    requestAnimationFrame(() =>
      results.current?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      }),
    );
  }
  function clear() {
    setQuery("");
    setGroup("");
    setCategory("");
    setBrand("");
    setTag("");
    setTerms({});
    setLimit(pageSize);
  }
  function filter(
    value: string,
    collection = "",
    categoryKey = "",
    brandKey = "",
  ) {
    clear();
    setQuery(value);
    setGroup(collection);
    setCategory(categoryKey);
    setBrand(brandKey);
    scrollResults();
  }
  function open(p: Product) {
    setPreview(p);
    dialog.current?.showModal();
  }
  function section(
    g: string,
    title: string,
    accent: string,
    muted = false,
    all = false,
  ) {
    const placed = placedProducts(catalog, "shop-" + g);
    const source =
      g === "featured"
        ? [
            ...new Map(
              [...placed, ...publicCatalog.filter((p) => p.featured)].map(
                (p) => [p.id, p],
              ),
            ).values(),
          ]
        : placed.length
          ? placed
          : publicCatalog.filter((p) => p.group === g);
    return (
      <ProductSection
        title={title}
        accent={accent}
        products={source.slice(0, 20)}
        onPreview={open}
        muted={muted}
        onAll={all ? () => filter("", g) : undefined}
      />
    );
  }
  return (
    <main className="rg-shop">
      <section
        className="rg-shop-hero"
        style={{
          backgroundImage: `linear-gradient(#0009,#0009),url('${shopHero}')`,
        }}
      >
        <h1>Shop</h1>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            setLimit(pageSize);
            scrollResults();
          }}
        >
          <span aria-hidden="true">⌕</span>
          <input
            aria-label="Search for products"
            placeholder="Search for products..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(pageSize);
            }}
          />
        </form>
      </section>
      <div ref={results} className="rg-shop-results">
        {state.status !== "ready" ? (
          <DataStatus
            grid="shop"
            status={state.status}
            retry={retry}
            label="products"
          />
        ) : (
          <>
            <div className="rg-shop-wide rg-catalog-filters">
              <div className="rg-catalog-filter-grid">
                <label>
                  Collection
                  <select
                    value={group}
                    onChange={(e) => {
                      setGroup(e.target.value);
                      setLimit(pageSize);
                    }}
                  >
                    <option value="">All collections</option>
                    <option value="equipment">Equipment</option>
                    <option value="furniture">Furniture / Accessories</option>
                    <option value="new">New equipment</option>
                  </select>
                </label>
                <label>
                  Category
                  <select
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setLimit(pageSize);
                    }}
                  >
                    <option value="">All categories</option>
                    {categoryOptions.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Brand
                  <select
                    value={brand}
                    onChange={(e) => {
                      setBrand(e.target.value);
                      setLimit(pageSize);
                    }}
                  >
                    <option value="">All brands</option>
                    {brands.map((b) => (
                      <option key={b.key} value={b.key}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Tag
                  <select
                    value={tag}
                    onChange={(e) => {
                      setTag(e.target.value);
                      setLimit(pageSize);
                    }}
                  >
                    <option value="">All tags</option>
                    {tags.map((t) => (
                      <option key={t.key} value={t.key}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
                {[...attributes.values()]
                  .sort(
                    (a, b) => a.order - b.order || a.name.localeCompare(b.name),
                  )
                  .map((a) => (
                    <label key={a.key}>
                      {a.name}
                      <select
                        aria-label={a.name}
                        value={terms[a.key] ?? ""}
                        onChange={(e) => {
                          setTerms((prev) => ({
                            ...prev,
                            [a.key]: e.target.value,
                          }));
                          setLimit(pageSize);
                        }}
                      >
                        <option value="">Any {a.name.toLowerCase()}</option>
                        {[...a.terms]
                          .sort(
                            (x, y) =>
                              x.order - y.order || x.name.localeCompare(y.name),
                          )
                          .map((t) => (
                            <option key={t.key} value={t.key}>
                              {t.name}
                            </option>
                          ))}
                      </select>
                    </label>
                  ))}
              </div>
              <div className="rg-catalog-filter-actions">
                <button
                  type="button"
                  className="rg-shop-btn"
                  onClick={() => filter("", "all")}
                >
                  Browse all products
                </button>
                {filtering && (
                  <button
                    type="button"
                    className="rg-catalog-clear"
                    onClick={clear}
                  >
                    Clear filters
                  </button>
                )}
                {filtering && (
                  <p role="status">{matches.length} matching products</p>
                )}
              </div>
            </div>
            {filtering ? (
              <>
                {matches.length ? (
                  <>
                    <ProductSection
                      title="Catalog"
                      accent="Results"
                      products={matches.slice(0, limit)}
                      onPreview={open}
                    />
                    {limit < matches.length && (
                      <div className="rg-shop-wide rg-catalog-more">
                        <button
                          type="button"
                          className="rg-shop-btn"
                          onClick={() => setLimit((v) => v + pageSize)}
                        >
                          Load more products ({Math.min(limit, matches.length)}{" "}
                          of {matches.length})
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="rg-shop-wide rg-catalog-more">
                    No matching products.{" "}
                    <Link href="/contact-us/">Contact us</Link> for more
                    inventory.
                  </p>
                )}
              </>
            ) : (
              <>
                {!publicCatalog.length && (
                  <DataStatus status="empty" retry={retry} label="products" />
                )}
                {section(
                  "equipment",
                  "Used and Reconditioned",
                  "Equipment",
                  false,
                  true,
                )}
                {section(
                  "furniture",
                  "Used and Reconditioned",
                  "Furniture/Accessories",
                  true,
                  true,
                )}
                <Collections
                  onCategory={(key) => filter("", "", key)}
                  onBrand={(key) => filter("", "", "", key)}
                />
                {section("featured", "Featured", "Products")}
                {section("new", "New", "Equipment", true, true)}
              </>
            )}
          </>
        )}
      </div>
      <dialog
        ref={dialog}
        aria-label="Product preview"
        className="rg-shop-dialog"
        onClose={() => setPreview(null)}
      >
        {preview && (
          <>
            <button
              className="rg-shop-close"
              onClick={() => dialog.current?.close()}
              aria-label="Close preview"
            >
              ×
            </button>
            {preview.image && (
              <Image
                src={preview.image}
                alt={preview.name}
                width={420}
                height={320}
              />
            )}
            <h2>{preview.name}</h2>
            <RichContent
              html={preview.richHTML}
              paragraphs={preview.paragraphs}
            />
            <p>
              {preview.price}
              {preview.sold ? " · Sold" : ""}
            </p>
            <a className="rg-shop-btn" href={productHref(preview.key)}>
              View product details
            </a>
          </>
        )}
      </dialog>
    </main>
  );
}
