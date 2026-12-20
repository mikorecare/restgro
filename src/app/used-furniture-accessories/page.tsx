import UsedFurniturePage from '@/components/products/UsedFurniturePage';
import { DreamCTA } from '@/components/layout/Marketing';
import '../shop/shop.css';
import './furniture.css';
export const metadata = { title: 'Used Commercial Restaurant Furniture & Accessories | RestGro', description: 'Shop quality reconditioned restaurant furniture and accessories.', alternates: { canonical: 'https://restgro.com/used-furniture-accessories/' } };
export default function Page() { return <><UsedFurniturePage/><DreamCTA/></>; }
