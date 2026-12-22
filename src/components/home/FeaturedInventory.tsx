"use client";
import { RichContent } from "@/components/data/RichContent";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { loadProducts, placedProducts, type Product } from "@/lib/supabase/catalog";
import { DataStatus } from "@/components/data/DataStatus";
import site from "@/content/site.json";
import { Icon } from "@/components/layout/icons";
import { ProductActions } from "@/components/products/ProductActions";
import Image from "next/image";


function ProductRow({products,furniture=false}:{products:Product[];furniture?:boolean}) {
  const cards = placedProducts(products, furniture ? "home-furniture" : "home-equipment");
  if (!cards.length) return null;
  return <div className="rg-row rg-wrap">
    <div className="rg-rowhead"><h2>Used and Reconditioned <span>{furniture?"Furniture/Accessories":"Equipment"}</span></h2>
      <a className={`rg-btn ${furniture?"black":"blue"}`} href={furniture?"/used-furniture-accessories/":"/used-reconditioned-equipment/"}>View All Products <Icon name="arrow"/></a>
    </div>
    <div className="rg-products">{cards.map(x=>{
      const link="/contact-us/?product="+encodeURIComponent(x.name);
      const src=x.image;
      return <article key={x.id}>
        <div className="rg-photo">
          {src ? <Image width={258} height={300} src={src} alt={x.name}/> : <span>Image unavailable</span>}

        </div>
        <div className="rg-copy">
          <small>{x.category}</small>
          <h3><a href={link}>{x.name}</a></h3>
          <strong title="Contact RestGro for current pricing.">{x.price}</strong>
          <ProductActions name={x.name} onPreview={event =>
            event.currentTarget.closest("article")?.querySelector("dialog")?.showModal()
          } />
        </div>
        <dialog aria-label={x.name}><form method="dialog"><button aria-label="Close preview">×</button></form>
          {src && <Image src={src} width={460} height={380} alt={x.name}/>}
          <h3>{x.name}</h3><RichContent html={x.richHTML} paragraphs={x.paragraphs}/><p>{x.price}</p><a className="rg-btn orange" href={link}>Check pricing and availability</a>
        </dialog>
      </article>;
    })}</div>
  </div>;
}

export function FeaturedInventory() {
  const {state,retry}=usePublicData(loadProducts);
  return <section id="equipment" tabIndex={-1} aria-label="Featured inventory" className="rg-stock">
        {state.status!=="ready" ? <DataStatus grid="home" status={state.status} retry={retry} label="featured inventory"/> : placedProducts(state.data,"home-equipment").length+placedProducts(state.data,"home-furniture").length===0 ? <DataStatus status="empty" retry={retry} label="featured products"/> : <><ProductRow products={state.data}/><ProductRow products={state.data} furniture/></>}
        <a className="rg-btn blue rg-more" href="/shop/">View all equipment <Icon name="arrow"/></a>
        <p><a href={site.phone.href}>Call for current prices and availability.</a></p>
      </section>;
}
