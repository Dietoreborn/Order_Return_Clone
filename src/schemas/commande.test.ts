import { describe, expect, it } from "vitest";
import {
  articleVide,
  colisVide,
  formulaireCommandeVide,
  schemaCommande,
  versFormulaireCommande,
  type FormulaireCommande,
} from "./commande";

/** AR-48213 des maquettes : deux articles dans un colis Colissimo. */
const ar48213: FormulaireCommande = {
  ...formulaireCommandeVide("2026-12-01"),
  siteId: "v-altitude",
  numero: " AR-48213 ",
  dateCommande: "2026-11-28",
  montantTotal: "189,90",
  fraisLivraison: "0",
  colis: [
    {
      ...colisVide("c1"),
      transporteurId: "t-colissimo",
      numeroSuivi: "6A12345678901",
      dateExpedition: "2026-12-02",
    },
  ],
  articles: [
    {
      ...articleVide(),
      colis: "c1",
      designation: "Veste coupe-vent de trail — Homme",
      reference: "VCV-H-M-BN",
      variante: "M — Bleu nuit",
      prixUnitaire: "129.90",
    },
    {
      ...articleVide(),
      colis: "c1",
      designation: "Collant long de course",
      reference: "CLC-M",
      variante: "M",
      prixUnitaire: "60",
    },
  ],
};

const erreurs = (valeurs: unknown) => {
  const r = schemaCommande.safeParse(valeurs);
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
};

describe("schemaCommande (plan, 3.2 et 6.3)", () => {
  it("lit AR-48213 : vendeur = site par défaut, montants en centimes, euro, articles attendus", () =>
    expect(schemaCommande.parse(ar48213)).toEqual({
      siteId: "v-altitude",
      vendeurId: "v-altitude",
      numero: "AR-48213",
      lien: null,
      dateCommande: "2026-11-28",
      montantTotalCentimes: 18990,
      fraisLivraisonCentimes: 0,
      devise: "EUR",
      dateLimiteAnnoncee: null,
      notes: null,
      colis: [
        {
          id: null,
          cle: "c1",
          transporteurId: "t-colissimo",
          numeroSuivi: "6A12345678901",
          codePostal: null,
          urlRetrait: null,
          dateExpedition: "2026-12-02",
          dateLivraisonPrevue: null,
          dateReception: null,
        },
      ],
      articles: [
        {
          id: null,
          colis: "c1",
          designation: "Veste coupe-vent de trail — Homme",
          reference: "VCV-H-M-BN",
          variante: "M — Bleu nuit",
          quantite: 1,
          prixUnitaireCentimes: 12990,
          statut: "attendu",
          dateReception: null,
          excluRetractation: false,
        },
        {
          id: null,
          colis: "c1",
          designation: "Collant long de course",
          reference: "CLC-M",
          variante: "M",
          quantite: 1,
          prixUnitaireCentimes: 6000,
          statut: "attendu",
          dateReception: null,
          excluRetractation: false,
        },
      ],
    }));

  it("garde un vendeur distinct du site (place de marché) et met la devise en majuscules", () => {
    const r = schemaCommande.parse({ ...ar48213, vendeurId: "v-tiers", devise: " gbp " });
    expect([r.vendeurId, r.devise]).toEqual(["v-tiers", "GBP"]);
  });

  it("chaque erreur a son message en français", () => {
    expect(erreurs({ ...ar48213, siteId: "", dateCommande: "" })).toEqual({
      siteId: "Choisissez le site de la commande.",
      dateCommande: "La date de commande est obligatoire.",
    });
    expect(erreurs({ ...ar48213, articles: [] })).toEqual({ articles: "Ajoutez au moins un article." });
    expect(
      erreurs({
        ...ar48213,
        lien: "www.altitude-running.exemple/commande",
        montantTotal: "12,999",
        devise: "euro",
        articles: [{ ...articleVide(), designation: " ", quantite: "0" }],
      }),
    ).toEqual({
      lien: "L'adresse doit commencer par https:// ou http://",
      montantTotal: "Montant invalide (exemple : 4,90).",
      devise: "Code de devise à trois lettres (EUR).",
      "articles.0.designation": "La désignation est obligatoire.",
      "articles.0.quantite": "Quantité entière supérieure à 0.",
    });
  });

  it("un article reçu ou conservé exige sa date ; un article attendu ou annulé n'en garde pas", () => {
    expect(erreurs({ ...ar48213, articles: [{ ...ar48213.articles[0]!, statut: "recu" }] })).toEqual({
      "articles.0.dateReception": "Indiquez la date de réception.",
    });
    const r = schemaCommande.parse({
      ...ar48213,
      articles: [{ ...ar48213.articles[0]!, statut: "annule", dateReception: "2026-12-05" }],
    });
    expect(r.articles[0]!.dateReception).toBeNull();
  });

  it("un article ne peut désigner qu'un colis de la commande", () =>
    expect(erreurs({ ...ar48213, articles: [{ ...ar48213.articles[0]!, colis: "c9" }] })).toEqual({
      "articles.0.colis": "Colis inconnu dans cette commande.",
    }));

  it("versFormulaireCommande rend les valeurs d'une commande enregistrée (aller-retour)", () => {
    const saisie = schemaCommande.parse({ ...ar48213, vendeurId: "v-tiers" });
    const enregistree = {
      ...saisie,
      colis: saisie.colis.map((c) => ({ ...c, id: "colis-1", cle: "colis-1" })),
      articles: saisie.articles.map((a, i) => ({ ...a, id: `article-${i}`, colis: "colis-1" })),
    };
    const formulaire = versFormulaireCommande(enregistree);
    expect(formulaire.montantTotal).toBe("189,90");
    expect(formulaire.articles[0]!.prixUnitaire).toBe("129,90");
    expect(schemaCommande.parse(formulaire)).toEqual(enregistree);
  });
});
