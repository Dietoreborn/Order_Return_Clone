import { describe, expect, it } from "vitest";
import { articleVide, colisVide, formulaireCommandeVide } from "@/schemas/commande";
import {
  apercuDesChangements,
  articlesDuColis,
  fusionnerCommande,
  rapprocherArticles,
  rapprocherCommande,
  rapprocherTransporteur,
  rapprocherVendeur,
} from "./rapprochement";

const vendeurs = [
  { id: "v1", nom: "Altitude Running", domaine: "altitude-running.exemple", archiveLe: null },
  { id: "v2", nom: "Électro Discount", domaine: null, archiveLe: "2026-10-01T08:00:00Z" },
];
const transporteurs = [
  { id: "t1", nom: "Colissimo", motifNumero: "^[0-9][A-Z][0-9]{11}$", archiveLe: null },
  { id: "t2", nom: "Mondial Relay", motifNumero: "^[0-9]{8}$", archiveLe: null },
];

describe("rapprocherVendeur (plan, 6.6)", () => {
  it("par domaine normalisé d'abord", () =>
    expect(rapprocherVendeur("Autre nom", "https://www.Altitude-Running.exemple/retours", vendeurs)).toEqual({
      trouve: vendeurs[0],
      par: "domaine",
      archive: false,
    }));
  it("puis par nom, sans casse ni accents, archivés compris", () =>
    expect(rapprocherVendeur("electro discount", null, vendeurs)).toEqual({
      trouve: vendeurs[1],
      par: "nom",
      archive: true,
    }));
  it("sinon inconnu", () =>
    expect(rapprocherVendeur("Placéo", "placeo.exemple", vendeurs)).toEqual({
      inconnu: { nom: "Placéo", domaine: "placeo.exemple" },
    }));
});

describe("rapprocherTransporteur (plan, 6.6)", () => {
  it("par nom normalisé", () =>
    expect(rapprocherTransporteur("MONDIAL-RELAY", null, transporteurs)).toEqual({
      trouve: transporteurs[1],
      par: "nom",
    }));
  it("puis par le motif du numéro de suivi", () =>
    expect(rapprocherTransporteur("La Poste", "6A12345678901", transporteurs)).toEqual({
      trouve: transporteurs[0],
      par: "motif",
    }));
  it("sinon inconnu, ou aucun si rien n'est indiqué", () => {
    expect(rapprocherTransporteur("Chronopost", null, transporteurs)).toEqual({
      inconnu: { nom: "Chronopost" },
    });
    expect(rapprocherTransporteur(null, null, transporteurs)).toEqual({ aucun: true });
  });
});

describe("apercuDesChangements (plan, 6.6)", () => {
  const actuel = { nom: "Altitude Running", delai: "30", modes: ["magasin"], notes: "à garder" };
  it("ne liste que les champs indiqués qui changent ; rien n'est effacé", () =>
    expect(
      apercuDesChangements(actuel, { nom: "Altitude Running", delai: "14", modes: ["magasin"] }),
    ).toEqual([{ champ: "delai", avant: "30", apres: "14" }]));
  it("compare les listes par leur contenu, et ignore les valeurs vides", () =>
    expect(apercuDesChangements(actuel, { modes: ["point_relais"], notes: "" })).toEqual([
      { champ: "modes", avant: ["magasin"], apres: ["point_relais"] },
    ]));
});

const articlesCommande = [
  { id: "a1", designation: "Veste coupe-vent de trail — Homme", reference: "VCV-H-M-BN" },
  { id: "a2", designation: "Collant long de course", reference: "CLC-M" },
  { id: "a3", designation: "Chaussettes de trail (lot de 3)", reference: null },
];

describe("rapprocherArticles (plan, 6.6 : articles d'un retour)", () => {
  it("référence, puis désignation, puis inclusion si un seul article correspond ; sinon non rapproché", () =>
    expect(
      rapprocherArticles(
        [
          { reference: "vcv h m bn", designation: "Veste" },
          { designation: "COLLANT LONG DE COURSE" },
          { designation: "Chaussettes" },
          { designation: "Bonnet" },
        ],
        articlesCommande,
      ).map((r) => [r.article?.id ?? null, r.par]),
    ).toEqual([
      ["a1", "reference"],
      ["a2", "designation"],
      ["a3", "inclusion"],
      [null, null],
    ]));

  it("inclusion ambiguë : non rapproché ; un article déjà pris ne l'est pas deux fois", () => {
    expect(rapprocherArticles([{ designation: "trail" }], articlesCommande)[0]!.article).toBeNull();
    expect(
      rapprocherArticles(
        [{ reference: "CLC-M" }, { designation: "Collant long de course" }],
        articlesCommande,
      ).map((r) => r.article?.id ?? null),
    ).toEqual(["a2", null]);
  });
});

