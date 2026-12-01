import type { DepotDonnees } from "@/donnees/depot";
import { DepotMemoire } from "@/donnees/depot-memoire";
import { DepotSupabase } from "@/donnees/depot-supabase";
import { compteDemonstration } from "./compte-demonstration";
import type { Configuration } from "./configuration";

/** Racine de composition : choisit l'adaptateur de données d'après la configuration. */
export function creerDepot(configuration: Configuration): DepotDonnees {
  if (configuration.mode === "supabase") {
    return new DepotSupabase({ url: configuration.url, clePublique: configuration.clePublique });
  }
  return new DepotMemoire({ comptes: [{ ...compteDemonstration }] });
}
