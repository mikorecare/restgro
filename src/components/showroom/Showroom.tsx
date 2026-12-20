"use client";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { photo, stops } from "./plan";
import "./tour.css";
import "./entry.css";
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
/** Keep the label, icon and attributes in the same server payload as the hero. */
export function ShowroomButton(props: React.ComponentPropsWithoutRef<"button">) {
  const open = useContext(OpenTour);
  return <button {...props} onClick={open} />;
}
type Motion = "idle" | "cover" | "opening" | "closing" | "returning";

function writeStop(zone: number) {
  history.replaceState(
    history.state,
    "",
    location.pathname +
      location.search +
      (zone < 0 ? "" : "#showroom/" + stops[zone].file),
  );
}

export function Showroom({ children }: { children: ReactNode }) {
  const hero = useRef<HTMLDivElement>(null);
  const doors = useRef<HTMLDivElement>(null);
  const swapHeight = useRef(0);
  const [motion, setMotion] = useState<Motion>("idle");
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [zone, setZone] = useState(-1);
  const visible = zone >= 0 && ready && motion !== "cover";

  useEffect(() => {
    const sync = () => {
      const stop = locationStop();
      setMotion("idle");
      setZone(stop);
      if (stop < 0) setReady(false);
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

  function close() {
    writeStop(-1);
    setZone(-1);
    setReady(false);
  }

  useLayoutEffect(() => {
    if (motion === "returning" || failed)
      hero.current
        ?.querySelector<HTMLButtonElement>(".walk-start")
        ?.focus({ preventScroll: true });
  }, [motion, failed]);

  useEffect(() => {
    if (motion !== "cover") return;
    function cancel(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMotion("idle");
        close();
      }
    }
    document.addEventListener("keydown", cancel);
    return () => document.removeEventListener("keydown", cancel);
  }, [motion]);

  // The doors cover the swap until the real scene has decoded. Following
  // actual animations also handles reduced motion without a second timer.
  useEffect(() => {
    const element = doors.current;
    if (!element || motion === "idle" || (motion === "cover" && !ready)) return;
    let current = true;
    const animations = element.getAnimations({ subtree: true });
    Promise.allSettled(animations.map((a) => a.finished)).then(() => {
      if (!current) return;
      if (motion === "cover" || motion === "closing") {
        swapHeight.current = element.parentElement!.offsetHeight;
        if (motion === "closing") close();
        setMotion(motion === "cover" ? "opening" : "returning");
      } else setMotion("idle");
    });
    return () => {
      current = false;
    };
  }, [motion, ready]);

  useLayoutEffect(() => {
    const root = doors.current?.parentElement;
    if (
      !root ||
      (motion !== "opening" && motion !== "returning") ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const resize = root.animate(
      [
        { height: swapHeight.current + "px" },
        { height: root.offsetHeight + "px" },
      ],
      {
        duration: motion === "opening" ? 540 : 350,
        easing: "cubic-bezier(.22,.75,.25,1)",
      },
    );
    return () => resize.cancel();
  }, [motion]);

  function visit(i: number) {
    if (i < 0) {
      if (visible) setMotion("closing");
      else {
        setMotion("idle");
        close();
      }
      return;
    }
    writeStop(i);
    setZone(i);
  }

  function open() {
    if (zone >= 0 || motion !== "idle") return;
    setFailed(false);
    setMotion("cover");
    visit(0);
    const header = document.querySelector(".rg-bar");
    if (hero.current)
      window.scrollTo({
        top:
          hero.current.getBoundingClientRect().top +
          window.scrollY -
          (header?.clientHeight ?? 0),
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }

  return (
    <div id="showroom" data-motion={motion}>
      <div ref={hero} hidden={visible} aria-busy={motion === "cover"}>
        <OpenTour.Provider value={open}>{children}</OpenTour.Provider>
        {failed && (
          <p role="alert">The showroom could not load. Please try again.</p>
        )}
      </div>
      {zone >= 0 && (
        <Tour
          zone={zone}
          visit={visit}
          visible={visible}
          reveal={() => setReady(true)}
          fail={() => {
            setFailed(true);
            setMotion("idle");
            close();
          }}
        />
      )}
      {motion !== "idle" && (
        <div ref={doors} className="walk-doors" aria-hidden="true">
          <div className="walk-door">
            <i />
          </div>
          <div className="walk-door">
            <i />
          </div>
        </div>
      )}
    </div>
  );
}
