"use client";
import { useEffect, useRef, type ReactNode } from "react";
export function VendorReveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('rg-vendor-visible'); observer.unobserve(entry.target); } });
    }, { threshold: 0.12 });
    ref.current.querySelectorAll('li').forEach(el => { observer.observe(el); });
    return () => observer.disconnect();
  }, []);
  return <div ref={ref}>{children}</div>;
}
