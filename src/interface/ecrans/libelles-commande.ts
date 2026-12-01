// Libellés d'une commande (commandes.html, commande-detail.html), calculés par le module de règles à partir des faits.
import { ecartEnJours, formaterDate } from "@/domaine/dates";
import { dateLimiteArticle, dateLimiteCommande } from "@/domaine/delais-retour";
import { urgence as calculerUrgence, type Urgence } from "@/domaine/echeances";
import { formaterMontant } from "@/domaine/montants";
import { statutCommande, type StatutCommande } from "@/domaine/statuts";
import type { DateCalendaire } from "@/domaine/types";
import type { Commande, Vendeur } from "@/donnees/depot";
import { versFaits } from "@/donnees/faits";
import { libelleDelai, libelleFrais, libelleNature, libellesDepart } from "./libelles-vendeur";

export interface VueEcheance {
  titre: string;
  /** « lun. 21/12/2026 », ou null sans échéance. */
  date: string | null;
  urgence: Urgence;
  urgenceTexte: string | null;
  /** « reportée du samedi 19/12 au lundi 21/12 (week-end) », sous le jalon. */
  report: string | null;
  lignes: string[];
  /** « Par prudence, les rappels visent le samedi 19/12 », mis en avant. */
  prudence: string | null;
  /** Part du délai écoulée, de 0 à 1 (jalon segmenté) ; null sans échéance. */
  progression: number | null;
}

/** « samedi 19/12 ». */
function jourEtMois(d: DateCalendaire): string {
  return `${formaterDate(d, "long").split(" ")[0]} ${formaterDate(d, "court").slice(0, 5)}`;
}

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

/** « Urgent · dans 2 jours », « En retard · 8 j ». */
export function texteUrgence(u: Urgence, jours: number): string | null {
  const dans = jours === 0 ? "aujourd'hui" : jours === 1 ? "demain" : `dans ${jours} jours`;
  switch (u) {
    case "en_retard":
      return `En retard · ${-jours} j`;
    case "urgent":
      return `Urgent · ${dans}`;
    case "bientot":
      return `Bientôt · ${dans}`;
    case "plus_tard":
      return `Plus tard · ${jours} j`;
    default:
      return null;
  }
}

const sansEcheance = (lignes: string[]): VueEcheance => ({
  titre: "Sans échéance",
  date: null,
  urgence: "sans_echeance",
  urgenceTexte: null,
  report: null,
  lignes,
  prudence: null,
  progression: null,
});

