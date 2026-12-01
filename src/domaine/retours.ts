// Retours : date limite d'envoi, remboursement, montants et état (plan, 4.5).
import { ajouterJours, plusTardive } from "./dates";
import type { ArticleFaits, Centimes, DateCalendaire, Politique, RetourFaits } from "./types";

const DELAI_LEGAL_JOURS = 14;

/** Saisie (étiquette, consigne du vendeur), sinon délai d'envoi du vendeur, sinon 14 jours après la déclaration. */
export function dateLimiteEnvoi(
  r: RetourFaits,
  p: Politique,
): { date: DateCalendaire; origine: "saisie" | "vendeur" | "legale" } | null {
  if (r.declareLe === null) return null;
  if (r.dateLimiteEnvoiSaisie) return { date: r.dateLimiteEnvoiSaisie, origine: "saisie" };
  if (p.delaiEnvoiJours !== null)
    return { date: ajouterJours(r.declareLe, p.delaiEnvoiJours), origine: "vendeur" };
  return { date: ajouterJours(r.declareLe, DELAI_LEGAL_JOURS), origine: "legale" };
}

/** La plus tardive de la déclaration + 14 jours et de l'envoi : le vendeur peut attendre les biens ou la preuve d'envoi. */
export function dateLegaleRemboursement(r: RetourFaits): DateCalendaire | null {
  if (r.declareLe === null || r.envoyeLe === null) return null;
  return plusTardive(ajouterJours(r.declareLe, DELAI_LEGAL_JOURS), r.envoyeLe);
}

/** La plus tardive de la date légale et du délai de remboursement annoncé par le vendeur, compté depuis l'envoi. */
export function dateRemboursementAttendue(r: RetourFaits, p: Politique): DateCalendaire | null {
  const legale = dateLegaleRemboursement(r);
  if (legale === null) return null;
  const annoncee =
    p.delaiRemboursementJours !== null && r.envoyeLe !== null
      ? ajouterJours(r.envoyeLe, p.delaiRemboursementJours)
      : null;
  return plusTardive(legale, annoncee);
}

/** Montant saisi, sinon somme des quantités retournées × prix unitaire ; incomplet si un prix manque. */
export function montantAttendu(
  r: RetourFaits,
  articles: ArticleFaits[],
): { montant: Centimes; complet: boolean } {
  if (r.montantAttenduSaisi !== null) return { montant: r.montantAttenduSaisi, complet: true };
  let montant = 0;
  let complet = true;
  for (const ligne of r.articles) {
    const prix = articles.find((a) => a.id === ligne.articleId)?.prixUnitaire ?? null;
    if (prix === null) complet = false;
    else montant += ligne.quantite * prix;
  }
  return { montant, complet };
}

function ecart(a: Centimes | null, b: Centimes | null): Centimes | null {
  if (a === null || b === null || a === b) return null;
  return a - b;
}

/** Écarts entre montants attendu, annoncé et constaté ; renseigné seulement quand les deux montants existent et diffèrent. */
export function ecartsMontants(
  r: RetourFaits,
  attendu: Centimes,
): {
  annonceMoinsAttendu: Centimes | null;
  constateMoinsAnnonce: Centimes | null;
  constateMoinsAttendu: Centimes | null;
} {
  return {
    annonceMoinsAttendu: ecart(r.montantAnnonce, attendu),
    constateMoinsAnnonce: ecart(r.montantConstate, r.montantAnnonce),
    constateMoinsAttendu: ecart(r.montantConstate, attendu),
  };
}

export type EtatRetour =
  "a_declarer" | "a_envoyer" | "attente_remboursement" | "a_verifier" | "termine" | "archive";

/** État d'un retour d'après sa dernière étape datée ; sans étape : « je veux retourner » (à déclarer). */
export function etatRetour(r: RetourFaits): EtatRetour {
  if (r.archiveLe) return "archive";
  if (r.remboursementVerifieLe) return "termine";
  if (r.emailRemboursementLe) return "a_verifier";
  if (r.envoyeLe) return "attente_remboursement";
  if (r.declareLe) return "a_envoyer";
  return "a_declarer";
}
