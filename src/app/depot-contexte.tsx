import { createContext, useContext, type ReactNode } from "react";
import type { DepotDonnees } from "@/donnees/depot";

const DepotContexte = createContext<DepotDonnees | null>(null);

export function FournisseurDepot({ depot, children }: { depot: DepotDonnees; children: ReactNode }) {
  return <DepotContexte.Provider value={depot}>{children}</DepotContexte.Provider>;
}

// Accès au dépôt depuis un composant.
export function useDepot(): DepotDonnees {
  const depot = useContext(DepotContexte);
  if (!depot) throw new Error("useDepot hors de FournisseurDepot");
  return depot;
}

/** Clés de cache de react-query. */
export const cles = {
  session: ["session"],
  reglages: ["reglages"],
  derniereSauvegarde: ["derniere-sauvegarde"],
  vendeurs: ["vendeurs"],
  transporteurs: ["transporteurs"],
  commandes: ["commandes"],
  commande: ["commande"],
} as const;
