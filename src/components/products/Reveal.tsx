"use client";
import { useEffect, useRef, type ReactNode } from "react";
export function Reveal({ children, direction = "up", delay = 0 }: { children: ReactNode; direction?: "up" | "left" | "right" | "fade"; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.pending = 'true';
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { delete el.dataset.pending; observer.disconnect(); }
    }, { threshold: 0.08 });
    observer.observe(el);
    return () => { observer.disconnect(); delete el.dataset.pending; };
  }, []);
  return <div ref={ref} className={`rg-shop-reveal rg-shop-${direction}`} style={{transitionDelay: `${delay}ms`}}>{children}</div>;
}
