/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

interface Window {
  /** Dépôt mémoire exposé aux tests de bout en bout ; absent en production (adaptateur Supabase). */
  __butoirDepot?: import("./donnees/depot").DepotDonnees;
}
