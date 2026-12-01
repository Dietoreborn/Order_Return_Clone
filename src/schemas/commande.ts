// Commande : formulaire « Manuel » (lot 2), et plus tard import IA (lot 4). Plan, sections 3.2 et 6.3.
// Les valeurs saisies sont du texte ; elles sont converties ici (centimes, dates) et validées en français.
import { z } from "zod";
import { lireDate } from "@/domaine/dates";
import type { DateCalendaire } from "@/domaine/types";
import { adresseWeb, date, montantEuros, texte, versEuros, versTexte } from "./commun";

export const statutsArticle = ["attendu", "recu", "annule", "conserve"] as const;

const dateObligatoire = z.string().transform((s, ctx): DateCalendaire => {
  try {
    return lireDate(s.trim());
  } catch {
    ctx.addIssue({ code: "custom", message: "La date de commande est obligatoire." });
    return z.NEVER;
  }
});

const quantite = z.string().transform((s, ctx): number => {
  const t = s.trim();
  if (!/^\d+$/.test(t) || Number(t) < 1) {
    ctx.addIssue({ code: "custom", message: "Quantité entière supérieure à 0." });
    return z.NEVER;
  }
  return Number(t);
});

const devise = z.string().transform((s, ctx): string => {
  const t = s.trim().toUpperCase() || "EUR";
  if (!/^[A-Z]{3}$/.test(t)) {
    ctx.addIssue({ code: "custom", message: "Code de devise à trois lettres (EUR)." });
    return z.NEVER;
  }
  return t;
});

/** Identifiant d'une ligne déjà enregistrée ; vide pour une nouvelle ligne. */
const identifiant = z.string().transform((s) => s || null);

const schemaColis = z.object({
  id: identifiant,
  /** Clé du colis dans le formulaire, reprise par ses articles. */
  cle: z.string().min(1),
  transporteurId: texte,
  numeroSuivi: texte,
  codePostal: texte,
  urlRetrait: adresseWeb,
  dateExpedition: date,
  dateLivraisonPrevue: date,
  dateReception: date,
});

const schemaArticle = z
  .object({
    id: identifiant,
    /** Clé du colis qui le transporte ; vide si aucun. */
    colis: texte,
    designation: z.string().trim().min(1, { error: "La désignation est obligatoire." }),
    reference: texte,
    variante: texte,
    quantite,
    prixUnitaire: montantEuros,
    statut: z.enum(statutsArticle),
    dateReception: date,
    excluRetractation: z.boolean(),
  })
  .superRefine((a, ctx) => {
    if ((a.statut === "recu" || a.statut === "conserve") && a.dateReception === null) {
      ctx.addIssue({ code: "custom", path: ["dateReception"], message: "Indiquez la date de réception." });
    }
  })
  .transform(({ prixUnitaire, dateReception, ...a }) => ({
    id: a.id,
    colis: a.colis,
    designation: a.designation,
    reference: a.reference,
    variante: a.variante,
    quantite: a.quantite,
    prixUnitaireCentimes: prixUnitaire,
    statut: a.statut,
    dateReception: a.statut === "recu" || a.statut === "conserve" ? dateReception : null,
    excluRetractation: a.excluRetractation,
  }));

