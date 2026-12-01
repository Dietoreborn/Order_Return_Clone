// Délais de retour : légal (rétractation, 4.3), commercial et date limite effective (4.4).
import { ajouterJours, plusProche, plusTardive } from "./dates";
import { reporterAuJourOuvrable } from "./feries";
import type { ArticleFaits, CommandeFaits, DateCalendaire } from "./types";

const DELAI_LEGAL_JOURS = 14;

export type EcheanceLegale =
  | { etat: "non_applicable" } // vendeur sans droit légal, ou aucun article éligible
  | { etat: "non_commencee" } // un article éligible est encore attendu
  | { etat: "definie"; brute: DateCalendaire; date: DateCalendaire; motifReport: string | null };

/** Réception la plus tardive des articles non annulés ; nulle tant que l'un d'eux est attendu. */
export function dateReceptionFinale(articles: ArticleFaits[]): DateCalendaire | null {
  const nonAnnules = articles.filter((a) => a.statut !== "annule");
  if (nonAnnules.length === 0 || nonAnnules.some((a) => a.statut === "attendu")) return null;
  return plusTardive(...nonAnnules.map((a) => a.dateReception));
}

/**
 * 14 jours après la réception du dernier bien éligible (le jour de réception ne compte pas), reportés au premier jour
 * ouvrable. Éligible : ni annulé ni exclu du droit de rétractation (H9).
 */
export function echeanceLegale(c: CommandeFaits): EcheanceLegale {
  if (!c.politique.droitLegal) return { etat: "non_applicable" };
  const eligibles = c.articles.filter((a) => a.statut !== "annule" && !a.excluRetractation);
  if (eligibles.length === 0) return { etat: "non_applicable" };
  if (eligibles.some((a) => a.statut === "attendu")) return { etat: "non_commencee" };
  const reception = plusTardive(...eligibles.map((a) => a.dateReception));
  if (reception === null) return { etat: "non_commencee" }; // reçu sans date : incohérent, traité comme non reçu
  const brute = ajouterJours(reception, DELAI_LEGAL_JOURS);
  const { date, motif } = reporterAuJourOuvrable(brute);
  return { etat: "definie", brute, date, motifReport: motif };
}

export type DateCommerciale =
  | { etat: "aucune" } // ni délai commercial ni date annoncée
  | { etat: "non_commencee" } // départ à la réception, pas encore reçu
  | {
      etat: "definie";
      date: DateCalendaire;
      origine: "commerciale" | "annoncee";
      approximation: "expedition_inconnue" | null;
    };

export type DateLimiteArticle =
  | { etat: "non_concerne" } // conservé, annulé, ou entièrement dans des retours
  | { etat: "aucune" } // ni légal ni commercial : « Sans échéance »
  | { etat: "legale_non_commencee"; indicative: DateCalendaire | null }
  | {
      etat: "definie";
      date: DateCalendaire;
      origine: "legale" | "commerciale" | "annoncee";
      dateRappel: DateCalendaire;
      legale: EcheanceLegale;
      commerciale: DateCommerciale;
    };

export type DateLimiteCommande =
  | { etat: "aucune" }
  | { etat: "legale_non_commencee"; indicative: DateCalendaire | null }
  | {
      etat: "definie";
      date: DateCalendaire;
      origine: "legale" | "commerciale" | "annoncee";
      dateRappel: DateCalendaire;
      motifReport: string | null;
      articleIds: string[];
    };

/** Délai commercial de la politique du vendeur, ou date limite annoncée qui le remplace. Jamais reporté. */
export function dateCommerciale(a: ArticleFaits, c: CommandeFaits): DateCommerciale {
  if (c.dateLimiteAnnoncee) {
    return { etat: "definie", date: c.dateLimiteAnnoncee, origine: "annoncee", approximation: null };
  }
  const { delaiRetourJours, departDelai } = c.politique;
  if (delaiRetourJours === null) return { etat: "aucune" };
  let depart: DateCalendaire | null;
  let approximation: "expedition_inconnue" | null = null;
  switch (departDelai) {
    case "expedition":
      depart = a.dateExpedition;
      if (depart === null) {
        depart = c.dateCommande; // H6 : par prudence, et l'écran le signale
        approximation = "expedition_inconnue";
      }
      break;
    case "reception_article":
      depart = a.dateReception;
      break;
    case "reception_complete":
      depart = dateReceptionFinale(c.articles);
      break;
    default: // « commande », ou point de départ manquant (refusé à la saisie) : le plus prudent
      depart = c.dateCommande;
  }
  if (depart === null) return { etat: "non_commencee" };
  return {
    etat: "definie",
    date: ajouterJours(depart, delaiRetourJours),
    origine: "commerciale",
    approximation,
  };
}

