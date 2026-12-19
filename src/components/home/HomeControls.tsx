"use client";

import { useEffect } from "react";
import { connectHome } from "./interactions";

export function HomeControls() {
  useEffect(connectHome, []);
  return null;
}
