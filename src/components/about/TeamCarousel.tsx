"use client";

import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { loadTeam } from "@/lib/supabase/sections";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { isCatalogMediaUrl } from "@/lib/catalog-media";
import { DataStatus } from "../data/DataStatus";

export function TeamCarousel() {
  const { state, retry } = usePublicData(loadTeam);
  if (state.status !== "ready")
    return (
      <DataStatus status={state.status} retry={retry} label="team members" />
    );
  if (!state.data.length)
    return <DataStatus status="empty" retry={retry} label="team members" />;
  return (
    <Carousel
      team={state.data.map((row) => ({
        id: row.id,
        name: row.name,
        role: row.position,
        photo:
          row.photo_src && isCatalogMediaUrl(row.photo_src)
            ? row.photo_src
            : "",
        bio: row.bio ?? "",
      }))}
    />
  );
}
function Carousel({
  team,
}: {
  team: {
    id: string;
    name: string;
    role: string;
    photo: string;
    bio: string;
  }[];
}) {
  const track = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);

  const paused = useRef(false);
  const dragging = useRef(false);
  const startX = useRef(0);
  const startScroll = useRef(0);
  const resumeAt = useRef(0);

  useEffect(() => {
    const el = track.current;
    const first = group.current;

    if (!el || !first || team.length < 2) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let frame = 0;
    let previous = 0;
    let carry = 0;

    const reset = () => {
      el.scrollLeft = first.offsetWidth;
    };

    reset();

    const observer = new ResizeObserver(reset);
    observer.observe(first);

    const animate = (now: number) => {
      const delta = previous ? Math.min(now - previous, 32) : 0;
      previous = now;

      const width = first.offsetWidth;

      if (
        !paused.current &&
        !dragging.current &&
        now >= resumeAt.current &&
        !reducedMotion.matches &&
        width > 0
      ) {
        carry += delta * 0.045;

        const pixels = Math.floor(carry);
        carry -= pixels;

        el.scrollLeft += pixels;

        if (el.scrollLeft >= width * 2) {
          el.scrollLeft -= width;
        } else if (el.scrollLeft < width) {
          el.scrollLeft += width;
        }
      }

      frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [team.length]);

  if (!team.length) return null;

  const copies = team.length > 1 ? [0, 1, 2] : [0];

  return (
    <div
      className="rg-team-carousel rg-wide"
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
    >
      <div
        ref={track}
        className="rg-team-scroll"
        role="region"
        aria-label="RestGro team members"
        tabIndex={0}
        onFocus={() => (paused.current = true)}
        onBlur={() => (paused.current = false)}
        onTouchStart={() => (dragging.current = true)}
        onTouchEnd={() => {
          dragging.current = false;
          resumeAt.current = performance.now() + 2000;
        }}
        onTouchCancel={() => {
          dragging.current = false;
          resumeAt.current = performance.now() + 2000;
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || e.button !== 0) return;

          dragging.current = true;
          startX.current = e.clientX;
          startScroll.current = e.currentTarget.scrollLeft;

          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.classList.add("is-dragging");
        }}
        onPointerMove={(e) => {
          if (!dragging.current || e.pointerType !== "mouse") return;

          e.currentTarget.scrollLeft =
            startScroll.current - (e.clientX - startX.current);
        }}
        onLostPointerCapture={(e) => {
          dragging.current = false;
          e.currentTarget.classList.remove("is-dragging");
          resumeAt.current = performance.now() + 1500;
        }}
      >
        {copies.map((copy) => (
          <div
            key={copy}
            ref={copy === 0 ? group : undefined}
            className="rg-team-scroll-group"
            aria-hidden={copies.length > 1 && copy !== 1}
          >
            {team.map((member) => (
              <article className="rg-team-card" key={member.id}>
                {member.photo && (
                  <Image
                    src={member.photo}
                    width={400}
                    height={400}
                    alt={member.name}
                    draggable={false}
                  />
                )}

                <h3>{member.name}</h3>
                <strong>{member.role}</strong>
                <p>{member.bio}</p>
              </article>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
