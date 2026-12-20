"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { connectSite } from "./interactions";

export function SiteControls() {
  const pathname = usePathname();
  const previous = useRef(pathname);
  useEffect(connectSite, [pathname]);

  // App Router navigation keeps the chrome mounted. Run the reveal only on
  // an actual path change, leaving anchors, dialogs and tour history alone.
  useLayoutEffect(() => {
    const changed = previous.current !== pathname;
    previous.current = pathname;
    if (!changed || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const content = document.querySelector(".rg-site > main");
    if (
      !content ||
      content
        .getAnimations()
        .some(
          (animation) =>
            animation instanceof CSSAnimation &&
            animation.animationName === "rg-page-in",
        )
    )
      return;
    const animation = content.animate(
      [
        { opacity: 0.45, translate: "0 16px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 400, easing: "cubic-bezier(.16,.8,.24,1)" },
    );
    return () => animation?.cancel();
  }, [pathname]);
  return null;
}
