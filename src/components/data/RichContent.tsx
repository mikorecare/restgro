"use client";
import Image from "next/image";
import { createElement, useSyncExternalStore, type ReactNode } from "react";
import { isCatalogMediaUrl } from "@/lib/catalog-media";
export function picture(value?: string | null) {
  if (!value || typeof value !== "string") return "";
  const path = value.replace(/^https:\/\/restgro\.com\/assets\//, "/assets/");
  return /^\/(assets|restgro)\/[\w.-]+$/.test(path) || isCatalogMediaUrl(path)
    ? path
    : "";
}
export function safeHref(href: string) {
  if (/[\s\\]/.test(href)) return "";
  if (/^\/(?!\/)|^#/.test(href)) return href;
  try {
    const url = new URL(href);
    if (url.protocol === "https:" && !url.username && !url.password)
      return href;
  } catch {}
  return "";
}
const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
// Reconstruct allowlisted elements from inert markup. No stored HTML or
// arbitrary attributes are injected into the live document.
export function RichContent({
  html,
  paragraphs,
}: {
  html?: string | null;
  paragraphs?: string[];
}) {
  const hydrated = useSyncExternalStore(
    subscribe,
    clientSnapshot,
    serverSnapshot,
  );
  if (!html || !hydrated)
    return paragraphs?.map((text, i) => <p key={i}>{text}</p>) ?? null;
  const template = document.createElement("template");
  template.innerHTML = html;
  function node(el: Node, i: number, depth: number): ReactNode {
    if (depth > 32) return null;
    if (el.nodeType === 3) return el.textContent;
    if (!(el instanceof HTMLElement)) return null;
    const tag = el.localName;
    if (tag === "img") {
      const src = picture(el.getAttribute("src"));
      return src ? (
        <Image
          unoptimized
          width={960}
          height={540}
          key={i}
          src={src}
          alt={el.getAttribute("alt") ?? ""}
          loading="lazy"
          style={{
            maxWidth: "100%",
            height: "auto",
            width: "auto",
            objectFit: "contain",
          }}
        />
      ) : null;
    }
    if (tag === "br") return <br key={i} />;
    if (
      !/^(h[1-6]|p|b|em|i|s|u|strong|span|mark|a|ol|ul|li|blockquote|table|thead|tbody|tr|td|th)$/.test(
        tag,
      )
    )
      return null;
    const style: Record<string, string> = {};
    for (const k of ["color", "backgroundColor"] as const)
      if (/^rgb\(\d+, ?\d+, ?\d+\)$/.test(el.style[k])) style[k] = el.style[k];
    if (["left", "right", "center", "justify"].includes(el.style.textAlign))
      style.textAlign = el.style.textAlign;
    const href =
      tag === "a"
        ? safeHref(el.getAttribute("href") ?? "") || undefined
        : undefined;
    return createElement(
      tag,
      { key: i, style, href },
      Array.from(el.childNodes, (child, n) => node(child, n, depth + 1)),
    );
  }
  return (
    <div className="rg-rich">
      {Array.from(template.content.childNodes, (child, n) => node(child, n, 0))}
    </div>
  );
}
