"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { connectSite } from "./interactions";

export function SiteControls() {
  const pathname = usePathname();
  useEffect(connectSite, [pathname]);
  return null;
}
