import type { ManifestOptions } from "vite-plugin-pwa";

/** Manifeste de l'application installable (plan, section 2.5). */
export const manifeste: Partial<ManifestOptions> = {
  name: "Butoir",
  short_name: "Butoir",
  description: "Suivi des commandes, colis, retours et remboursements",
  lang: "fr",
  dir: "ltr",
  display: "standalone",
  orientation: "portrait",
  start_url: "/",
  scope: "/",
  id: "/",
  background_color: "#FFFFFF",
  theme_color: "#FFFFFF",
  icons: [
    { src: "/icons/pwa-192x192.png", sizes: "192x192", type: "image/png" },
    { src: "/icons/pwa-512x512.png", sizes: "512x512", type: "image/png" },
    { src: "/icons/maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};
