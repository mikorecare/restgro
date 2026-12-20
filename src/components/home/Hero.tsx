import {
  Showroom,
  ShowroomBackdrop,
  ShowroomButton,
} from "@/components/showroom/Showroom";
import Link from "next/link";
import { shop } from "@/components/layout/shared";

export function Hero() {
  return (
    <Showroom>
      <section className="rg-hero">
        <ShowroomBackdrop />
        <div className="rg-hero-copy">
          <h1>
            Equipping Your Vision:<span>Start to Finish</span>
          </h1>
          <p>
            Welcome to RestGro, your premier destination for{" "}
            <strong>top selling restaurant equipment in Moultrie, GA.</strong>{" "}
            From initial concept to project completion, we provide premium
            commercial kitchen equipment and expert consulting to make your
            restaurant dreams a reality.
          </p>
          <p>We Buy. We Sell. We Recondition.</p>
          <div className="rg-actions">
            <ShowroomButton className="rg-btn orange walk-start" type="button">
              <svg
                aria-hidden="true"
                width="23"
                height="23"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
                strokeLinecap="round"
              >
                <path d="M3 21V4l9-2 9 2v17M3 4l6 3v14l-6-1m18-16-6 3v14l6-1M7 13v2m10-2v2" />
              </svg>{" "}
              Explore Our Showroom <span aria-hidden="true">→</span>
            </ShowroomButton>
            <a className="rg-btn blue" href={shop}>
              See Our Inventory
            </a>
            <Link
              className="rg-btn orange"
              href="/we-buy-equipment/"
              prefetch={false}
            >
              Sell Your Equipment
            </Link>
          </div>
          <Link
            className="rg-btn black"
            href="/used-reconditioned-equipment/"
            prefetch={false}
          >
            Used/Reconditioned Inventory
          </Link>
        </div>
      </section>
    </Showroom>
  );
}