/** Bloc d'échéance de la commande ; l'urgence vise la date de rappel (avant report, par prudence). */
export function vueEcheance(
  c: Commande,
  vendeur: Vendeur,
  aujourdhui: DateCalendaire,
  seuilsReglages: number[],
): VueEcheance {
  if (c.archiveLe) {
    return { ...sansEcheance([]), titre: "Commande archivée — lecture seule" };
  }
  const faits = versFaits(c, vendeur);
  const limite = dateLimiteCommande(faits);
  if (limite.etat === "definie") {
    const seuils = vendeur.delaisRappelJours ?? seuilsReglages;
    const u = calculerUrgence(limite.dateRappel, aujourdhui, seuils);
    const jours = ecartEnJours(aujourdhui, limite.dateRappel);
    const parArticle = faits.articles.map((a) => dateLimiteArticle(a, faits));
    const dates = new Set(parArticle.flatMap((l) => (l.etat === "definie" ? [l.date] : [])));
    const lignes: string[] = [];
    const report =
      limite.motifReport === null
        ? null
        : `reportée du ${jourEtMois(limite.dateRappel)} au ${jourEtMois(limite.date)} (${limite.motifReport})`;
    if (limite.origine === "legale") lignes.push("Origine : Délai légal (14 jours après réception)");
    else if (limite.origine === "annoncee") lignes.push("Origine : Date limite annoncée par le vendeur");
    else {
      const depart = vendeur.departDelai ? libellesDepart[vendeur.departDelai] : "la commande";
      lignes.push(`Origine : Délai du vendeur (${vendeur.delaiRetourJours} jours après ${depart})`);
      const approchee = parArticle.some(
        (l) =>
          l.etat === "definie" && l.commerciale.etat === "definie" && l.commerciale.approximation !== null,
      );
      if (approchee)
        lignes.push("Date d'expédition inconnue : délai compté depuis la commande, par prudence.");
    }
    const prudence =
      limite.dateRappel !== limite.date && limite.motifReport !== null
        ? `Par prudence, les rappels visent le ${jourEtMois(limite.dateRappel)}`
        : null;
    const duree = limite.origine === "commerciale" ? (vendeur.delaiRetourJours ?? 14) : 14;
    const progression = duree > 0 ? Math.min(1, Math.max(0, (duree - jours) / duree)) : 1;
    return {
      titre:
        u === "en_retard"
          ? "Délai dépassé"
          : dates.size > 1
            ? "Échéance la plus proche"
            : "Date limite de retour",
      date: formaterDate(limite.date, "avecJour"),
      urgence: u,
      urgenceTexte: texteUrgence(u, jours),
      report,
      lignes,
      prudence,
      progression,
    };
  }
  const nonAnnules = faits.articles.filter((a) => a.statut !== "annule");
  if (!faits.politique.droitLegal && faits.politique.delaiRetourJours === null && !c.dateLimiteAnnoncee) {
    return sansEcheance(
      vendeur.nature === "particulier"
        ? [
            "Pas de droit de rétractation : vendeur particulier",
            "Aucun rappel de retour programmé pour cette commande.",
          ]
        : [
            "Ni droit de rétractation ni délai du vendeur",
            "Aucun rappel de retour programmé pour cette commande.",
          ],
    );
  }
  if (limite.etat === "legale_non_commencee") {
    const attendus = faits.articles.filter((a) => a.statut === "attendu").length;
    const lignes = [
      `Délai légal pas encore commencé : ${pluriel(attendus, "article")} attendu${attendus > 1 ? "s" : ""}`,
    ];
    if (limite.indicative)
      lignes.push(`Date du vendeur à titre indicatif : ${formaterDate(limite.indicative, "court")}`);
    return sansEcheance(lignes);
  }
  if (nonAnnules.length === 0 && faits.articles.length > 0)
    return sansEcheance(["Commande annulée : plus de rappel"]);
  if (nonAnnules.length > 0 && nonAnnules.every((a) => a.statut === "conserve"))
    return sansEcheance(["Tout conservé : plus de rappel"]);
  return sansEcheance(["Aucun délai de retour pour ces articles"]);
}

export function enteteCommande(
  c: Commande,
  site: Vendeur,
  vendeur: Vendeur,
): { surtitre: string; titre: string; sousTitre: string } {
  const montant =
    c.montantTotalCentimes === null
      ? ""
      : ` · ${formaterMontant(c.montantTotalCentimes, c.devise)}${
          c.fraisLivraisonCentimes === 0
            ? " (livraison offerte)"
            : c.fraisLivraisonCentimes
              ? ` dont ${formaterMontant(c.fraisLivraisonCentimes, c.devise)} de livraison`
              : ""
        }`;
  return {
    surtitre: [libelleNature(site.nature), site.domaine].filter(Boolean).join(" · "),
    titre: vendeur.id === site.id ? site.nom : `${site.nom} · vendu par ${vendeur.nom}`,
    sousTitre: `Passée le ${formaterDate(c.dateCommande, "avecJour")}${montant}`,
  };
}

type Article = Commande["articles"][number];
type Colis = Commande["colis"][number];

const statutsArticle: Record<Article["statut"], string> = {
  attendu: "Attendu",
  recu: "Reçu",
  annule: "Annulé",
  conserve: "Conservé",
};

export function ligneArticle(
  a: Article,
  devise: string,
): { titre: string; prix: string | null; detail: string } {
  const statut =
    a.statut === "recu" && a.dateReception
      ? `Reçu le ${formaterDate(a.dateReception, "court")}`
      : statutsArticle[a.statut];
  return {
    titre: a.variante ? `${a.designation} — ${a.variante}` : a.designation,
    prix: a.prixUnitaireCentimes === null ? null : formaterMontant(a.prixUnitaireCentimes, devise),
    detail: [a.reference ? `Réf. ${a.reference}` : null, `Qté ${a.quantite}`, statut]
      .filter(Boolean)
      .join(" · "),
  };
}

