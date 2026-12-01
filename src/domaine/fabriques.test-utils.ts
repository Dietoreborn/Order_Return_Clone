// Fabriques de faits pour les tests du domaine : valeurs neutres par défaut, à compléter cas par cas.
import { lireDate } from "./dates";
import type { ArticleFaits, ColisFaits, CommandeFaits, Politique, RetourFaits } from "./types";

export const d = lireDate;

export function politique(p: Partial<Politique> = {}): Politique {
  return {
    delaiRetourJours: null,
    departDelai: null,
    droitLegal: true,
    delaiEnvoiJours: null,
    delaiRemboursementJours: null,
    delaisRappelJours: null,
    ...p,
  };
}

export function article(id: string, p: Partial<Omit<ArticleFaits, "id">> = {}): ArticleFaits {
  return {
    id,
    quantite: 1,
    prixUnitaire: null,
    statut: "attendu",
    dateReception: null,
    excluRetractation: false,
    dateExpedition: null,
    ...p,
  };
}

/** Article reçu à la date donnée. */
export function recu(id: string, le: string, p: Partial<Omit<ArticleFaits, "id">> = {}): ArticleFaits {
  return article(id, { statut: "recu", dateReception: d(le), ...p });
}

export function retour(id: string, p: Partial<Omit<RetourFaits, "id">> = {}): RetourFaits {
  return {
    id,
    articles: [],
    declareLe: null,
    envoyeLe: null,
    emailRemboursementLe: null,
    remboursementVerifieLe: null,
    dateLimiteEnvoiSaisie: null,
    montantAttenduSaisi: null,
    montantAnnonce: null,
    montantConstate: null,
    archiveLe: null,
    ...p,
  };
}

export function colis(id: string, p: Partial<Omit<ColisFaits, "id">> = {}): ColisFaits {
  return { id, dateReception: null, dateLivraisonPrevue: null, articleIds: [], ...p };
}

export function commande(
  p: Partial<Omit<CommandeFaits, "politique">> & { politique?: Partial<Politique> } = {},
): CommandeFaits {
  const { politique: pol, ...reste } = p;
  return {
    id: "c1",
    dateCommande: d("2026-11-20"),
    dateLimiteAnnoncee: null,
    archiveLe: null,
    articles: [],
    colis: [],
    retours: [],
    ...reste,
    politique: politique(pol),
  };
}
