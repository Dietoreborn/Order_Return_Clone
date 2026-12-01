// Champs de formulaire partagés : les valeurs saisies sont du texte, converties et validées ici, en français.
import { z } from "zod";
import { lireDate } from "@/domaine/dates";
import { versCentimes } from "@/domaine/montants";
import type { Centimes, DateCalendaire } from "@/domaine/types";

/** Texte facultatif : espaces retirés, vide → null. */
export const texte = z.string().transform((s) => s.trim() || null);

export const nomObligatoire = z.string().trim().min(1, { error: "Le nom est obligatoire." });

function entier(message: string, minimum: number) {
  return z.string().transform((s, ctx): number | null => {
    const t = s.trim();
    if (!t) return null;
    if (!/^\d+$/.test(t) || Number(t) < minimum) {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    }
    return Number(t);
  });
}

/** Nombre de jours facultatif, entier ≥ 0. */
export const jours = entier("Nombre de jours entier, positif ou nul.", 0);
/** Seuil de rappel facultatif, entier > 0. */
export const seuil = entier("Nombre de jours supérieur à 0.", 1);

/** Montant facultatif en euros (« 4,90 » ou « 4.90 ») → centimes. */
export const montantEuros = z.string().transform((s, ctx): Centimes | null => {
  const t = s.trim();
  if (!t) return null;
  if (!/^\d+([.,]\d{1,2})?$/.test(t)) {
    ctx.addIssue({ code: "custom", message: "Montant invalide (exemple : 4,90)." });
    return z.NEVER;
  }
  return versCentimes(Number(t.replace(",", ".")));
});

/** Date facultative « AAAA-MM-JJ » (celle d'un champ de type date). */
export const date = z.string().transform((s, ctx): DateCalendaire | null => {
  const t = s.trim();
  if (!t) return null;
  try {
    return lireDate(t);
  } catch {
    ctx.addIssue({ code: "custom", message: "Date invalide (format AAAA-MM-JJ)." });
    return z.NEVER;
  }
});

/** Adresse e-mail facultative. */
export const email = z.string().transform((s, ctx): string | null => {
  const t = s.trim();
  if (!t) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) {
    ctx.addIssue({ code: "custom", message: "Adresse e-mail invalide." });
    return z.NEVER;
  }
  return t;
});

/** Retour inverse pour remplir un formulaire. */
export const versTexte = (v: string | number | null): string => (v === null ? "" : String(v));

/** 490 → « 4,90 ». */
export const versEuros = (c: Centimes | null): string =>
  c === null ? "" : `${Math.floor(c / 100)},${String(c % 100).padStart(2, "0")}`;

/** Adresse web facultative : https:// ou http://. */
export const adresseWeb = z.string().transform((s, ctx): string | null => {
  const t = s.trim();
  if (!t) return null;
  if (!/^https?:\/\/\S+$/i.test(t)) {
    ctx.addIssue({ code: "custom", message: "L'adresse doit commencer par https:// ou http://" });
    return z.NEVER;
  }
  return t;
});