describe("rapprocherCommande (plan, 6.6 : retour créé depuis « Ajouter »)", () => {
  const commandes = [
    { id: "c1", numero: "AR-48213", siteId: "v1", vendeurId: "v1", archiveLe: null },
    { id: "c2", numero: "ED 90211", siteId: "v2", vendeurId: "v2", archiveLe: null },
    { id: "c3", numero: "AR-47390", siteId: "v1", vendeurId: "v1", archiveLe: "2026-12-01T08:00:00Z" },
  ];
  it("numéro normalisé égal, avec le même vendeur s'il est donné ; jamais une commande archivée", () => {
    expect(rapprocherCommande("ar 48213", "Altitude Running", commandes, vendeurs)?.id).toBe("c1");
    expect(rapprocherCommande("ED-90211", null, commandes, vendeurs)?.id).toBe("c2");
    expect(rapprocherCommande("AR-48213", "Électro Discount", commandes, vendeurs)).toBeNull();
    expect(rapprocherCommande("AR-47390", null, commandes, vendeurs)).toBeNull();
    expect(rapprocherCommande(null, "Altitude Running", commandes, vendeurs)).toBeNull();
  });
});

describe("articlesDuColis (plan, 6.6 : colis d'une commande)", () => {
  it("par référence, à défaut par désignation exacte ; les entrées inconnues sont rendues", () =>
    expect(
      articlesDuColis(
        ["clc-m", "Veste coupe-vent de trail — Homme", "Gants"],
        [
          { designation: "Veste coupe-vent de trail — Homme", reference: "VCV-H-M-BN" },
          { designation: "Collant long de course", reference: "CLC-M" },
        ],
      ),
    ).toEqual({ indices: [1, 0], inconnus: ["Gants"] }));
});

describe("fusionnerCommande (lot 4, D5 : modification, rien n'est supprimé)", () => {
  const actuel = {
    ...formulaireCommandeVide("2026-11-28"),
    siteId: "v1",
    numero: "AR-48213",
    montantTotal: "189,90",
    colis: [{ ...colisVide("k1"), id: "x1", transporteurId: "t1", numeroSuivi: "6A12345678901" }],
    articles: [
      {
        ...articleVide(),
        id: "a1",
        colis: "k1",
        designation: "Veste coupe-vent de trail — Homme",
        reference: "VCV-H-M-BN",
        prixUnitaire: "129,90",
      },
      { ...articleVide(), id: "a2", colis: "", designation: "Collant long de course", reference: "CLC-M" },
    ],
  };

  it("complète l'en-tête, les articles reconnus et le colis reconnu par son numéro ; ajoute le nouveau colis", () => {
    const { valeurs, changements } = fusionnerCommande(actuel, {
      entete: { montantTotal: "189,90", dateLimiteAnnoncee: "2027-01-13", numero: "" },
      colis: [
        { ...colisVide("ia-1"), numeroSuivi: "6a12345678901", dateLivraisonPrevue: "2026-12-05" },
        { ...colisVide("ia-2"), transporteurId: "t2", numeroSuivi: "48291034" },
      ],
      articles: [
        {
          ...articleVide(),
          colis: "ia-2",
          designation: "Collant long de course",
          reference: "CLC-M",
          prixUnitaire: "60,00",
        },
        {
          ...articleVide(),
          colis: "ia-1",
          designation: "Veste coupe-vent de trail — Homme",
          prixUnitaire: "99,00",
        },
        { ...articleVide(), colis: "ia-2", designation: "Gilet d'hydratation 5 L", prixUnitaire: "75,00" },
      ],
    });
    expect(valeurs.numero).toBe("AR-48213");
    expect(valeurs.dateLimiteAnnoncee).toBe("2027-01-13");
    expect(valeurs.colis.map((k) => [k.cle, k.id, k.numeroSuivi, k.dateLivraisonPrevue])).toEqual([
      ["k1", "x1", "6A12345678901", "2026-12-05"],
      ["ia-2", "", "48291034", ""],
    ]);
    expect(valeurs.articles.map((a) => [a.id, a.designation, a.colis, a.prixUnitaire])).toEqual([
      // Prix déjà renseigné : jamais remplacé.
      ["a1", "Veste coupe-vent de trail — Homme", "k1", "129,90"],
      ["a2", "Collant long de course", "ia-2", "60,00"],
      ["", "Gilet d'hydratation 5 L", "ia-2", "75,00"],
    ]);
    expect(changements).toEqual([
      { libelle: "Date limite annoncée", avant: "", apres: "2027-01-13" },
      { libelle: "Colis 6A12345678901 — Livraison prévue", avant: "", apres: "2026-12-05" },
      { libelle: "Colis ajouté", avant: "", apres: "48291034" },
      { libelle: "Collant long de course — Prix unitaire", avant: "", apres: "60,00" },
      { libelle: "Collant long de course — Colis", avant: "", apres: "48291034" },
      { libelle: "Article ajouté", avant: "", apres: "Gilet d'hydratation 5 L × 1" },
    ]);
  });

  it("création : la ligne d'article vide du formulaire est remplacée", () => {
    const { valeurs } = fusionnerCommande(formulaireCommandeVide("2026-12-17"), {
      entete: { siteId: "v1" },
      colis: [],
      articles: [{ ...articleVide(), designation: "Gilet" }],
    });
    expect(valeurs.articles.map((a) => a.designation)).toEqual(["Gilet"]);
    expect(valeurs.siteId).toBe("v1");
  });
});
