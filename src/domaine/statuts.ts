// Statuts calculés, jamais stockés (plan, 3.4 et 4.6 ; H11).
import { dateReceptionFinale } from "./delais-retour";
import type { ArticleFaits, CommandeFaits, DateCalendaire } from "./types";

export type StatutCommande = "en_attente" | "partiellement_recue" | "recue" | "annulee" | "archivee";
export type EtatArticle = "attendu" | "recu" | "annule" | "conserve" | "a_retourner" | "retourne";

export function statutCommande(c: CommandeFaits): {
  statut: StatutCommande;
  receptionFinale: DateCalendaire | null;
} {
  if (c.archiveLe) return { statut: "archivee", receptionFinale: null };
  const nonAnnules = c.articles.filter((a) => a.statut !== "annule");
  if (c.articles.length > 0 && nonAnnules.length === 0) return { statut: "annulee", receptionFinale: null };
  const recus = nonAnnules.filter((a) => a.statut === "recu" || a.statut === "conserve");
  if (nonAnnules.length > 0 && recus.length === nonAnnules.length) {
    return { statut: "recue", receptionFinale: dateReceptionFinale(c.articles) };
  }
  if (recus.length > 0) return { statut: "partiellement_recue", receptionFinale: null };
  return { statut: "en_attente", receptionFinale: null };
}

/** Statut saisi de l'article, ou « à retourner » / « retourné » déduits de ses retours non archivés. */
export function etatArticle(a: ArticleFaits, c: CommandeFaits): EtatArticle {
  const retours = c.retours.filter(
    (r) => r.archiveLe === null && r.articles.some((l) => l.articleId === a.id),
  );
  if (retours.length === 0) return a.statut;
  return retours.some((r) => r.envoyeLe !== null) ? "retourne" : "a_retourner";
}
