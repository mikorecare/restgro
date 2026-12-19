'use client';
import { useEffect, useRef, type ReactNode } from 'react';
export function Reveal({children}: {children: ReactNode}) {
 const ref = useRef<HTMLDivElement>(null);
 useEffect(() => { const el = ref.current; if (!el || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
 const observer = new IntersectionObserver(([entry]) => { if(entry.isIntersecting) { el.classList.add('rg-buy-enter'); observer.disconnect(); } }, {threshold: 0.12}); observer.observe(el); return () => observer.disconnect(); }, []);
 return <div ref={ref}>{children}</div>;
}
