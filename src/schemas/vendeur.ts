// Vendeur : formulaire « Manuel », et plus tard import IA (lot 4). Plan, section 3.2 ; exigences E1 à E5.
import { z } from "zod";
import { normaliserDomaine } from "@/domaine/normalisation";
import {
  date,
  email,
  jours,
  montantEuros,
  nomObligatoire,
  seuil,
  texte,
  versEuros,
  versTexte,
} from "./commun";

export const natures = ["boutique", "place_de_marche", "vendeur_tiers", "particulier"] as const;
export const departsDelai = ["commande", "expedition", "reception_article", "reception_complete"] as const;
export const modesRetour = ["point_relais", "bureau_de_poste", "magasin", "enlevement"] as const;
export type Nature = (typeof natures)[number];

const champs = z.object({
  nom: nomObligatoire,
  siteWeb: texte,
  domaine: texte,
  nature: z.enum(natures, { error: "Choisissez une nature." }),
  delaiRetourJours: jours,
  departDelai: z.enum([...departsDelai, ""]).transform((v) => v || null),
  droitRetractationLegal: z.boolean(),
  retourGratuit: z.enum(["oui", "non", ""]).transform((v) => (v === "" ? null : v === "oui")),
  coutRetour: montantEuros,
  modesRetour: z.array(z.enum(modesRetour)),
  delaiEnvoiJours: jours,
  delaiRemboursementJours: jours,
  lienPortailRetour: texte,
  serviceClientEmail: email,
  serviceClientTelephone: texte,
  serviceClientPage: texte,
  transporteurHabituelId: texte,
  seuilBientot: seuil,
  seuilUrgent: seuil,
  notes: texte,
  politiqueSourceUrl: texte,
  politiqueVerifieeLe: date,
});

export const schemaVendeur = champs
  .superRefine((v, ctx) => {
    if (v.delaiRetourJours !== null && v.departDelai === null) {
      ctx.addIssue({
        code: "custom",
        path: ["departDelai"],
        message: "Indiquez le point de départ du délai.",
      });
    }
    if ((v.seuilBientot === null) !== (v.seuilUrgent === null)) {
      ctx.addIssue({
        code: "custom",
        path: [v.seuilBientot === null ? "seuilBientot" : "seuilUrgent"],
        message: "Indiquez les deux seuils, ou aucun.",
      });
    } else if (v.seuilBientot !== null && v.seuilUrgent !== null && v.seuilBientot <= v.seuilUrgent) {
      ctx.addIssue({
        code: "custom",
        path: ["seuilBientot"],
        message: "Le seuil « Bientôt » doit dépasser le seuil « Urgent ».",
      });
    }
  })
  .transform(({ coutRetour, seuilBientot, seuilUrgent, domaine, ...v }) => ({
    nom: v.nom,
    siteWeb: v.siteWeb,
    domaine: normaliserDomaine(domaine ?? v.siteWeb ?? "") || null,
    nature: v.nature,
    delaiRetourJours: v.delaiRetourJours,
    departDelai: v.departDelai,
    droitRetractationLegal: v.droitRetractationLegal,
    retourGratuit: v.retourGratuit,
    coutRetourCentimes: coutRetour,
    modesRetour: v.modesRetour,
    delaiEnvoiJours: v.delaiEnvoiJours,
    delaiRemboursementJours: v.delaiRemboursementJours,
    lienPortailRetour: v.lienPortailRetour,
    serviceClientEmail: v.serviceClientEmail,
    serviceClientTelephone: v.serviceClientTelephone,
    serviceClientPage: v.serviceClientPage,
    transporteurHabituelId: v.transporteurHabituelId,
    delaisRappelJours: seuilBientot !== null && seuilUrgent !== null ? [seuilBientot, seuilUrgent] : null,
    notes: v.notes,
    politiqueSourceUrl: v.politiqueSourceUrl,
    politiqueVerifieeLe: v.politiqueVerifieeLe,
  }));

export type FormulaireVendeur = z.input<typeof schemaVendeur>;
export type VendeurSaisi = z.output<typeof schemaVendeur>;

/** Droit de rétractation proposé selon la nature : faux pour un particulier (E3). */
export function droitLegalParDefaut(nature: Nature): boolean {
  return nature !== "particulier";
}

export function formulaireVendeurVide(): FormulaireVendeur {
  return {
    nom: "",
    siteWeb: "",
    domaine: "",
    nature: "boutique",
    delaiRetourJours: "",
    departDelai: "",
    droitRetractationLegal: true,
    retourGratuit: "",
    coutRetour: "",
    modesRetour: [],
    delaiEnvoiJours: "",
    delaiRemboursementJours: "",
    lienPortailRetour: "",
    serviceClientEmail: "",
    serviceClientTelephone: "",
    serviceClientPage: "",
    transporteurHabituelId: "",
    seuilBientot: "",
    seuilUrgent: "",
    notes: "",
    politiqueSourceUrl: "",
    politiqueVerifieeLe: "",
  };
}

/** Valeurs de formulaire d'un vendeur enregistré (modification). */
export function versFormulaireVendeur(v: VendeurSaisi): FormulaireVendeur {
  return {
    nom: v.nom,
    siteWeb: versTexte(v.siteWeb),
    domaine: versTexte(v.domaine),
    nature: v.nature,
    delaiRetourJours: versTexte(v.delaiRetourJours),
    departDelai: v.departDelai ?? "",
    droitRetractationLegal: v.droitRetractationLegal,
    retourGratuit: v.retourGratuit === null ? "" : v.retourGratuit ? "oui" : "non",
    coutRetour: versEuros(v.coutRetourCentimes),
    modesRetour: [...v.modesRetour],
    delaiEnvoiJours: versTexte(v.delaiEnvoiJours),
    delaiRemboursementJours: versTexte(v.delaiRemboursementJours),
    lienPortailRetour: versTexte(v.lienPortailRetour),
    serviceClientEmail: versTexte(v.serviceClientEmail),
    serviceClientTelephone: versTexte(v.serviceClientTelephone),
    serviceClientPage: versTexte(v.serviceClientPage),
    transporteurHabituelId: versTexte(v.transporteurHabituelId),
    seuilBientot: versTexte(v.delaisRappelJours?.[0] ?? null),
    seuilUrgent: versTexte(v.delaisRappelJours?.[1] ?? null),
    notes: versTexte(v.notes),
    politiqueSourceUrl: versTexte(v.politiqueSourceUrl),
    politiqueVerifieeLe: versTexte(v.politiqueVerifieeLe),
  };
}
