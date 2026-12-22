"use client";
import { useState, useRef } from "react";
import Image from "next/image";
import { loadProducts, visibleInCatalog } from "@/lib/supabase/catalog";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { DataStatus } from "@/components/data/DataStatus";
import { ProductSection } from "./ProductSection";
import type { Product } from "./types";
export default function UsedFurniturePage({
  group = "furniture",
}: {
  group?: "equipment" | "furniture";
}) {
  const { state, retry } = usePublicData(loadProducts);
  const [query, setQuery] = useState("");
  const products =
    state.status === "ready"
      ? state.data.filter(
          (p) => visibleInCatalog(p, !!query.trim()) && p.group === group,
        )
      : [];
  const [preview, setPreview] = useState<Product | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const matches = products.filter((p) =>
    p.searchText.includes(query.trim().toLowerCase()),
  );
  function open(p: Product) {
    setPreview(p);
    dialog.current?.showModal();
  }
  return (
    <main className="rg-shop rg-used-furniture">
      <section className="rg-furniture-hero">
        <h1>
          Used and Reconditioned
          <br />
          {group === "furniture" ? "Furniture/Accessories" : "Equipment"}
        </h1>
        <p>
          {group === "furniture"
            ? "Explore our used and reconditioned furniture and accessories."
            : "Explore our used and reconditioned commercial equipment."}
        </p>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            results.current?.scrollIntoView({
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                .matches
                ? "auto"
                : "smooth",
            });
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 6 6" />
          </svg>
          <input
            type="search"
            aria-label="Search for products"
            placeholder="Search for products..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </form>
      </section>
      <div ref={results} className="rg-shop-results">
        <p className="rg-furniture-count" aria-live="polite">
          {state.status === "ready" && query.trim()
            ? `${matches.length} matching products`
            : ""}
        </p>
        {state.status !== "ready" ? (
          <DataStatus
            grid="shop"
            status={state.status}
            retry={retry}
            label="products"
          />
        ) : !products.length ? (
          <DataStatus status="empty" retry={retry} label="products" />
        ) : matches.length ? (
          <ProductSection
            title="Top"
            accent="Products"
            products={matches}
            onPreview={open}
          />
        ) : (
          <p className="rg-furniture-empty">
            No matching products.{" "}
            <button onClick={() => setQuery("")}>Clear search</button>
          </p>
        )}
      </div>
      <dialog
        ref={dialog}
        className="rg-shop-dialog"
        aria-label="Product preview"
        onClose={() => setPreview(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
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
            <p>
              {preview.price}
              {preview.sold ? " · Sold" : ""}
            </p>
            <a
              className="rg-shop-btn"
              href={`/contact-us/?product=${encodeURIComponent(preview.name)}`}
            >
              Inquire about this product
            </a>
          </>
        )}
      </dialog>
    </main>
  );
}
