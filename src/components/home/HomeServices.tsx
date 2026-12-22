"use client";

import { useEffect, useRef } from "react";
import { picture } from "@/components/data/RichContent";
import { servicePath } from "@/components/showroom/plan";
import { Icon } from "@/components/layout/icons";
import { loadServices } from "@/lib/supabase/editorial";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { DataStatus } from "@/components/data/DataStatus";
import Image from "next/image";

const services = [
  {
    slug: "phone-consultation",
    icon: "21ddc818d99e6a-Phone-Consultation",
    action: "Schedule Call",
  },
  {
    slug: "service-plans-autocad-drawings",
    icon: "aaeb7a175f2213-Service-Plans-AutoCAD-Drawings",
    action: "Get Plan",
  },
  {
    slug: "equipment-estimate-quotation",
    icon: "a7b5161220928c-Equipment-Estimate-Quotation",
    action: "Get Quote",
  },
  {
    slug: "on-site-survey-services",
    icon: "a42bd4bf5fa065-On-Site-Survey-Services",
    action: "Book Survey",
  },
  {
    slug: "delivery-service",
    icon: "a0b181f90cbe0c-Delivery-Service",
    action: "Learn More",
  },
];

export function Services() {
  const { state, retry } = usePublicData(loadServices);
  const entries =
    state.status === "ready"
      ? state.data.flatMap((row) => {
          const index = services.findIndex((s) => s.slug === row.key);
          return index < 0
            ? [{ ...row, slug: row.key, icon: "", action: "Learn More", index }]
            : [{ ...row, ...services[index], index }];
        })
      : [];
  const cardsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = cardsRef.current;
    if (!grid) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle(
            "rg-card-visible",
            entry.isIntersecting,
          );
        });
      },
      {
        threshold: 0.15,
        rootMargin: "0px 0px -20px 0px",
      },
    );

    const cards = grid.querySelectorAll("article");

    cards.forEach((card, index) => {
      (card as HTMLElement).style.setProperty(
        "--reveal-delay",
        `${(index % 3) * 180}ms`,
      );

      observer.observe(card);
    });

    return () => observer.disconnect();
  }, [state]);

  return (
    <section id="services" tabIndex={-1} className="rg-services rg-divider">
      <h2>
        Our <span>Services</span>
      </h2>
      <p className="rg-intro">
        From initial consultation to final delivery, RestGro provides end-to-end
        solutions for all your commercial layout and inventory needs. We
        specialize in sourcing, reconditioning, and deploying{" "}
        <strong>top selling restaurant equipment in Moultrie, GA</strong>,
        ensuring your food service business operates at peak efficiency.
      </p>
      <div ref={cardsRef} className="rg-cards rg-wrap">
        {state.status !== "ready" ? (
          <DataStatus status={state.status} retry={retry} label="services" />
        ) : !entries.length ? (
          <DataStatus status="empty" retry={retry} label="services" />
        ) : (
          entries.map((s) => (
            <article key={s.slug}>
              {(s.icon || picture(s.image_src)) && (
                <Image
                  width={116}
                  height={116}
                  alt=""
                  src={s.icon ? `/assets/${s.icon}.webp` : picture(s.image_src)}
                />
              )}
              <h3>{s.name}</h3>
              <p>{s.description}</p>
              <a
                className="rg-btn blue"
                href={
                  s.index < 0
                    ? "/service-detail/?service=" + encodeURIComponent(s.slug)
                    : `/services/${s.slug}/`
                }
              >
                {s.action}
              </a>
            </article>
          ))
        )}
        <div className="rg-engineer">
          <Image
            width={400}
            height={500}
            alt="Coolio with a wrench and toolbox"
            src="/assets/5c8b64635c600c-Reverse-Engineer-Coolio-with-Shadown-819x1024.webp"
          />
        </div>
      </div>
      <a className="rg-btn blue rg-more" href={servicePath}>
        View all services <Icon name="arrow" />
      </a>
    </section>
  );
}
