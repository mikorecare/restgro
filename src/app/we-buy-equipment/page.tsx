import type { Metadata } from 'next';
import { BuyEquipmentPage } from '@/components/buy-equipment/BuyEquipmentPage';
import './buy-equipment.css';
export const metadata: Metadata = { title: 'We Buy Equipment - RestGro', description: 'Sell your pre-owned restaurant and food service equipment to RestGro.', alternates: { canonical: 'https://restgro.com/we-buy-equipment/' } };
export default function Page() { return <BuyEquipmentPage />; }
