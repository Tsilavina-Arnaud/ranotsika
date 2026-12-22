import type { NextConfig } from "next";

const legacyRedirects = [
  ["/fidirana", "/miditra"],
  ["/hisoratra-anarana", "/misoratra-anarana"],
  ["/fomba-fiasana", "/ny-fomba-fiasany"],
  ["/mpampiasa", "/app"],
  ["/mpampiasa/:path*", "/app/:path*"],
  ["/tompon-toerana", "/mpitantana"],
  ["/tompon-toerana/:path*", "/mpitantana/:path*"],
  ["/super-admin", "/admin"],
  ["/super-admin/:path*", "/admin/:path*"],
] as const;

const nextConfig: NextConfig = {
  images: {
    qualities: [75],
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
    useOffline: true,
  },
  async redirects() {
    return legacyRedirects.map(([source, destination]) => ({ source, destination, permanent: false }));
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
