import Image from "next/image";
import { products, services, shopPath } from "./plan";
import { loadProducts, loadBrands, loadCategories, placedBrands } from "@/lib/supabase/catalog";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { DataStatus } from "@/components/data/DataStatus";
import { useRef, useEffect } from "react";

export function Product({ id, close }: { id: number; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const pin=products.find(p=>p.id===id)!;
  const {state,retry}=usePublicData(loadProducts);
  const product=state.status==="ready"?state.data.find(p=>p.key===pin.productKey):undefined;
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="walk-product"
      aria-label={product?.name??pin.label}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <button onClick={close} aria-label="Close product">
        ×
      </button>
      {product?.image&&<Image width={400} height={310} src={product.image} alt={product.name} />}
      <small>{product?.category}</small>
      <h3>{product?.name??pin.label}</h3>
      {state.status!=="ready"?<DataStatus variant="card" status={state.status} retry={retry} label="product details"/>:!product?<p>This specific item is not currently listed.</p>:null}
      <p>Explore this type of equipment and other commercial kitchen products in the RestGro shop.</p>
      <a className="walk-primary" href={shopPath}>
        Go to Page →
      </a>
    </dialog>
  );
}

export function Directory({
  zone,
  choose,
  navigate,
}: {
  zone: number;
  choose: (n: number) => void;
  navigate: (info: DestinationInfo) => void;
}) {
  const {state}=usePublicData(loadProducts);
  const brands=usePublicData(loadBrands);
  const categories=usePublicData(loadCategories);
  if (zone < 2) return null;
  return (
    <div className="walk-links">
      {products
        .filter((p) => p.zone === zone)
        .map((p) => {const item=state.status==="ready"?state.data.find(x=>x.key===p.productKey):undefined;return (
          <button key={p.id} onClick={() => choose(p.id)}>
            {item?.image&&<Image src={item.image} alt="" width={44} height={38} />}
            {p.label}
          </button>
        );})}
      {services
        .filter((s) => s.zone === zone)
        .map((s) => (
          <button key={s.slug} onClick={() => navigate(s)}>
            <Image
              src={"/restgro/service" + s.id + ".webp"}
              alt=""
              width={34}
              height={34}
            />
            {s.text}
          </button>
        ))}
      {zone === 6 && (
        <>
          {brands.state.status==="ready"&&placedBrands(brands.state.data,"home",true).filter(b=>b.image).slice(0,7).map((b) => (
            <button key={b.id} onClick={() => navigate({text: b.name, href: shopPath, description: "Visit the RestGro shop to explore commercial kitchen equipment and available brands."})}>
              <Image src={b.image!} width={46} height={42} alt="" />
              {b.name}
            </button>
          ))}
          {categories.state.status==="ready"&&categories.state.data.filter(c=>c.cover_image).map((c) => (
            <button key={c.id} onClick={() => navigate({text: c.name, href: shopPath, description: `Browse the RestGro shop for ${c.name.toLowerCase()} and other equipment.`})}>
              {c.name}
            </button>
          ))}
        </>
      )}
    </div>
  );
}

export type DestinationInfo = { text: string; href: string; description: string };
export function Destination({ info, close }: { info: DestinationInfo; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="walk-product walk-destination" aria-label={info.text}
    onCancel={e => { e.preventDefault(); close(); }}
    onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <button type="button" onClick={close} aria-label="Close preview">×</button>
    <small>EXPLORE RESTGRO</small>
    <h3>{info.text}</h3>
    <p>{info.description}</p>
    <a className="walk-primary" href={info.href}>Go to Page →</a>
  </dialog>;
}
