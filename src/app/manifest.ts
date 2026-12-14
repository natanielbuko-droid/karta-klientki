import type { MetadataRoute } from "next";

/** Manifest PWA – instalacja na ekranie początkowym tabletu/telefonu. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Karta Klientki – stylizacja rzęs",
    short_name: "Karta Klientki",
    description: "Karty klientek, zgody, historia zabiegów i zdjęcia przed/po.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "pl",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
