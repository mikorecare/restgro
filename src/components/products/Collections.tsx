import Image from "next/image";
import {
  loadBrands,
  loadCategories,
  placedBrands,
} from "@/lib/supabase/catalog";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { DataStatus } from "@/components/data/DataStatus";
import { Reveal } from "./Reveal";
export function Collections({
  onCategory,
  onBrand,
}: {
  onCategory: (key: string) => void;
  onBrand: (key: string) => void;
}) {
  const categories = usePublicData(loadCategories);
  const brands = usePublicData(loadBrands);
  const categoriesList =
    categories.state.status === "ready"
      ? categories.state.data.filter((c) => c.cover_image)
      : [];
  const brandsList =
    brands.state.status === "ready"
      ? placedBrands(brands.state.data, "shop", true).filter((b) => b.image)
      : [];
  return (
    <>
      <section className="rg-shop-section">
        <div className="rg-shop-wide">
          <Reveal direction="left">
            <h2>
              Shop by <span>Category</span>
            </h2>
          </Reveal>
          <div className="rg-shop-grid">
            {categories.state.status !== "ready" ? (
              <DataStatus
                status={categories.state.status}
                retry={categories.retry}
                label="categories"
              />
            ) : !categoriesList.length ? (
              <DataStatus
                status="empty"
                retry={categories.retry}
                label="categories"
              />
            ) : (
              categoriesList.map((c, i) => (
                <Reveal key={c.id} delay={(i % 5) * 45}>
                  <button
                    className="rg-shop-category"
                    onClick={() => onCategory(c.key)}
                  >
                    <Image
                      src={c.cover_image!}
                      alt=""
                      width={300}
                      height={240}
                    />
                    <span>{c.name}</span>
                  </button>
                </Reveal>
              ))
            )}
          </div>
        </div>
      </section>
      <section className="rg-shop-section rg-shop-muted">
        <div className="rg-shop-wide">
          <Reveal direction="left">
            <div className="rg-shop-heading">
              <h2>
                Shop by <span>Brands</span>
              </h2>
              <a className="rg-shop-btn" href="/vendor/">
                Explore Our Trusted Brands →
              </a>
            </div>
          </Reveal>
          <div className="rg-shop-brands">
            {brands.state.status !== "ready" ? (
              <DataStatus
                status={brands.state.status}
                retry={brands.retry}
                label="brands"
              />
            ) : !brandsList.length ? (
              <DataStatus status="empty" retry={brands.retry} label="brands" />
            ) : (
              brandsList.map((b, i) => (
                <Reveal key={b.id} delay={(i % 7) * 35}>
                  <button
                    onClick={() => onBrand(b.key)}
                    aria-label={`Shop ${b.name}`}
                  >
                    <Image
                      src={b.image!}
                      alt={b.name}
                      width={180}
                      height={90}
                    />
                  </button>
                </Reveal>
              ))
            )}
          </div>
        </div>
      </section>
    </>
  );
}
