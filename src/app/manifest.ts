import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RANOTSIKA — Famandrihana filaharana rano",
    short_name: "RANOTSIKA",
    description: "Mora, Tsotra, Mahomby. Mamandrika toerana, araho ny filaharana.",
    start_url: "/",
    display: "standalone",
    background_color: "#F5F8FC",
    theme_color: "#0755C9",
    lang: "mg",
    icons: [
      { src: "/logo/ranotsika-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
