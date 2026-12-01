// Retour : formulaire « Manuel » (lot 3), et plus tard import IA (lot 4). Plan, sections 3.2 et 6.3.
// Le plafond de chaque article (quantité encore concernée, plus celle déjà dans ce retour) vient de la commande.
import { z } from "zod";
import { adresseWeb, date, montantEuros, texte, versEuros, versTexte } from "./commun";
import { modesRetour } from "./vendeur";

const ligne = z.object({
  articleId: z.string().min(1),
  selectionne: z.boolean(),
  quantite: z.string(),
});

/** Libellés des champs du formulaire de retour (liste des erreurs, aperçu des changements de l'import IA). */
export const libellesChampsRetour: Record<string, string> = {
  commandeId: "Commande",
  articles: "Articles",
  numeroRetour: "Numéro de retour",
  motif: "Motif",
  modeRetour: "Mode de retour",
  declareLe: "Déclaré au vendeur le",
  envoyeLe: "Envoyé le",
  emailRemboursementLe: "E-mail de remboursement reçu le",
  remboursementVerifieLe: "Remboursement vérifié le",
  transporteurId: "Transporteur du colis retour",
  numeroSuivi: "Numéro de suivi",
  urlEtiquette: "Étiquette ou QR code",
  dateLimiteEnvoi: "Date limite d'envoi indiquée",
  montantAttenduSaisi: "Montant attendu",
  montantAnnonce: "Montant annoncé",
  montantConstate: "Montant constaté",
  notes: "Notes",
};

export function schemaRetour(plafonds: Record<string, number>) {
  return z
    .object({
      commandeId: z.string().min(1, { error: "Choisissez la commande." }),
      articles: z.array(ligne),
      numeroRetour: texte,
      motif: texte,
      modeRetour: z.enum([...modesRetour, ""]).transform((v) => v || null),
      declareLe: date,
      envoyeLe: date,
      emailRemboursementLe: date,
      remboursementVerifieLe: date,
      transporteurId: texte,
      numeroSuivi: texte,
      urlEtiquette: adresseWeb,
      dateLimiteEnvoi: date,
      montantAttenduSaisi: montantEuros,
      montantAnnonce: montantEuros,
      montantConstate: montantEuros,
      notes: texte,
    })
    .superRefine((r, ctx) => {
      if (!r.articles.some((a) => a.selectionne)) {
        ctx.addIssue({
          code: "custom",
          path: ["articles"],
          message: "Choisissez au moins un article à retourner.",
        });
      }
      r.articles.forEach((a, i) => {
        if (!a.selectionne) return;
        const plafond = plafonds[a.articleId] ?? 0;
        const q = a.quantite.trim();
        const n = /^\d+$/.test(q) ? Number(q) : NaN;
        if (Number.isNaN(n) || n < 1) {
          ctx.addIssue({
            code: "custom",
            path: ["articles", i, "quantite"],
            message: `Entre 1 et ${plafond}.`,
          });
        } else if (n > plafond) {
          ctx.addIssue({
            code: "custom",
            path: ["articles", i, "quantite"],
            message: `${plafond} au plus (quantité encore concernée).`,
          });
        }
      });
    })
    .transform(({ montantAttenduSaisi, montantAnnonce, montantConstate, articles, ...r }) => ({
      commandeId: r.commandeId,
      articles: articles
        .filter((a) => a.selectionne)
        .map((a) => ({ articleId: a.articleId, quantite: Number(a.quantite) })),
      numeroRetour: r.numeroRetour,
      motif: r.motif,
      modeRetour: r.modeRetour,
      // D2 : « envoyé » suppose « déclaré » ; à défaut, la déclaration prend la date de l'envoi.
      declareLe: r.declareLe ?? r.envoyeLe,
      envoyeLe: r.envoyeLe,
      emailRemboursementLe: r.emailRemboursementLe,
      remboursementVerifieLe: r.remboursementVerifieLe,
      transporteurId: r.transporteurId,
      numeroSuivi: r.numeroSuivi,
      urlEtiquette: r.urlEtiquette,
      dateLimiteEnvoi: r.dateLimiteEnvoi,
      montantAttenduSaisiCentimes: montantAttenduSaisi,
      montantAnnonceCentimes: montantAnnonce,
      montantConstateCentimes: montantConstate,
      notes: r.notes,
    }));
}

export type FormulaireRetour = z.input<ReturnType<typeof schemaRetour>>;
export type RetourSaisi = z.output<ReturnType<typeof schemaRetour>>;
export type LigneRetour = FormulaireRetour["articles"][number];

/** Avertissements d'ordre des étapes (plan, 3.2) : signalés, jamais bloquants. */
export function avertissementsEtapes(r: FormulaireRetour): string[] {
  const v = (s: string) => s.trim();
  const liste: string[] = [];
  if (v(r.envoyeLe) && !v(r.declareLe))
    liste.push("« Déclaré au vendeur » sera coché à la même date que l'envoi.");
  if (v(r.envoyeLe) && v(r.declareLe) && v(r.envoyeLe) < v(r.declareLe))
    liste.push("L'envoi est daté avant la déclaration.");
  if (v(r.emailRemboursementLe) && !v(r.envoyeLe))
    liste.push("L'e-mail de remboursement est noté sans envoi du colis.");
  if (v(r.remboursementVerifieLe) && !v(r.emailRemboursementLe))
    liste.push("Le remboursement est vérifié sans e-mail de remboursement noté.");
  return liste;
}

export function formulaireRetourVide(commandeId: string, articles: LigneRetour[]): FormulaireRetour {
  return {
    commandeId,
    articles,
    numeroRetour: "",
    motif: "",
    modeRetour: "",
    declareLe: "",
    envoyeLe: "",
    emailRemboursementLe: "",
    remboursementVerifieLe: "",
    transporteurId: "",
    numeroSuivi: "",
    urlEtiquette: "",
    dateLimiteEnvoi: "",
    montantAttenduSaisi: "",
    montantAnnonce: "",
    montantConstate: "",
    notes: "",
  };
}

/**
 * Valeurs de formulaire d'un retour enregistré : ses articles cochés, et les autres articles retournables de la commande
 * (`candidats`) proposés décochés, avec leur plafond.
 */
export function versFormulaireRetour(
  r: RetourSaisi,
  candidats: string[],
  plafonds: Record<string, number>,
): FormulaireRetour {
  const dansRetour = new Map(r.articles.map((a) => [a.articleId, a.quantite]));
  return {
    ...formulaireRetourVide(
      r.commandeId,
      candidats.map((id) => ({
        articleId: id,
        selectionne: dansRetour.has(id),
        quantite: String(dansRetour.get(id) ?? plafonds[id] ?? 1),
      })),
    ),
    numeroRetour: versTexte(r.numeroRetour),
    motif: versTexte(r.motif),
    modeRetour: r.modeRetour ?? "",
    declareLe: versTexte(r.declareLe),
    envoyeLe: versTexte(r.envoyeLe),
    emailRemboursementLe: versTexte(r.emailRemboursementLe),
    remboursementVerifieLe: versTexte(r.remboursementVerifieLe),
    transporteurId: versTexte(r.transporteurId),
    numeroSuivi: versTexte(r.numeroSuivi),
    urlEtiquette: versTexte(r.urlEtiquette),
    dateLimiteEnvoi: versTexte(r.dateLimiteEnvoi),
    montantAttenduSaisi: versEuros(r.montantAttenduSaisiCentimes),
    montantAnnonce: versEuros(r.montantAnnonceCentimes),
    montantConstate: versEuros(r.montantConstateCentimes),
    notes: versTexte(r.notes),
  };
}
