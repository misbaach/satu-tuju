import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  experimental: {
    // Back/forward and quick returns reuse the client cache. Auth cookies and server
    // actions clear it, so a different session never sees a previous page.
    staleTimes: { dynamic: 30 },
    // Editor photo uploads: images are resized to ~200 KB in the browser; the
    // invitation-media bucket caps files at 2 MB, plus multipart overhead.
    serverActions: { bodySizeLimit: "6mb" },
  },
  partialPrefetching: true,
  // The Excel writer uses Node streams; keep it out of the server bundle.
  serverExternalPackages: ["write-excel-file"],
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
