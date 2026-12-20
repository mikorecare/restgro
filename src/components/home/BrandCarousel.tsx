"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./BrandCarousel.module.css";

type Logo = { src: string; alt: string };
export function BrandCarousel({ logos }: { logos: Logo[] }) {
  const track = useRef<HTMLDivElement>(null);
  const position = useRef(logos.length);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [visible, setVisible] = useState(7);
  const n = logos.length;
  const step = () => track.current?.firstElementChild?.getBoundingClientRect().width || 1;
  function move(delta: number) {
    const el = track.current;
    if (!el || n <= visible) return;
    position.current += delta;
    el.scrollTo({ left: position.current * step(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  useEffect(() => {
    const el = track.current;
    if (!el || !n) return;
    const resize = () => {
      setVisible(Math.round(el.clientWidth / step()));
      el.scrollTo({left: (n + ((position.current % n + n) % n)) * step(), behavior: 'instant'});
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el); resize();
    return () => { observer.disconnect(); if (timer.current) clearTimeout(timer.current); };
  }, [n]);
  useEffect(() => {
    if (paused || stopped || n <= visible || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => { if (!document.hidden) move(1); }, 2800);
    return () => clearInterval(id);
  }, [paused, stopped, n, visible]);
  function onScroll() {
    const el = track.current;
    if (!el || !n) return;
    const index = Math.round(el.scrollLeft / step());
    setActive((index % n + n) % n);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      position.current = Math.round(el.scrollLeft / step());
      if (position.current < n || position.current >= 2*n) {
        position.current = n + ((position.current % n + n) % n);
        el.scrollTo({left: position.current * step(), behavior: 'instant'});
      }
    }, 150);
  }
  if (!n) return null;
  return <div className={styles.root} onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocusCapture={()=>setPaused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setPaused(false);}} role="region" aria-label="Trusted brands carousel">
    <div className="rg-rail rg-wrap">
      <button type="button" aria-label="Previous brands" onClick={()=>move(-1)}>‹</button>
      <div ref={track} className="rg-track" onScroll={onScroll} onTouchStart={()=>setPaused(true)} onTouchEnd={()=>setPaused(false)} onTouchCancel={()=>setPaused(false)}>
        {[0,1,2].flatMap(copy=>logos.map((logo,i)=><div key={`${copy}-${i}`} aria-hidden={copy!==1}><Image src={logo.src} alt={copy===1?logo.alt:""} width={200} height={155}/></div>))}
      </div>
      <button type="button" aria-label="Next brands" onClick={()=>move(1)}>›</button>
    </div>
    <div className={styles.pager} aria-label="Brand pages">
      {Array.from({length:Math.ceil(n/visible)},(_,i)=><button key={i} type="button" aria-label={`Go to brand page ${i+1}`} aria-current={Math.floor(active/visible)===i ? 'true':undefined} onClick={()=>move(i*visible-active)}/>)}
      <button className={styles.pause} type="button" onClick={()=>setStopped(v=>!v)} aria-label={stopped?'Resume autoplay':'Pause autoplay'}>{stopped?'▶':'Ⅱ'}</button>
    </div>
  </div>;
}
