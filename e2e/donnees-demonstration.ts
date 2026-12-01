// Jeu de démonstration des maquettes (H14) : vendeurs et transporteurs de vendeurs.html et transporteurs.html,
// avec des domaines fictifs en .exemple. Chargé dans le dépôt mémoire par chargerDemonstration.
import type { Page } from "@playwright/test";
import {
  formulaireTransporteurVide,
  schemaTransporteur,
  type FormulaireTransporteur,
} from "../src/schemas/transporteur";
import { formulaireVendeurVide, schemaVendeur, type FormulaireVendeur } from "../src/schemas/vendeur";

const transporteur = (v: Partial<FormulaireTransporteur>) =>
  schemaTransporteur.parse({ ...formulaireTransporteurVide(), ...v });
const vendeur = (v: Partial<FormulaireVendeur>) => schemaVendeur.parse({ ...formulaireVendeurVide(), ...v });

export const transporteursDemonstration = [
  transporteur({
    nom: "Colissimo",
    modeleUrlSuivi: "https://suivi.transporteur.exemple/{numero}",
    motifNumero: "^[0-9][A-Z][0-9]{11}$",
  }),
  transporteur({
    nom: "Mondial Relay",
    modeleUrlSuivi: "https://suivi.transporteur.exemple/{numero}?cp={code_postal}",
  }),
  transporteur({ nom: "Chronopost", modeleUrlSuivi: "https://suivi.transporteur.exemple/{numero}" }),
  transporteur({ nom: "Colis Privé", modeleUrlSuivi: "https://suivi.transporteur.exemple/{numero}" }),
];

/** Le transporteur habituel est désigné par son nom, remplacé par son identifiant au chargement. */
export const vendeursDemonstration = [
  vendeur({
    nom: "Altitude Running",
    siteWeb: "https://www.altitude-running.exemple",
    delaiRetourJours: "14",
    departDelai: "reception_complete",
    retourGratuit: "oui",
    modesRetour: ["point_relais", "bureau_de_poste"],
    delaiRemboursementJours: "10",
    transporteurHabituelId: "Colissimo",
    lienPortailRetour: "https://www.altitude-running.exemple/retours",
    serviceClientPage: "https://www.altitude-running.exemple/contact",
    politiqueSourceUrl: "https://www.altitude-running.exemple/cgv",
    politiqueVerifieeLe: "2026-11-28",
  }),
  vendeur({
    nom: "Placéo",
    nature: "place_de_marche",
    delaiRetourJours: "14",
    departDelai: "reception_article",
    retourGratuit: "oui",
  }),
  vendeur({
    nom: "Cycles Rhône Pro",
    nature: "vendeur_tiers",
    delaiRetourJours: "30",
    departDelai: "reception_article",
    retourGratuit: "non",
    coutRetour: "6,90",
  }),
  vendeur({
    nom: "Maison Lune",
    delaiRetourJours: "30",
    departDelai: "reception_article",
    retourGratuit: "oui",
  }),
  vendeur({
    nom: "Atelier Nord",
    delaiRetourJours: "30",
    departDelai: "reception_complete",
    retourGratuit: "non",
    coutRetour: "4,90",
  }),
  vendeur({
    nom: "Électro Discount",
    delaiRetourJours: "14",
    departDelai: "reception_article",
    retourGratuit: "non",
    coutRetour: "5,90",
  }),
  vendeur({ nom: "Occaz'Market", nature: "place_de_marche" }),
  vendeur({ nom: "Julien R.", nature: "particulier", droitRetractationLegal: false }),
];

/** Charge le jeu dans le dépôt mémoire de la page (session ouverte) ; renvoie l'identifiant de chaque vendeur par nom. */
export async function chargerDemonstration(page: Page): Promise<Record<string, string>> {
  return page.evaluate(
    async ({ transporteurs, vendeurs }) => {
      const depot = window.__butoirDepot;
      if (!depot)
        throw new Error(
          "Dépôt mémoire absent : les tests de bout en bout tournent avec l'adaptateur mémoire.",
        );
      const parNom: Record<string, string> = {};
      for (const t of transporteurs) parNom[t.nom] = (await depot.enregistrerTransporteur(t)).id;
      const ids: Record<string, string> = {};
      for (const v of vendeurs) {
        const habituel = v.transporteurHabituelId ? (parNom[v.transporteurHabituelId] ?? null) : null;
        ids[v.nom] = (await depot.enregistrerVendeur({ ...v, transporteurHabituelId: habituel })).id;
      }
      await depot.enregistrerReglages({ codePostal: "69003" });
      return {
        ...ids,
        ...Object.fromEntries(Object.entries(parNom).map(([n, id]) => [`transporteur:${n}`, id])),
      };
    },
    { transporteurs: transporteursDemonstration, vendeurs: vendeursDemonstration },
  );
}
