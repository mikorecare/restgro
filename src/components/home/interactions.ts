// Native controls keep the exported content usable without hydration.
export function connectHome() {
  const root = document.querySelector<HTMLElement>(".rg-home");
  if (!root) return;
  const controller = new AbortController();
  const { signal } = controller;
  const cookie = root.querySelector<HTMLElement>(".rg-cookie")!;
  try { cookie.hidden = localStorage.getItem("restgro.notice") === "accepted"; } catch { }
  const menus = root.querySelectorAll<HTMLDetailsElement>(".rg-dropdown, .rg-mobile");
  const close = (e: Event) => {
    for (const el of Array.from(menus)) {
      if (e.type === "keydown" && (e as KeyboardEvent).key !== "Escape") return;
      if (e.type === "keydown" || !el.contains(e.target as Node)) el.open = false;
    }
  };
  document.addEventListener("click", close, { signal });
  document.addEventListener("keydown", close, { signal });
  cookie.querySelector("button")!.addEventListener("click", () => {
    cookie.hidden = true;
    try { localStorage.setItem("restgro.notice", "accepted"); } catch { }
  }, { signal });
  root.querySelectorAll("[data-rail]").forEach(rail => {
    const track = rail.querySelector<HTMLElement>(".rg-track")!;
    rail.querySelectorAll("button").forEach((button, index) => button.addEventListener("click", () => {
      const step = track.children[0]?.getBoundingClientRect().width || 0;
      if (track.scrollWidth <= track.clientWidth + 1) {
        if (index) track.append(track.children[0]);
        else track.prepend(track.children[track.children.length - 1]);
        return;
      }
      const max = track.scrollWidth - track.clientWidth;
      track.scrollTo({ left: index ? (track.scrollLeft >= max - 1 ? 0 : track.scrollLeft + step) : (track.scrollLeft <= 1 ? max : track.scrollLeft - step) });
    }, { signal }));
  });
  const slides = Array.from(root.querySelectorAll<HTMLElement>(".rg-slides figure"));
  root.querySelectorAll(".rg-slides button").forEach((b, i) => b.addEventListener("click", () => {
    const next = (slides.findIndex(s => !s.hidden) + (i ? 1 : -1) + slides.length) % slides.length;
    slides.forEach((s, k) => { s.hidden = k !== next });
  }, { signal }));
  root.querySelectorAll("[data-preview]").forEach(b => b.addEventListener("click", () => {
    b.closest("article")?.querySelector("dialog")?.showModal();
  }, { signal }));
  const form = root.querySelector<HTMLFormElement>(".rg-news form")!;
  form.addEventListener("submit", e => {
    if (form.dataset.mail !== "email") return;
    e.preventDefault();
    const email = String(new FormData(form).get("email"));
    form.querySelector("output")!.textContent = "Send the request in your email app, or email sales@restgro.com.";
    window.location.href = "mailto:sales@restgro.com?subject=Newsletter%20request&body=" + encodeURIComponent("Please subscribe " + email + " to the RestGro newsletter.");
  }, { signal });
  return () => controller.abort();
}
