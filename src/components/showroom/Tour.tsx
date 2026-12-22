import {
  useRef,
  useState,
  useEffect,
  useCallback,
  type MouseEvent,
} from "react";
import Image from "next/image";
import {
  Directory,
  Product,
  Destination,
  type DestinationInfo,
} from "./Directory";
import { stops, photo, products, services, shopPath, welcome } from "./plan";
import "./navigation.css";

function roomLabel(id: number) {
  return id === 3 ? "Reconditioned equipment" : stops[id].name;
}

type Props = {
  zone: number;
  visit: (i: number) => void;
  visible: boolean;
  reveal: () => void;
  fail: () => void;
};
type Journey = {
  dest: number;
  goal: number;
  src?: string;
  decoded: boolean;
  ended: boolean;
  express: boolean;
};

// The films form a two-way ring. Department picks take the shorter path.
// Only the current leg is fetched. Skipping lands at the requested department.
function journey(from: number, goal: number, express = false): Journey {
  const count = stops.length;
  const clockwise = (goal - from + count) % count;
  const motion =
    !matchMedia("(prefers-reduced-motion: reduce)").matches && !saveData();
  const step = clockwise <= count / 2 ? 1 : -1;
  const dest = motion ? (from + step + count) % count : goal;
  const size = matchMedia("(max-width:600px)").matches ? "-960" : "";
  return {
    goal,
    dest,
    decoded: false,
    ended: !motion,
    express: express || dest !== goal,
    src: motion
      ? "/showroom/" +
        stops[from].file +
        "-to-" +
        stops[dest].file +
        size +
        ".mp4"
      : undefined,
  };
}

function Clip({
  src,
  finish,
  express,
  skip,
}: {
  src: string;
  finish: () => void;
  express: boolean;
  skip: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current!;
    let active = true;
    const end = () => {
      if (active) skip();
    };
    // Keep the outgoing photograph in place until the compositor has a frame.
    const show = () => video.classList.add("playing");
    const frame = video.requestVideoFrameCallback?.(show);
    if (frame === undefined) video.addEventListener("playing", show);
    let timeout = window.setTimeout(end, 8000);
    const progress = () => {
      clearTimeout(timeout);
      timeout = window.setTimeout(end, 8000);
    };
    video.addEventListener("timeupdate", progress);
    video.playbackRate = express ? 1.45 : 1;
    video.play().catch(end);
    return () => {
      active = false;
      clearTimeout(timeout);
      video.removeEventListener("timeupdate", progress);
      video.removeEventListener("playing", show);
      if (frame !== undefined) video.cancelVideoFrameCallback(frame);
      video.pause();
    };
  }, [express, skip]);
  return (
    <video
      ref={ref}
      src={src}
      muted
      playsInline
      disablePictureInPicture
      aria-hidden="true"
      onEnded={finish}
      onError={skip}
    />
  );
}

function saveData() {
  return (navigator as Navigator & { connection?: { saveData?: boolean } })
    .connection?.saveData;
}

