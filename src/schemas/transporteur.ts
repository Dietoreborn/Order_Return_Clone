// Transporteur : formulaire « Manuel » (plan, section 3.2 ; exigence E6).
import { z } from "zod";
import { nomObligatoire, texte, versTexte } from "./commun";

const modele = z.string().transform((s, ctx): string | null => {
  const t = s.trim();
  if (!t) return null;
  if (!/^https?:\/\//i.test(t)) {
    ctx.addIssue({ code: "custom", message: "L'adresse doit commencer par https:// ou http://" });
    return z.NEVER;
  }
  if (!t.includes("{numero}")) {
    ctx.addIssue({ code: "custom", message: "Le modèle doit contenir {numero}" });
    return z.NEVER;
  }
  return t;
});

const motif = z.string().transform((s, ctx): string | null => {
  const t = s.trim();
  if (!t) return null;
  try {
    new RegExp(t);
    return t;
  } catch {
    ctx.addIssue({ code: "custom", message: "Expression régulière invalide." });
    return z.NEVER;
  }
});

export const schemaTransporteur = z.object({
  nom: nomObligatoire,
  modeleUrlSuivi: modele,
  motifNumero: motif,
  serviceClient: texte,
  notes: texte,
});

export type FormulaireTransporteur = z.input<typeof schemaTransporteur>;
export type TransporteurSaisi = z.output<typeof schemaTransporteur>;

export function formulaireTransporteurVide(): FormulaireTransporteur {
  return { nom: "", modeleUrlSuivi: "", motifNumero: "", serviceClient: "", notes: "" };
}

export function versFormulaireTransporteur(t: TransporteurSaisi): FormulaireTransporteur {
  return {
    nom: t.nom,
    modeleUrlSuivi: versTexte(t.modeleUrlSuivi),
    motifNumero: versTexte(t.motifNumero),
    serviceClient: versTexte(t.serviceClient),
    notes: versTexte(t.notes),
  };
}
