// Urgence et éléments de l'écran « À traiter » (plan, 4.7). La simulation appelle la même fonction avec une date
// fictive ; la sélection des rappels du lot 7 s'appuiera sur elementsATraiter.
import { ajouterJours, ecartEnJours, formaterDate, plusProche } from "./dates";
import { dateLimiteArticle, dateLimiteCommande } from "./delais-retour";
import { dateLimiteEnvoi, dateRemboursementAttendue, etatRetour } from "./retours";
import type { CommandeFaits, DateCalendaire, ReglagesFaits } from "./types";

export type Urgence = "en_retard" | "urgent" | "bientot" | "plus_tard" | "sans_echeance";
export type TypeElement =
  | "decider_retour"
  | "declarer_retour"
  | "envoyer_retour"
  | "relancer_remboursement"
  | "verifier_remboursement"
  | "colis_attendu";

export interface ElementATraiter {
  type: TypeElement;
  commandeId: string;
  retourId: string | null;
  colisId: string | null;
  /** Échéance affichée. */
  date: DateCalendaire | null;
  /** Date qui sert à l'urgence et au compte à rebours (avant report, par prudence). */
  dateCible: DateCalendaire | null;
  urgence: Urgence;
  /** Négatif quand l'échéance est dépassée. */
  joursRestants: number | null;
  origine: string | null;
}

/** Seuils triés en décroissant (par défaut [7, 2]) : au plus le petit = urgent, au plus le grand = bientôt. */
export function urgence(
  dateCible: DateCalendaire | null,
  aujourdhui: DateCalendaire,
  seuils: number[],
): Urgence {
  if (dateCible === null) return "sans_echeance";
  const j = ecartEnJours(aujourdhui, dateCible);
  if (j < 0) return "en_retard";
  if (j <= Math.min(...seuils)) return "urgent";
  if (j <= Math.max(...seuils)) return "bientot";
  return "plus_tard";
}

const libellesEnvoi = {
  saisie: "Date limite indiquée",
  vendeur: "Délai d'envoi du vendeur",
  legale: "14 jours après la déclaration",
} as const;

function origineDecision(l: Extract<ReturnType<typeof dateLimiteCommande>, { etat: "definie" }>): string {
  if (l.origine === "commerciale") return "Délai du vendeur";
  if (l.origine === "annoncee") return "Date limite annoncée";
  if (l.motifReport === null) return "Délai légal (14 jours après réception)";
  return `Par prudence (limite légale : ${formaterDate(l.date, "avecJour")}, reportée : ${l.motifReport})`;
}

export function elementsATraiter(
  commandes: CommandeFaits[],
  reglages: ReglagesFaits,
  aujourdhui: DateCalendaire,
): ElementATraiter[] {
  const elements: ElementATraiter[] = [];
  for (const c of commandes) {
    if (c.archiveLe) continue;
    const seuils = c.politique.delaisRappelJours ?? reglages.delaisRappelJours;
    const ajouter = (
      e: Omit<ElementATraiter, "urgence" | "joursRestants" | "dateCible" | "retourId" | "colisId"> &
        Partial<Pick<ElementATraiter, "dateCible" | "retourId" | "colisId">>,
    ) => {
      const dateCible = e.dateCible === undefined ? e.date : e.dateCible;
      const estColis = e.type === "colis_attendu";
      const reference = estColis ? e.date : dateCible;
      elements.push({
        retourId: null,
        colisId: null,
        ...e,
        dateCible,
        urgence: estColis ? "sans_echeance" : urgence(dateCible, aujourdhui, seuils),
        joursRestants: reference === null ? null : ecartEnJours(aujourdhui, reference),
      });
    };

    const limite = dateLimiteCommande(c);
    if (limite.etat === "definie") {
      ajouter({
        type: "decider_retour",
        commandeId: c.id,
        date: limite.date,
        dateCible: limite.dateRappel,
        origine: origineDecision(limite),
      });
    }

    for (const r of c.retours) {
      const etat = etatRetour(r);
      const base = { commandeId: c.id, retourId: r.id };
      if (etat === "a_declarer") {
        const limites = r.articles.flatMap((ligne) => {
          const a = c.articles.find((x) => x.id === ligne.articleId);
          const l = a ? dateLimiteArticle(a, c, { ignorerRetours: true }) : null;
          return l?.etat === "definie" ? [l] : [];
        });
        ajouter({
          ...base,
          type: "declarer_retour",
          date: plusProche(...limites.map((l) => l.date)),
          dateCible: plusProche(...limites.map((l) => l.dateRappel)),
          origine: null,
        });
      } else if (etat === "a_envoyer") {
        const envoi = dateLimiteEnvoi(r, c.politique);
        ajouter({
          ...base,
          type: "envoyer_retour",
          date: envoi?.date ?? null,
          origine: envoi ? libellesEnvoi[envoi.origine] : null,
        });
      } else if (etat === "attente_remboursement") {
        const attendue = dateRemboursementAttendue(r, c.politique);
        if (
          attendue &&
          ecartEnJours(ajouterJours(attendue, reglages.margeRemboursementJours), aujourdhui) >= 0
        ) {
          ajouter({ ...base, type: "relancer_remboursement", date: attendue, origine: null });
        }
      } else if (etat === "a_verifier") {
        // « à vérifier » signifie que l'e-mail de remboursement est daté (etatRetour).
        const echeance = ajouterJours(r.emailRemboursementLe!, reglages.delaiVerificationJours);
        if (ecartEnJours(echeance, aujourdhui) >= 0) {
          ajouter({ ...base, type: "verifier_remboursement", date: echeance, origine: null });
        }
      }
    }

    for (const k of c.colis) {
      if (k.dateReception === null) {
        ajouter({
          type: "colis_attendu",
          commandeId: c.id,
          colisId: k.id,
          date: k.dateLivraisonPrevue,
          origine: null,
        });
      }
    }
    const suivis = new Set(c.colis.flatMap((k) => k.articleIds));
    if (c.articles.some((a) => a.statut === "attendu" && !suivis.has(a.id))) {
      ajouter({ type: "colis_attendu", commandeId: c.id, date: null, origine: "Pas encore de suivi" });
    }
  }
  return elements.sort(comparer);
}

const rang: Record<Urgence, number> = { en_retard: 0, urgent: 1, bientot: 2, plus_tard: 3, sans_echeance: 4 };
const rangType: Record<TypeElement, number> = {
  relancer_remboursement: 0,
  verifier_remboursement: 1,
  envoyer_retour: 2,
  declarer_retour: 3,
  decider_retour: 4,
  colis_attendu: 5,
};

function comparer(x: ElementATraiter, y: ElementATraiter): number {
  const colis = Number(x.type === "colis_attendu") - Number(y.type === "colis_attendu");
  if (colis !== 0) return colis;
  const parUrgence = rang[x.urgence] - rang[y.urgence];
  if (parUrgence !== 0) return parUrgence;
  const [dx, dy] = x.type === "colis_attendu" ? [x.date, y.date] : [x.dateCible, y.dateCible];
  // À date égale, un retour déjà engagé passe avant la décision de retourner (a-traiter.html, cas T38).
  if (dx === dy) return rangType[x.type] - rangType[y.type];
  if (dx === null) return 1;
  if (dy === null) return -1;
  return dx < dy ? -1 : 1;
}

/** Pastille de l'onglet « À traiter » : éléments en retard et urgents. */
export function compteurOnglet(elements: ElementATraiter[]): number {
  return elements.filter((e) => e.urgence === "en_retard" || e.urgence === "urgent").length;
}
