"use client";
import { ThemeProvider, useTheme } from "next-themes";
import { useState } from "react";
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
      Toggle theme
    </button>
  );
}
export function Themes({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      {children}
      {process.env.NEXT_PUBLIC_THEME_SWITCH === "true" && <ThemeToggle />}
    </ThemeProvider>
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
