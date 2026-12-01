import { defineConfig, type Preset } from "@vite-pwa/assets-generator/config";

// Icônes produites une fois depuis design/icone/icone.svg (copié dans public/icons/icone.svg),
// puis versionnées : `npx pwa-assets-generator`.
const fondIcone = "#1D1D1F"; // fond de design/icone/icone.svg

const preset: Preset = {
  transparent: { sizes: [192, 512], favicons: [] },
  maskable: { sizes: [512], padding: 0.3, resizeOptions: { background: fondIcone } },
  apple: { sizes: [180], padding: 0, resizeOptions: { background: fondIcone } },
};

export default defineConfig({
  headLinkOptions: { preset: "2023" },
  preset,
  images: ["public/icons/icone.svg"],
});
