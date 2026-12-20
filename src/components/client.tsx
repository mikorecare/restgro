"use client";
import { useLayoutEffect, useState } from "react";

// Apply the preference after hydration, outside the route tree. Keep the
// existing "theme" key and cross-tab updates, including on a bfcache restore.
function applyTheme(dark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.classList.toggle("light", !dark);
}

export function ThemePreference() {
  useLayoutEffect(() => {
    function restore() {
      try {
        applyTheme(localStorage.getItem("theme") === "dark");
      } catch {
        /* Storage can be unavailable in private browsing. */
      }
    }
    function sync(event: StorageEvent) {
      if (event.key === "theme" || event.key === null) restore();
    }
    restore();
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  if (process.env.NEXT_PUBLIC_THEME_SWITCH !== "true") return null;
  return (
    <button
      type="button"
      onClick={() => {
        const dark = !document.documentElement.classList.contains("dark");
        applyTheme(dark);
        try {
          localStorage.setItem("theme", dark ? "dark" : "light");
        } catch {
          /* Keep the preference for this page. */
        }
      }}
    >
      Toggle theme
    </button>
  );
}
export function ContactForm({
  fields,
  phone,
}: {
  fields: string[];
  phone: { text: string; href: string };
}) {
  const [status, set] = useState("");
  const endpoint = process.env.NEXT_PUBLIC_FORM_URL;
  return (
    <form
      method="post"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!endpoint) return;
        const data = new FormData(e.currentTarget);
        set("Sending…");
        try {
          const r = await fetch(endpoint, { method: "POST", body: data });
          if (!r.ok || (await r.json()).success !== true) throw Error();
          set("Message sent.");
        } catch {
          set("Delivery could not be confirmed. Please call us.");
        }
      }}
    >
      {fields.map((label, i) => (
        <label key={label}>
          {label}
          {i === 2 ? (
            <textarea disabled={!endpoint} required name="message" />
          ) : (
            <input
              disabled={!endpoint}
              required
              type={i ? "email" : "text"}
              name={i ? "email" : "name"}
            />
          )}
        </label>
      ))}
      {endpoint ? (
        <button disabled={status === "Sending…" || status === "Message sent."}>
          Send
        </button>
      ) : (
        <p>
          Online inquiries are unavailable. Call{" "}
          <a href={phone.href}>{phone.text}</a>.
        </p>
      )}
      <output aria-live="polite">{status}</output>
    </form>
  );
}

export function Carousel({ children }: { children: React.ReactNode[] }) {
  const [slide, setSlide] = useState(0);
  return (
    <div className="text-center">
      <div aria-live="polite">{children[slide]}</div>
      <button
        aria-label="Previous"
        onClick={() =>
          setSlide((slide + children.length - 1) % children.length)
        }
      >
        ‹
      </button>{" "}
      {slide + 1} / {children.length}{" "}
      <button
        aria-label="Next"
        onClick={() => setSlide((slide + 1) % children.length)}
      >
        ›
      </button>
    </div>
  );
}
