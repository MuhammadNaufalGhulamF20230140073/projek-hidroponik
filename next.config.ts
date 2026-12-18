import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Jangan kirim header "X-Powered-By: Next.js" (perbaikan audit ulang R3)
  poweredByHeader: false,
  // Larang web ini ditampilkan di dalam <iframe> situs lain (anti-clickjacking, perbaikan audit ulang R3):
  // tanpa ini, situs lain bisa menipu admin yang sedang login agar menekan tombol pompa.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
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