/** Quantité reçue qui n'est pas encore dans un retour non archivé (H10). */
export function quantiteConcernee(a: ArticleFaits, c: CommandeFaits): number {
  if (a.statut !== "recu") return 0;
  const dansDesRetours = c.retours
    .filter((r) => r.archiveLe === null)
    .flatMap((r) => r.articles)
    .filter((ligne) => ligne.articleId === a.id)
    .reduce((somme, ligne) => somme + ligne.quantite, 0);
  return Math.max(0, a.quantite - dansDesRetours);
}

/** Date limite effective d'un article : la plus tardive du légal et du commercial (plan, 4.4). */
export function dateLimiteArticle(
  a: ArticleFaits,
  c: CommandeFaits,
  options: { ignorerRetours?: boolean } = {},
): DateLimiteArticle {
  if (a.statut === "annule" || a.statut === "conserve") return { etat: "non_concerne" };
  if (!options.ignorerRetours && a.statut === "recu" && quantiteConcernee(a, c) === 0)
    return { etat: "non_concerne" };
  const legale: EcheanceLegale = a.excluRetractation ? { etat: "non_applicable" } : echeanceLegale(c);
  const commerciale = dateCommerciale(a, c);
  const indicative = commerciale.etat === "definie" ? commerciale.date : null;
  if (legale.etat === "non_commencee" || a.statut === "attendu")
    return { etat: "legale_non_commencee", indicative };
  const dateLegale = legale.etat === "definie" ? legale.date : null;
  const date = plusTardive(dateLegale, indicative);
  if (date === null) return { etat: "aucune" };
  const parLegal = legale.etat === "definie" && date === legale.date; // priorité au légal en cas d'égalité
  const origine = parLegal
    ? "legale"
    : (commerciale as Extract<DateCommerciale, { etat: "definie" }>).origine;
  // Prudence : le rappel se cale sur l'échéance légale avant report.
  const dateRappel = parLegal && legale.motifReport !== null ? legale.brute : date;
  return { etat: "definie", date, origine, dateRappel, legale, commerciale };
}

/** Date limite de la commande : la plus proche des articles reçus encore concernés (plan, 4.4). */
export function dateLimiteCommande(c: CommandeFaits): DateLimiteCommande {
  if (c.archiveLe) return { etat: "aucune" };
  const parArticle = c.articles.map((a) => ({ a, limite: dateLimiteArticle(a, c) }));
  const definies = parArticle.flatMap(({ a, limite }) => (limite.etat === "definie" ? [{ a, limite }] : []));
  const date = plusProche(...definies.map(({ limite }) => limite.date));
  if (date !== null) {
    const portees = definies.filter(({ limite }) => limite.date === date);
    const premiere = portees[0]!.limite;
    return {
      etat: "definie",
      date,
      origine: premiere.origine,
      dateRappel: plusProche(...definies.map(({ limite }) => limite.dateRappel))!,
      motifReport:
        premiere.origine === "legale" && premiere.legale.etat === "definie"
          ? premiere.legale.motifReport
          : null,
      articleIds: portees.map(({ a }) => a.id),
    };
  }
  const nonCommencees = parArticle.flatMap(({ limite }) =>
    limite.etat === "legale_non_commencee" ? [limite] : [],
  );
  if (nonCommencees.length > 0) {
    return {
      etat: "legale_non_commencee",
      indicative: plusProche(...nonCommencees.map((l) => l.indicative)),
    };
  }
  return { etat: "aucune" };
}
