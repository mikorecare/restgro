"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { flags } from "./flags";
import { deliveryHref, regions, type Region } from "./regions";
import type { LogisticsScene } from "./scene";
import styles from "./LogisticsMap.module.css";

const fallbackImage = "/assets/41e596efb36eb1-MAP-NEW-1024x576.webp";
type Selected = Region | "HQ";
type Status = "waiting" | "loading" | "ready" | "fallback";

export default function LogisticsMap() {
  const container = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const markers = useRef<Record<string, HTMLButtonElement | null>>({});
  const controller = useRef<LogisticsScene | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<Status>("waiting");
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [selected, setSelected] = useState<Selected | null>(null);
  const pauseRef = useRef(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    pauseRef.current = paused || reducedMotion || selected !== null;
    controller.current?.setPaused(pauseRef.current);
  }, [paused, reducedMotion, selected]);

  useEffect(() => {
    const element = container.current;
    const host = canvas.current;
    if (!element || !host) return;

    let disposed = false, started = false, inView = false;
    const syncVisible = () => controller.current?.setVisible(inView && !document.hidden);
    const start = async () => {
      if (started || disposed) return;
      started = true;
      setStatus("loading");
      try {
        // Three.js + geometry are requested only as the section approaches the viewport.
        const { createLogisticsScene } = await import("./scene");
        if (disposed) return;
        const instance = createLogisticsScene(
          host,
          (id, x, y) => {
            const marker = markers.current[id];
            if (marker) {
              marker.style.left = x + "%";
              marker.style.top = y + "%";
            }
          },
          () => {
            controller.current = null;
            if (!disposed) setStatus("fallback");
          },
        );
        if (disposed) { instance.dispose(); return; }
        controller.current = instance;
        instance.setPaused(pauseRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        syncVisible();
        setStatus("ready");
      } catch {
        if (!disposed) setStatus("fallback");
      }
    };

    let preloadObserver: IntersectionObserver | undefined;
    let visibleObserver: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window && "ResizeObserver" in window) {
      preloadObserver = new IntersectionObserver((entries) => {
        if(entries.some(entry => entry.isIntersecting)) {
          preloadObserver?.disconnect();
          void start();
        }
      }, { rootMargin: "220px 0px" });
      visibleObserver = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        syncVisible();
      });
      preloadObserver.observe(element);
      visibleObserver.observe(element);
    } else {
      setStatus("fallback");
    }
    document.addEventListener("visibilitychange", syncVisible);
    return () => {
      disposed = true;
      preloadObserver?.disconnect();
      visibleObserver?.disconnect();
      document.removeEventListener("visibilitychange", syncVisible);
      controller.current?.dispose();
      controller.current = null;
    };
  }, []);

  useEffect(() => {
    const node = dialog.current;
    if (selected && node && !node.open) node.showModal();
    else if (!selected && node?.open) node.close();
  }, [selected]);

  const ready = status === "ready";
  return (
    <div className={styles.container} ref={container}>
      <div className={styles.map} data-ready={ready} aria-label="Interactive map of RestGro's southeastern US service coverage">
        <div className={styles.fallback} aria-hidden={ready}>
          <Image
            src={fallbackImage}
            alt="RestGro logistics coverage in Georgia, Florida, Alabama, Mississippi, South Carolina, North Carolina, and Virginia"
            fill
            sizes="(max-width: 768px) 92vw, 1216px"
            style={{ objectFit:"contain" }}
          />
        </div>
        <div className={styles.canvas} ref={canvas} aria-hidden="true" />
        <div className={styles.markers} aria-hidden={!ready}>
          {regions.map(region => (
            <button
              key={region.code}
              ref={node => { markers.current[region.code] = node; }}
              type="button"
              className={styles.flag}
              disabled={!ready}
              onClick={() => setSelected(region)}
              aria-label={region.name + " — " + region.landmark + ", view delivery coverage"}
              title={region.name + " · " + region.landmark}
            >
              {/* Local embedded flag PNG, no remote network request. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={flags[region.code]} alt="" draggable={false} />
            </button>
          ))}
          <button className={styles.hub} ref={node => { markers.current.HQ = node; }} type="button" disabled={!ready} onClick={() => setSelected("HQ")} aria-label="RestGro headquarters, Moultrie, Georgia">
            <span>Rest<span>Gro</span></span>
            <small>Moultrie, GA</small>
          </button>
        </div>
        {ready && (
          <div className={styles.controls}>
            <button type="button" className={styles.control} disabled={reducedMotion} onClick={() => setPaused(value => !value)} aria-pressed={paused || reducedMotion}>
              {reducedMotion ? "Reduced motion" : paused ? "Play motion" : "Pause motion"}
            </button>
          </div>
        )}
      </div>

      <div className={styles.footer}>
        <p>{ready ? "Select a state flag to explore delivery coverage. Vehicle paths are illustrative, not live tracking." : "Explore delivery coverage across our seven regional states."}</p>
        {!ready && status === "fallback" && <Link href={deliveryHref}>Delivery options</Link>}
      </div>

      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="rg-map-dialog-title"
        onClose={() => setSelected(null)}
        onClick={event => { if(event.target === event.currentTarget) setSelected(null); }}
      >
        {selected && (
          <div className={styles.dialogContent}>
            <button type="button" className={styles.close} onClick={() => setSelected(null)} aria-label="Close coverage details">×</button>
            {selected !== "HQ" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={flags[selected.code]} alt={selected.name + " state flag"} className={styles.dialogFlag}/>
            )}
            <h3 id="rg-map-dialog-title">{selected === "HQ" ? "RestGro Headquarters" : selected.name}</h3>
            {selected === "HQ" ? (
              <><p>151 Hiers Ave, Moultrie, GA 31788</p><p>Our Georgia headquarters coordinates commercial kitchen equipment and delivery support.</p></>
            ) : (
              <><p className={styles.landmark}>Featured landmark: {selected.landmark}</p><p>{selected.description}</p></>
            )}
            <Link className={styles.cta} href={deliveryHref} onClick={() => setSelected(null)}>Explore Delivery Services</Link>
          </div>
        )}
      </dialog>
    </div>
  );
}
