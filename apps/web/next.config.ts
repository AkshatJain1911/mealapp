import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Dev only: lets a phone on the same Wi-Fi load the dev server by LAN IP (next dev -H 0.0.0.0).
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*'],
  partialPrefetching: true,
  // The floating dev badge sits over the plan's budget line (and in every screenshot).
  devIndicators: false,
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
