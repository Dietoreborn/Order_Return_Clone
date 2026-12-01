// Réglages (reglages.html) : seuils « Bientôt » et « Urgent », code postal de livraison, retard de remboursement
// toléré et délai de vérification (plan, 3.2 et 4.7). « Heure d'envoi » est masquée (plan, 7.7).
import { z } from "zod";
import type { Reglages } from "@/donnees/depot";
import { jours, seuil } from "./commun";

const obligatoire = <T extends z.ZodType<number | null, string>>(champ: T, message: string) =>
  champ.refine((n) => n !== null, { error: message });

export const schemaReglages = z
  .object({
    seuilBientot: obligatoire(seuil, "Nombre de jours supérieur à 0."),
    seuilUrgent: obligatoire(seuil, "Nombre de jours supérieur à 0."),
    codePostal: z
      .string()
      .trim()
      .refine((s) => s === "" || /^\d{5}$/.test(s), { error: "Cinq chiffres, par exemple 69003." }),
    margeRemboursementJours: obligatoire(jours, "Nombre de jours entier, positif ou nul."),
    delaiVerificationJours: obligatoire(jours, "Nombre de jours entier, positif ou nul."),
  })
  .superRefine((r, ctx) => {
    if (r.seuilBientot !== null && r.seuilUrgent !== null && r.seuilBientot <= r.seuilUrgent)
      ctx.addIssue({
        code: "custom",
        path: ["seuilBientot"],
        message: "Le seuil « Bientôt » doit dépasser le seuil « Urgent ».",
      });
  })
  .transform((r): Reglages => ({
    delaisRappelJours: [r.seuilBientot!, r.seuilUrgent!],
    codePostal: r.codePostal || null,
    margeRemboursementJours: r.margeRemboursementJours!,
    delaiVerificationJours: r.delaiVerificationJours!,
  }));

export type FormulaireReglages = z.input<typeof schemaReglages>;

export function versFormulaireReglages(r: Reglages): FormulaireReglages {
  return {
    seuilBientot: String(Math.max(...r.delaisRappelJours)),
    seuilUrgent: String(Math.min(...r.delaisRappelJours)),
    codePostal: r.codePostal ?? "",
    margeRemboursementJours: String(r.margeRemboursementJours),
    delaiVerificationJours: String(r.delaiVerificationJours),
  };
}
