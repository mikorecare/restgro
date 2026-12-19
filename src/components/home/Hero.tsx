import { Showroom,ShowroomBackdrop,ShowroomButton } from "@/components/showroom/Showroom";
import { shop } from "@/components/layout/shared";

export function Hero() {
  return <Showroom><section className="rg-hero"><ShowroomBackdrop/><div className="rg-hero-copy">
    <h1>Equipping Your Vision:<span>Start to Finish</span></h1>
    <p>Welcome to RestGro, your premier destination for <strong>top selling restaurant equipment in Moultrie, GA.</strong> From initial concept to project completion, we provide premium commercial kitchen equipment and expert consulting to make your restaurant dreams a reality.</p>
    <p>We Buy. We Sell. We Recondition.</p>
    <div className="rg-actions"><ShowroomButton/><a className="rg-btn blue" href={shop}>See Our Inventory</a><a className="rg-btn orange" href="/we-buy-equipment/">Sell Your Equipment</a></div>
    <a className="rg-btn black" href="/used-reconditioned-equipment/">Used/Reconditioned Inventory</a></div>
  </section></Showroom>;
}