function explore(event: MouseEvent<HTMLAnchorElement>) {
  const target = document.getElementById(event.currentTarget.hash.slice(1));
  if (
    !target ||
    event.metaKey ||
    event.shiftKey ||
    event.ctrlKey ||
    event.altKey
  )
    return;
  event.preventDefault();
  target.focus({ preventScroll: true });
  target.scrollIntoView({
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}

export default function Tour({ zone, visit, visible, reveal, fail }: Props) {
  const ref = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [clip, play] = useState<Journey | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, choose] = useState<number | null>(null);
  const [destination, setDestination] = useState<DestinationInfo | null>(null);
  const touch = useRef([0, 0]);
  const current = stops[zone],
    next = (zone + 1) % stops.length,
    prev = (zone + stops.length - 1) % stops.length;
  const landing = clip?.decoded && clip.ended;
  const skip = useCallback(() => {
    play((run) =>
      run && !run.ended
        ? {
            ...run,
            dest: run.goal,
            decoded: run.dest === run.goal && run.decoded,
            ended: true,
          }
        : run,
    );
  }, []);
  const finish = useCallback(
    () => play((run) => (run && !run.ended ? { ...run, ended: true } : run)),
    [],
  );
  useEffect(() => {
    if (visible) ref.current?.focus({ preventScroll: true });
  }, [visible]);
  // Global floating shortcuts should not cover a hotspot or navigation button.
  // Restore them when the visitor scrolls down to the rest of the homepage.
  useEffect(() => {
    const element = stage.current;
    if (!visible || !element) return;
    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute("data-tour-in-view", entry.isIntersecting);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      element.removeAttribute("data-tour-in-view");
    };
  }, [visible]);
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (
        e.key === "Escape" &&
        selected === null &&
        destination === null &&
        (e.target === document.body || ref.current?.contains(e.target as Node))
      )
        visit(-1);
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [selected, destination, visit]);

  useEffect(() => {
    if (!clip || !landing) return;
    // Promote the already-painted picture without replacing its DOM node.
    const timer = setTimeout(
      () => {
        visit(clip.dest);
        play(
          clip.dest === clip.goal ? null : journey(clip.dest, clip.goal, true),
        );
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220,
    );
    return () => clearTimeout(timer);
  }, [clip, landing, visit]);

  function jump(dest: number) {
    if (clip || dest === zone || selected !== null || destination !== null)
      return;
    setFailed(false);
    play(journey(zone, dest));
  }
  function forward() {
    if (document.activeElement?.classList.contains("walk-tag"))
      ref.current?.focus({ preventScroll: true });
    if (clip) skip();
    else jump(next);
  }
  function previous() {
    jump(prev);
  }
  return (
    <section
      data-stop={current.file}
      ref={ref}
      hidden={!visible}
      tabIndex={-1}
      className="walk"
      aria-label="RestGro showroom"
      onKeyDown={(e) => {
        if (
          selected !== null ||
          destination !== null ||
          e.target instanceof HTMLSelectElement ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          e.repeat
        )
          return;
        if (["ArrowRight", "KeyW", "KeyD"].includes(e.code)) {
          e.preventDefault();
          forward();
        }
        if (["ArrowLeft", "KeyS", "KeyA"].includes(e.code)) {
          e.preventDefault();
          previous();
        }
      }}
    >
      {/* Warm only the next still while the visitor looks around. */}
      {visible && !clip && !saveData() && (
        <link
          rel="preload"
          as="image"
          fetchPriority="low"
          href={photo(next, matchMedia("(max-width:600px)").matches)}
        />
      )}
      <div className="walk-stage" ref={stage}>
        <div
          className="walk-frame"
          onTouchStart={(e) => {
            touch.current = [e.touches[0].clientX, e.touches[0].clientY];
          }}
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - touch.current[0];
            const dy = e.changedTouches[0].clientY - touch.current[1];
            if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5) {
              if (dx < 0) forward();
              else previous();
            }
          }}
        >
          {(clip ? [zone, clip.dest] : [zone]).map((id) => {
            const incoming = id !== zone;
            return (
              <picture
                key={id}

                className={
                  incoming ? (landing ? "incoming landed" : "incoming") : ""
                }
              >
                <source media="(max-width:600px)" srcSet={photo(id, true)} />
                <Image
                  src={photo(id)}
                  alt={incoming ? "" : stops[id].alt}
                  width={1672}
                  height={941}
                  loading="eager"
                  fetchPriority="high"
                  onLoad={async (e) => {
                    const img = e.currentTarget;
                    await img.decode().catch(() => {});
                    if (!img.isConnected || !img.naturalWidth) return;
                    if (incoming)
                      play((run) =>
                        run?.dest === id ? { ...run, decoded: true } : run,
                      );
                    else reveal();
                  }}
                  onError={() => {
                    if (incoming) {
                      play(null);
                      setFailed(true);
                    } else fail();
                  }}
                />
              </picture>
            );
          })}
          {clip?.src && (
            <Clip
              key={clip.src}
              src={clip.src}
              finish={finish}
              express={clip.express}
              skip={skip}
            />
          )}
          {!clip && (
            <>
              {zone < 2 && (
                <div className="walk-welcome-mobile" key={zone}>
                  <p className="walk-matt">
                    <strong>Matt</strong>
                    {zone === 0 ? welcome : "Let’s find the right gear for your kitchen!"}
                  </p>
                  <p className="walk-coolio">
                    <strong>Coolio</strong>
                    {zone === 0 ? "I’m Coolio! Tap a label to explore." : "Swipe or use the arrows to change rooms."}
                  </p>
                </div>
              )}
              {zone === 0 && (
                <button className="walk-pin walk-tag" onClick={forward}>
                  Meet Matt &amp; Coolio
                </button>
              )}
              {zone === 1 && (
                <button className="walk-pin walk-tag" onClick={forward}>
                  Explore new equipment
                </button>
              )}
              {products
                .filter((p) => p.zone === zone)
                .map((p) => (
                  <button
                    className="walk-pin"
                    key={p.id}
                    aria-label={p.label}
                    style={{ left: p.x + "%", top: p.y + "%" }}
                    onClick={() => choose(p.id)}
                  >
                    <span>{p.label}</span>
                  </button>
                ))}
              {services
                .filter((s) => s.zone === zone)
                .map((s) => (
                  <button
                    className="walk-pin"
                    key={s.slug}
                    onClick={() => setDestination(s)}
                    aria-label={s.text}
                    style={{ left: s.x + "%", top: s.y + "%" }}
                  >
                    <span>{s.pinLabel}</span>
                  </button>
                ))}
              {zone === 6 && (
                <button
                  className="walk-pin walk-tag"
                  onClick={() =>
                    setDestination({
                      text: "Shop Equipment",
                      href: shopPath,
                      description:
                        "Browse new and reconditioned commercial kitchen equipment, furniture and accessories.",
                    })
                  }
                >
                  Shop Equipment
                </button>
              )}
            </>
          )}
        </div>
        <div className="walk-toolbar">
          <select
            aria-label="Visit department"
            value={zone}
            disabled={!!clip}
            onChange={(e) => {
              jump(+e.target.value);
              ref.current?.focus({ preventScroll: true });
            }}
          >
            {stops.map((stop, i) => (
              <option key={stop.file} value={i}>
                {stop.name}
              </option>
            ))}
          </select>
        </div>
        <nav
          className="walk-controls walk-navigation"
          aria-label="Showroom navigation"
        >
          <button
            type="button"
            className="walk-nav-back"
            disabled={!!clip}
            aria-label={"Previous stop: " + roomLabel(prev)}
            onClick={previous}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m15 5-7 7 7 7" />
            </svg>
            <span>{roomLabel(prev)}</span>
          </button>
          <button
            type="button"
            className="walk-primary walk-nav-next"
            disabled={!!clip?.ended}
            aria-label={
              clip
                ? clip.ended
                  ? "Arriving"
                  : "Skip transition"
                : zone === 6
                  ? "Return to entrance"
                  : "Next stop: " + roomLabel(next)
            }
            onClick={forward}
          >
            <span>
              {clip
                ? clip.ended
                  ? "Arriving…"
                  : "Skip transition"
                : roomLabel(next)}
            </span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m9 5 7 7-7 7" />
            </svg>
          </button>
          <button
            type="button"
            className="walk-nav-exit"
            aria-label="Exit showroom"
            onClick={() => visit(-1)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 17l5-5-5-5m5 5H3m10-8h7a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-7" />
            </svg>
            <span>
              Exit<span className="walk-nav-exit-desktop"> showroom</span>
            </span>
          </button>
        </nav>
      </div>
      {zone < 2 && !clip && (
        <div className="walk-welcome walk-welcome-desktop" key={zone}>
          <p className="walk-matt">
            <strong>Matt</strong>
            {zone === 0
              ? welcome
              : "Let’s find the right gear for your kitchen!"}
          </p>

          <p className="walk-coolio">
            <strong>Coolio</strong>
            {zone === 0
              ? "I’m Coolio! Tap a label to explore."
              : "Swipe or use the arrows to change rooms."}
          </p>
        </div>
      )}
      <div className="walk-dock">
        <div className="walk-route">
          <div aria-live="polite">
            <small>
              SHOWROOM &nbsp; / &nbsp; 0{zone + 1} OF 0{stops.length}
            </small>
            <h2>{zone === 1 ? "Matt Nemeth & Coolio" : current.name}</h2>
          </div>
          <div className="walk-explore">
            <a href="#equipment" onClick={explore}>
              View more equipment ↓
            </a>
            <a href="#services" onClick={explore}>
              View services ↓
            </a>
          </div>
        </div>
        {failed && (
          <p role="alert">This view could not load. Please try again.</p>
        )}
        <Directory zone={zone} choose={choose} navigate={setDestination} />
      </div>
      {destination && (
        <Destination info={destination} close={() => setDestination(null)} />
      )}
      {selected !== null && (
        <Product id={selected} close={() => choose(null)} />
      )}
    </section>
  );
}
