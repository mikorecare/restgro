import type { NextConfig } from "next";
import catalogMedia from "./src/config/catalog-media.json";

const nextConfig: NextConfig = {
  /* config options here */
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true, remotePatterns: [{ protocol: "https", hostname: new URL(catalogMedia.origin).hostname, port: "", pathname: catalogMedia.pathname + "**", search: "" }] },

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