export function ligneColis(
  k: Colis,
  transporteur: string | null,
  nombreArticles: number,
): { titre: string; detail: string } {
  const etat = k.dateReception
    ? `Reçu le ${formaterDate(k.dateReception, "avecJour")}`
    : k.dateLivraisonPrevue
      ? `Attendu · livraison prévue ${formaterDate(k.dateLivraisonPrevue, "avecJour")}`
      : k.dateExpedition
        ? `Expédié le ${formaterDate(k.dateExpedition, "court")}`
        : "Attendu";
  return {
    titre: [transporteur ?? "Colis", k.numeroSuivi].filter(Boolean).join(" · "),
    detail: `${etat} · ${pluriel(nombreArticles, "article")}`,
  };
}

/** « 14 jours après réception complète ; retour gratuit (point relais ou bureau de poste) ; remboursement sous 10 jours. » */
export function politiqueResumee(v: Vendeur): string {
  const frais = libelleFrais(v);
  const parties = [
    libelleDelai(v),
    frais === "Frais non renseignés" ? null : frais.charAt(0).toLowerCase() + frais.slice(1),
    v.delaiRemboursementJours === null
      ? null
      : `remboursement sous ${pluriel(v.delaiRemboursementJours, "jour")}`,
  ];
  return `${parties.filter(Boolean).join(" ; ")}.`;
}

const statutsCommande: Record<StatutCommande, string> = {
  en_attente: "En attente",
  partiellement_recue: "Partiellement reçue",
  recue: "Reçue",
  annulee: "Annulée",
  archivee: "Archivée",
};

export function libelleStatutCommande(s: StatutCommande): string {
  return statutsCommande[s];
}

export interface VueCarteCommande {
  titre: string;
  montant: string | null;
  articles: string;
  detail: string;
  urgence: Urgence;
  echeance: string;
  /** Rang (0 en retard, 1 avec échéance, 2 sans) puis date de rappel : ordre de la liste. */
  tri: readonly [0 | 1 | 2, string];
}

/** Carte de la liste des commandes (commandes.html). */
export function vueCarteCommande(
  c: Commande,
  site: Vendeur,
  vendeur: Vendeur,
  aujourdhui: DateCalendaire,
  seuilsReglages: number[],
): VueCarteCommande {
  const faits = versFaits(c, vendeur);
  const limite = dateLimiteCommande(faits);
  const premier = c.articles[0];
  const autres = c.articles.length - 1;
  const base = {
    titre: vendeur.id === site.id ? site.nom : `${site.nom} · vendu par ${vendeur.nom}`,
    montant: c.montantTotalCentimes === null ? null : formaterMontant(c.montantTotalCentimes, c.devise),
    articles: `${premier?.designation ?? ""}${
      autres > 0 ? ` + ${autres} ${autres > 1 ? "autres" : "autre"}` : ""
    }`,
    detail: [
      formaterDate(c.dateCommande, "court"),
      libelleStatutCommande(statutCommande(faits).statut),
      `${c.colis.length} colis`,
    ].join(" · "),
  };
  if (limite.etat !== "definie") {
    return { ...base, urgence: "sans_echeance", echeance: "Sans échéance", tri: [2, "9999-12-31"] };
  }
  const u = calculerUrgence(limite.dateRappel, aujourdhui, vendeur.delaisRappelJours ?? seuilsReglages);
  const jours = ecartEnJours(aujourdhui, limite.dateRappel);
  const libelles: Record<Urgence, string> = {
    en_retard: "En retard",
    urgent: "Urgent",
    bientot: "Bientôt",
    plus_tard: "Plus tard",
    sans_echeance: "Sans échéance",
  };
  const echeance =
    u === "en_retard"
      ? `En retard · ${-jours} j`
      : `${libelles[u]} · ${formaterDate(limite.date, "avecJour").slice(0, -5)} (${jours} j)`;
  return { ...base, urgence: u, echeance, tri: [u === "en_retard" ? 0 : 1, limite.dateRappel] };
}

/** En retard, puis échéance la plus proche, puis sans échéance ; à égalité, les commandes les plus récentes. */
export function trierCartes<T extends { tri: readonly [number, string]; dateCommande: string }>(
  cartes: T[],
): T[] {
  return [...cartes].sort(
    (a, b) =>
      a.tri[0] - b.tri[0] || a.tri[1].localeCompare(b.tri[1]) || b.dateCommande.localeCompare(a.dateCommande),
  );
}
