import { Suspense } from "react";
import { ProductDetailQuery } from "@/components/products/ProductDetail";
import { TruckLoader } from "@/components/ui/TruckLoader";
import "./product.css";
export const metadata = {
  title: "Product details | RestGro",
  robots: { index: false, follow: true },
};
export default function Page() {
  return (
    <Suspense fallback={<TruckLoader message="Loading product…" />}>
      <ProductDetailQuery />
    </Suspense>
  );
}
