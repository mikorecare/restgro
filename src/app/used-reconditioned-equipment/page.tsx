import UsedFurniturePage from "@/components/products/UsedFurniturePage";
import { DreamCTA } from "@/components/layout/Marketing";
import { pageMetadata } from "@/lib/page-route";
import "../shop/shop.css";
import "../used-furniture-accessories/furniture.css";
export async function generateMetadata(){return pageMetadata("/used-reconditioned-equipment/");}
export default function Page(){return <><UsedFurniturePage group="equipment"/><DreamCTA/></>;}
