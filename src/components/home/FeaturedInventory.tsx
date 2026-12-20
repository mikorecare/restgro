import { shopPath } from "@/components/showroom/plan";
import { asset, phone, Icon } from "@/components/layout/shared";
import Image from "next/image";
import { destination } from "@/config/site";
import products from "./products.json";

function ProductRow({furniture=false}:{furniture?:boolean}) {
  const list = furniture ? products.furniture : products.equipment;
  // The reference repeats its first rack in the fourth position.
  const cards = furniture && list.length===4 ? [...list.slice(0,3),list[0],list[3]] : list;
  return <div className="rg-row rg-wrap">
    <div className="rg-rowhead"><h2>Used and Reconditioned <span>{furniture?"Furniture/Accessories":"Equipment"}</span></h2>
      <a className={`rg-btn ${furniture?"black":"blue"}`} href={furniture?"/used-furniture-accessories/":"/used-reconditioned-equipment/"}>View All Products <Icon name="arrow"/></a>
    </div>
    <div className="rg-products">{cards.map((x,i)=>{
      const link=destination(x.href);
      const src=asset(x.image,x.fallback);
      return <article key={x.href+i}>
        <div className="rg-photo">
          <Image width={258} height={300} src={src} alt={x.name}/>

        </div>
        <div className="rg-copy">
          <small>{x.category}</small>
          <h3><a href={link}>{x.name}</a></h3>
          <strong title="Reference price. Contact RestGro for current pricing.">{x.price}</strong>
          <div className="rg-tools">
            <button type="button" data-preview="" aria-label={"Preview "+x.name}><Icon name="search"/> Quick view</button>
            <a href={link} aria-label={"Inquire about "+x.name}><Icon name="bag"/></a>
          </div>
        </div>
        <dialog aria-label={x.name}><form method="dialog"><button aria-label="Close preview">×</button></form>
          {src!==x.fallback && <Image src={src} width={460} height={380} alt={x.name}/>}
          <h3>{x.name}</h3><p>Reference price {x.price}</p><a className="rg-btn orange" href={link}>Check pricing and availability</a>
        </dialog>
      </article>;
    })}</div>
  </div>;
}

export function FeaturedInventory() {
  return <section id="equipment" tabIndex={-1} aria-label="Featured inventory" className="rg-stock">
        <ProductRow/><ProductRow furniture/>
        <a className="rg-btn blue rg-more" href={shopPath}>View all equipment <Icon name="arrow"/></a>
        <p>Prices shown are for reference. <a href={phone}>Call for current prices and availability.</a></p>
      </section>;
}
