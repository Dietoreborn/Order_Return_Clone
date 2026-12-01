import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { manifeste } from "./src/app/manifeste";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Mode « prompt » : la nouvelle version ne s'installe qu'après un appui (src/app/MiseAJour.tsx).
      registerType: "prompt",
      injectRegister: false,
      manifest: manifeste,
      includeAssets: ["icons/*.png", "icons/icone.svg"],
      workbox: {
        // Seule l'enveloppe de l'application est en précache ; aucune requête vers Supabase
        // n'est mise en cache (pas de runtimeCaching) : les données restent toujours fraîches.
        globPatterns: ["**/*.{js,css,html,svg,png,webmanifest}"],
        navigateFallback: "/index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
