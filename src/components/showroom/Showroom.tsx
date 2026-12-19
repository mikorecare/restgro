"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { photo, stops } from "./plan";
import "./tour.css";
const Tour = dynamic(() => import("./Tour"), {
  ssr: false,
});
export function ShowroomBackdrop() {
  return (
    <div className="rg-hero-scene" aria-hidden="true">
      <picture style={{ position: "absolute", inset: 0 }}>
        <source media="(max-width:600px)" srcSet={photo(2, true)} />
        <Image
          src={photo(2)}
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
        />
      </picture>
    </div>
  );
}
function locationStop() {
  const id = location.hash.split("#showroom/")[1];
  return stops.findIndex((s) => s.file === id);
}
const OpenTour = createContext<() => void>(() => {});
export function ShowroomButton() {
  const open = useContext(OpenTour);
  return (
    <button className="rg-btn orange" type="button" onClick={open}>
      Explore Our Showroom
    </button>
  );
}
export function Showroom({ children }: { children: ReactNode }) {
  const hero = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);
  const [zone, setZone] = useState(-1);
  useEffect(() => {
    const sync = () => {
      const stop = locationStop();
      if (stop < 0) setVisible(false);
      setZone(stop);
    };
    sync();
    window.addEventListener("pageshow", sync);
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  function visit(i: number) {
    history.replaceState(
      history.state,
      "",
      location.pathname +
        location.search +
        (i < 0 ? "" : "#showroom/" + stops[i].file),
    );
    setZone(i);
    if (i < 0) {
      setVisible(false);
      requestAnimationFrame(() =>
        hero.current?.querySelector("button")?.focus({ preventScroll: true }),
      );
    }
  }
  return (
    <div id="showroom">
      <div ref={hero} hidden={visible}>
        <OpenTour.Provider
          value={() => {
            setFailed(false);
            visit(0);
            const header = document.querySelector(".rg-bar");
            window.scrollTo({
              top: hero.current
                ? hero.current.getBoundingClientRect().top +
                  window.scrollY -
                  (header?.clientHeight ?? 0)
                : 0,
              behavior: "instant",
            });
          }}
        >
          {children}
        </OpenTour.Provider>
        {zone >= 0 && <p role="status">Opening showroom…</p>}
        {failed && (
          <p role="alert">The showroom could not load. Please try again.</p>
        )}
      </div>
      {zone >= 0 && (
        <Tour
          zone={zone}
          visit={visit}
          visible={visible}
          reveal={() => setVisible(true)}
          fail={() => {
            setFailed(true);
            visit(-1);
          }}
        />
      )}
    </div>
  );
}
