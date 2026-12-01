// Commande du dépôt → faits du module de règles (plan, 4.1), retours compris.
import type { CommandeFaits } from "@/domaine/types";
import type { Commande, Vendeur } from "./depot";

/** Faits d'une commande, avec la politique de son vendeur (H8 : le vendeur, pas le site). */
export function versFaits(c: Commande, vendeur: Vendeur): CommandeFaits {
  const expedition = new Map(c.colis.map((k) => [k.id, k.dateExpedition]));
  return {
    id: c.id,
    dateCommande: c.dateCommande,
    dateLimiteAnnoncee: c.dateLimiteAnnoncee,
    archiveLe: c.archiveLe,
    politique: {
      delaiRetourJours: vendeur.delaiRetourJours,
      departDelai: vendeur.departDelai,
      droitLegal: vendeur.droitRetractationLegal,
      delaiEnvoiJours: vendeur.delaiEnvoiJours,
      delaiRemboursementJours: vendeur.delaiRemboursementJours,
      delaisRappelJours: vendeur.delaisRappelJours,
    },
    articles: c.articles.map((a) => ({
      id: a.id,
      quantite: a.quantite,
      prixUnitaire: a.prixUnitaireCentimes,
      statut: a.statut,
      dateReception: a.dateReception,
      excluRetractation: a.excluRetractation,
      dateExpedition: a.colis === null ? null : (expedition.get(a.colis) ?? null),
    })),
    colis: c.colis.map((k) => ({
      id: k.id,
      dateReception: k.dateReception,
      dateLivraisonPrevue: k.dateLivraisonPrevue,
      articleIds: c.articles.filter((a) => a.colis === k.id).map((a) => a.id),
    })),
    retours: c.retours.map((r) => ({
      id: r.id,
      articles: r.articles.map((a) => ({ articleId: a.articleId, quantite: a.quantite })),
      declareLe: r.declareLe,
      envoyeLe: r.envoyeLe,
      emailRemboursementLe: r.emailRemboursementLe,
      remboursementVerifieLe: r.remboursementVerifieLe,
      dateLimiteEnvoiSaisie: r.dateLimiteEnvoi,
      montantAttenduSaisi: r.montantAttenduSaisiCentimes,
      montantAnnonce: r.montantAnnonceCentimes,
      montantConstate: r.montantConstateCentimes,
      archiveLe: r.archiveLe,
    })),
  };
}
