"use client";
import Image from "next/image";
import { useState } from "react";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { loadReviews } from "@/lib/supabase/sections";
import { DataStatus } from "../data/DataStatus";
import { picture } from "../data/RichContent";
export function LiveReviews() {
  const { state, retry } = usePublicData(loadReviews);
  const [index, set] = useState(0);
  if (state.status !== "ready")
    return (
      <DataStatus label="testimonials" status={state.status} retry={retry} />
    );
  const n = state.data.length;
  if (!n) return null;
  const r = state.data[index % n],
    photo = picture(r.portrait_src) || picture(r.fallback_src);
  return (
    <section className="rg-reviews" aria-label="Testimonials">
      <h2>Testimonial</h2>
      <div className="rg-slides">
        <button
          aria-label="Previous testimonial"
          onClick={() => set((index + n - 1) % n)}
        >
          ‹
        </button>
        <div aria-live="polite">
          <figure>
            <h3>{r.title}</h3>
            <blockquote>{r.quote}</blockquote>
            <figcaption>
              {photo ? (
                <Image width={88} height={88} src={photo} alt="" />
              ) : (
                <span>{r.author_name[0]}</span>
              )}
              <div>
                <b>{r.author_name}</b>
                <p>{r.location_label}</p>
              </div>
            </figcaption>
          </figure>
        </div>
        <button
          aria-label="Next testimonial"
          onClick={() => set((index + 1) % n)}
        >
          ›
        </button>
      </div>
    </section>
  );
}
