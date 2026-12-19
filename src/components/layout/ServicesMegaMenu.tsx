"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useId } from "react";
import { usePathname } from "next/navigation";

type ServiceLink = {
  text: string;
  href: string;
  icon: string;
};

export function ServicesMegaMenu({
  links,
  mascot,
  href,
}: {
  links: ServiceLink[];
  mascot: string;
  href: string;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelId = useId();

  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pinned = useRef(false);

  const active = pathname?.startsWith(href);

  function cancelClose() {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function openMenu() {
    cancelClose();
    setOpen(true);
  }

  function closeMenu() {
    cancelClose();
    pinned.current = false;
    setOpen(false);
  }

  function scheduleClose() {
    cancelClose();

    if (pinned.current) return;

    closeTimer.current = setTimeout(() => {
      if (!root.current?.contains(document.activeElement)) {
        setOpen(false);
      }

      closeTimer.current = null;
    }, 350);
  }

  useEffect(() => {
    closeMenu();
  }, [pathname]);

  useEffect(() => {
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) {
        closeMenu();
      }
    }

    document.addEventListener("pointerdown", outside);

    return () => {
      document.removeEventListener("pointerdown", outside);
      cancelClose();
    };
  }, []);

  return (
    <div
      ref={root}
      className="rg-mega"
      data-open={open}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") {
          openMenu();
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") {
          scheduleClose();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          closeMenu();
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          closeMenu();
          toggle.current?.focus();
        }
      }}
    >
      <button
        ref={toggle}
        type="button"
        className="rg-mega-trigger"
        data-active={active}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (pinned.current && open) {
            closeMenu();
          } else {
            pinned.current = true;
            openMenu();
          }
        }}
      >
        Services
        <span className="rg-mega-toggle" aria-hidden="true">
          <span />
        </span>
      </button>

      <div
        id={panelId}
        className="rg-mega-panel"
        hidden={!open}
        inert={!open}
        onPointerEnter={cancelClose}
      >
        <div className="rg-mega-inner">
          <div className="rg-mega-mascot">
            <Image
              src={mascot}
              alt="Coolio wearing a chef uniform"
              width={320}
              height={400}
            />
          </div>

          <div className="rg-mega-links">
            <h2>Our Services</h2>

            <ul>
              {links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} onClick={closeMenu}>
                    <Image src={link.icon} alt="" width={40} height={40} />

                    <span>{link.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
