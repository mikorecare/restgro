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
      <a className="walk-primary" href={shopPath}>
        Shop Equipment →
      </a>
    </dialog>
  );
}

export function Directory({
  zone,
  choose,
}: {
  zone: number;
  choose: (n: number) => void;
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
          <a key={s.slug} href={s.href}>
            <Image
              src={"/restgro/service" + s.id + ".webp"}
              alt=""
              width={34}
              height={34}
            />
            {s.text}
          </a>
        ))}
      {zone === 6 && (
        <>
          {brands.slice(0, 7).map((b) => (
            <a key={b.src} href={shopPath}>
              <Image src={b.src} width={46} height={42} alt="" />
              {b.alt}
            </a>
          ))}
          {Array.from(new Set(catalog.map((p) => p.category))).map((c) => (
            <a href={shopPath} key={c}>
              {c}
            </a>
          ))}
        </>
      )}
    </div>
  );
}
