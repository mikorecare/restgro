import {live} from "@/lib/supabase/sections";
import {LiveReviews} from "./LiveReviews";
import { asset } from "@/components/layout/shared";
import Image from "next/image";
import reviews from "@/content/data/testimonials.json";

export function Testimonials() {
  if(live("testimonials"))return <LiveReviews/>;
  return <section className="rg-reviews" aria-label="Testimonials">
    <h2>Testimonial</h2>
    <div className="rg-slides">
      <button aria-label="Previous testimonial">‹</button>
      <div aria-live="polite">{reviews.map((r,i)=>{
        const portrait=asset(r.portrait,r.fallback);
        return <figure key={r.name} hidden={i!==0}>
          <h3>{r.title}</h3><blockquote>{r.quote}</blockquote>
          <figcaption>{portrait?<Image width={88} height={88} src={portrait} alt=""/>:<span>{r.name[0]}</span>}
            <div><b>{r.name}</b><p>{r.place}</p></div>
          </figcaption>
        </figure>;
      })}</div>
      <button aria-label="Next testimonial">›</button>
    </div>
  </section>;
}