export const schemaCommande = z
  .object({
    siteId: z.string().min(1, { error: "Choisissez le site de la commande." }),
    /** Vide : le vendeur est le site (H8). */
    vendeurId: z.string(),
    numero: texte,
    lien: adresseWeb,
    dateCommande: dateObligatoire,
    montantTotal: montantEuros,
    fraisLivraison: montantEuros,
    devise,
    dateLimiteAnnoncee: date,
    notes: texte,
    colis: z.array(schemaColis),
    articles: z.array(schemaArticle).min(1, { error: "Ajoutez au moins un article." }),
  })
  .superRefine((c, ctx) => {
    const cles = new Set(c.colis.map((k) => k.cle));
    c.articles.forEach((a, i) => {
      if (a.colis !== null && !cles.has(a.colis)) {
        ctx.addIssue({
          code: "custom",
          path: ["articles", i, "colis"],
          message: "Colis inconnu dans cette commande.",
        });
      }
    });
  })
  .transform(({ montantTotal, fraisLivraison, ...c }) => ({
    siteId: c.siteId,
    vendeurId: c.vendeurId || c.siteId,
    numero: c.numero,
    lien: c.lien,
    dateCommande: c.dateCommande,
    montantTotalCentimes: montantTotal,
    fraisLivraisonCentimes: fraisLivraison,
    devise: c.devise,
    dateLimiteAnnoncee: c.dateLimiteAnnoncee,
    notes: c.notes,
    colis: c.colis,
    articles: c.articles,
  }));

export type FormulaireCommande = z.input<typeof schemaCommande>;
export type CommandeSaisie = z.output<typeof schemaCommande>;
export type FormulaireArticle = FormulaireCommande["articles"][number];
export type FormulaireColis = FormulaireCommande["colis"][number];

export function colisVide(cle: string): FormulaireColis {
  return {
    id: "",
    cle,
    transporteurId: "",
    numeroSuivi: "",
    codePostal: "",
    urlRetrait: "",
    dateExpedition: "",
    dateLivraisonPrevue: "",
    dateReception: "",
  };
}

export function articleVide(): FormulaireArticle {
  return {
    id: "",
    colis: "",
    designation: "",
    reference: "",
    variante: "",
    quantite: "1",
    prixUnitaire: "",
    statut: "attendu",
    dateReception: "",
    excluRetractation: false,
  };
}

/** Formulaire d'une nouvelle commande : passée aujourd'hui, un article, aucun colis. */
export function formulaireCommandeVide(dateDuJour: string): FormulaireCommande {
  return {
    siteId: "",
    vendeurId: "",
    numero: "",
    lien: "",
    dateCommande: dateDuJour,
    montantTotal: "",
    fraisLivraison: "",
    devise: "EUR",
    dateLimiteAnnoncee: "",
    notes: "",
    colis: [],
    articles: [articleVide()],
  };
}

/** Valeurs de formulaire d'une commande enregistrée (modification). */
export function versFormulaireCommande(c: CommandeSaisie): FormulaireCommande {
  return {
    siteId: c.siteId,
    vendeurId: c.vendeurId === c.siteId ? "" : c.vendeurId,
    numero: versTexte(c.numero),
    lien: versTexte(c.lien),
    dateCommande: c.dateCommande,
    montantTotal: versEuros(c.montantTotalCentimes),
    fraisLivraison: versEuros(c.fraisLivraisonCentimes),
    devise: c.devise,
    dateLimiteAnnoncee: versTexte(c.dateLimiteAnnoncee),
    notes: versTexte(c.notes),
    colis: c.colis.map((k) => ({
      id: versTexte(k.id),
      cle: k.cle,
      transporteurId: versTexte(k.transporteurId),
      numeroSuivi: versTexte(k.numeroSuivi),
      codePostal: versTexte(k.codePostal),
      urlRetrait: versTexte(k.urlRetrait),
      dateExpedition: versTexte(k.dateExpedition),
      dateLivraisonPrevue: versTexte(k.dateLivraisonPrevue),
      dateReception: versTexte(k.dateReception),
    })),
    articles: c.articles.map((a) => ({
      id: versTexte(a.id),
      colis: versTexte(a.colis),
      designation: a.designation,
      reference: versTexte(a.reference),
      variante: versTexte(a.variante),
      quantite: String(a.quantite),
      prixUnitaire: versEuros(a.prixUnitaireCentimes),
      statut: a.statut,
      dateReception: versTexte(a.dateReception),
      excluRetractation: a.excluRetractation,
    })),
  };
}
