"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type ServiceLink = { text: string; href: string; icon: string };

export function ServicesMegaMenu({ links, mascot, href }: { links: ServiceLink[]; mascot: string; href: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  return (
    <div ref={root} className="rg-mega" data-open={open}
      onPointerEnter={e => { if (e.pointerType === "mouse") setOpen(true); }}
      onPointerLeave={e => { if (e.pointerType === "mouse" && !root.current?.contains(document.activeElement)) setOpen(false); }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={e => { if (e.key === "Escape") { e.preventDefault(); setOpen(false); toggle.current?.focus(); } }}>
      <a href={href}>Services</a>
      <button ref={toggle} type="button" className="rg-mega-toggle" aria-label="Service links" aria-expanded={open} aria-controls="rg-services-mega" onClick={() => setOpen(v => !v)}><span /></button>
      <div id="rg-services-mega" className="rg-mega-panel" hidden={!open}>
        <div className="rg-mega-inner">
          <div className="rg-mega-mascot"><Image src={mascot} alt="Coolio wearing a chef uniform" width={320} height={400} /></div>
          <div className="rg-mega-links">
            <h2>Our Services</h2>
            <ul>{links.map(link => <li key={link.href}><a href={link.href}><Image src={link.icon} alt="" width={40} height={40}/><span>{link.text}</span></a></li>)}</ul>
          </div>
        </div>
      </div>
    </div>
  );
}
