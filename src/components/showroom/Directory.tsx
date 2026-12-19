import Image from "next/image";
import { products, services, shopPath, welcome } from "./plan";
import brands from "../home/brands.json";
import catalog from "../products/catalog.json";
import { useRef, useEffect } from "react";

export function Product({ id, close }: { id: number; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const product = products.find((p) => p.id === id)!.record;
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="walk-product"
      aria-label={product.name}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <button onClick={close} aria-label="Close product">
        ×
      </button>
      <Image width={400} height={310} src={product.image} alt={product.name} />
      <small>{product.category}</small>
      <h3>{product.name}</h3>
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
  if (zone === 0) return null;
  if (zone === 1) return <p className="walk-welcome">{welcome}</p>;
  return (
    <div className="walk-links">
      {products
        .filter((p) => p.zone === zone)
        .map((p) => (
          <button key={p.id} onClick={() => choose(p.id)}>
            <Image src={p.record.image} alt="" width={44} height={38} />
            {p.label}
          </button>
        ))}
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
          {brands.slice(0, 7).map((b) => (
            <button key={b.src} onClick={() => navigate({text: b.alt, href: shopPath, description: "Visit the RestGro shop to explore commercial kitchen equipment and available brands."})}>
              <Image src={b.src} width={46} height={42} alt="" />
              {b.alt}
            </button>
          ))}
          {Array.from(new Set(catalog.map((p) => p.category))).map((c) => (
            <button key={c} onClick={() => navigate({text: c, href: shopPath, description: `Browse the RestGro shop for ${c.toLowerCase()} and other equipment.`})}>
              {c}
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
