import { describe, expect, it } from "vitest";
import { articleVide, colisVide, formulaireCommandeVide, type FormulaireCommande } from "@/schemas/commande";
import { analyserCommande, type ContexteImportCommande } from "./analyse-commande";
import { gabaritCommande } from "./prompts";

/** Exemple de la section 6.4 du plan (AR-48213). */
const exemple = {
  type: "commande",
  version_schema: 1,
  site: { nom: "Altitude Running", domaine: "altitude-running.exemple" },
  vendeur: { nom: "Altitude Running", domaine: "altitude-running.exemple" },
  numero: "AR-48213",
  lien: null,
  date_commande: "2026-11-28",
  montant_total: 189.9,
  frais_livraison: 0,
  devise: "EUR",
  date_limite_retour_annoncee: null,
  articles: [
    {
      designation: "Veste coupe-vent de trail — Homme",
      reference: "VCV-H-M-BN",
      variante: "M — Bleu nuit",
      quantite: 1,
      prix_unitaire: 129.9,
    },
    {
      designation: "Collant long de course",
      reference: "CLC-M",
      variante: "M",
      quantite: 1,
      prix_unitaire: 60,
    },
  ],
  colis: [
    {
      transporteur: "Colissimo",
      numero_suivi: "6A12345678901",
      url_retrait: null,
      date_expedition: "2026-12-02",
      date_livraison_prevue: "2026-12-05",
      date_livraison: null,
      articles: ["VCV-H-M-BN", "CLC-M"],
    },
  ],
  notes: null,
  remarques: null,
};
type Exemple = typeof exemple & Record<string, unknown>;
const avec = (modif: (o: Exemple) => void) => {
  const copie = structuredClone(exemple) as Exemple;
  modif(copie);
  return copie;
};
const json = (o: unknown) => "Voici le JSON :\n```json\n" + JSON.stringify(o, null, 2) + "\n```";

const vendeurs = [
  { id: "v1", nom: "Altitude Running", domaine: "altitude-running.exemple", archiveLe: null },
  { id: "v2", nom: "Placéo", domaine: "placeo.exemple", archiveLe: null },
  { id: "v3", nom: "Cycles Rhône Pro", domaine: null, archiveLe: null },
];
const transporteurs = [
  { id: "t1", nom: "Colissimo", motifNumero: "^[0-9][A-Z][0-9]{11}$", archiveLe: null },
  { id: "t2", nom: "Mondial Relay", motifNumero: "^[0-9]{8}$", archiveLe: null },
];
const creation: ContexteImportCommande = {
  actuel: formulaireCommandeVide("2026-12-17"),
  commandeId: null,
  vendeurs,
  transporteurs,
  commandes: [],
};
const analyser = (o: unknown, contexte: Partial<ContexteImportCommande> = {}) =>
  analyserCommande(json(o), { ...creation, ...contexte });

describe("analyserCommande : refus et erreurs (critères 2 et 3)", () => {
  it("un JSON « retour » est refusé dans l'onglet de la commande", () =>
    expect(analyser({ type: "retour", version_schema: 1 })).toEqual({
      ok: false,
      erreurs: ["Ce JSON décrit un retour, pas une commande"],
    }));

  it("liste toutes les erreurs, en français, avec le nom des champs", () => {
    const r = analyser(
      avec((o) => {
        o.date_commande = "28 novembre";
        o.articles[1]!.prix_unitaire = "60,00" as never;
      }),
    );
    expect(r).toEqual({
      ok: false,
      erreurs: [
        "Date de commande : date attendue au format AAAA-MM-JJ, par exemple 2026-12-17",
        "Article 2 — Prix unitaire : nombre attendu avec un point, par exemple 24.90",
      ],
    });
  });
});

describe("analyserCommande : création", () => {
  it("pré-remplit le formulaire : site reconnu, articles rattachés au colis, transporteur reconnu", () => {
    const r = analyser(exemple);
    if (!r.ok) throw new Error(r.erreurs.join("\n"));
    expect(r.valeurs).toMatchObject({
      siteId: "v1",
      vendeurId: "",
      numero: "AR-48213",
      dateCommande: "2026-11-28",
      montantTotal: "189,90",
      fraisLivraison: "0,00",
      devise: "EUR",
    });
    expect(
      r.valeurs.colis.map((k) => [k.cle, k.transporteurId, k.numeroSuivi, k.dateLivraisonPrevue]),
    ).toEqual([["ia-1", "t1", "6A12345678901", "2026-12-05"]]);
    expect(r.valeurs.articles.map((a) => [a.designation, a.colis, a.prixUnitaire, a.statut])).toEqual([
      ["Veste coupe-vent de trail — Homme", "ia-1", "129,90", "attendu"],
      ["Collant long de course", "ia-1", "60,00", "attendu"],
    ]);
    expect(r.site).toMatchObject({ trouve: { id: "v1" }, par: "domaine" });
    expect(r.vendeur).toBeNull();
    expect(r.transporteurs).toEqual([
      { cle: "ia-1", rapprochement: { trouve: transporteurs[0], par: "nom" } },
    ]);
    expect(r.champsPreRemplis).toEqual(
      expect.arrayContaining([
        "siteId",
        "numero",
        "montantTotal",
        "articles.0.designation",
        "colis.0.transporteurId",
      ]),
    );
    expect(r.champsPreRemplis).not.toContain("vendeurId");
    expect(r.avertissements).toEqual([]);
  });

  it("place de marché : le vendeur tiers est rapproché à part", () => {
    const r = analyser(
      avec((o) => {
        o.site = { nom: "Placéo", domaine: "placeo.exemple" };
        o.vendeur = { nom: "cycles rhone pro", domaine: null } as never;
      }),
    );
    expect(r.ok && [r.valeurs.siteId, r.valeurs.vendeurId]).toEqual(["v2", "v3"]);
    expect(r.ok && r.vendeur).toMatchObject({ trouve: { id: "v3" }, par: "nom" });
  });

  it("critère 4 : vendeur inconnu, à créer avec son nom et son domaine ; le site reste à choisir", () => {
    const r = analyser(
      avec((o) => (o.site = o.vendeur = { nom: "Trail Market", domaine: "www.trail-market.exemple" })),
    );
    expect(r.ok && r.site).toEqual({ inconnu: { nom: "Trail Market", domaine: "trail-market.exemple" } });
    expect(r.ok && r.valeurs.siteId).toBe("");
  });

  it("transporteur inconnu : le colis garde son numéro, la création est proposée (D3)", () => {
    // Numéro au format d'aucun transporteur enregistré (sinon le motif le reconnaîtrait, plan 6.6).
    const r = analyser(
      avec((o) => {
        o.colis[0]!.transporteur = "DPD";
        o.colis[0]!.numero_suivi = "09876543210987";
      }),
    );
    expect(r.ok && r.transporteurs).toEqual([{ cle: "ia-1", rapprochement: { inconnu: { nom: "DPD" } } }]);
    expect(r.ok && r.valeurs.colis[0]!.numeroSuivi).toBe("09876543210987");
  });

  it("colis livré (D4) : ses articles sont reçus à sa date", () => {
    const r = analyser(avec((o) => (o.colis[0]!.date_livraison = "2026-12-05" as never)));
    expect(r.ok && r.valeurs.articles.map((a) => [a.statut, a.dateReception])).toEqual([
      ["recu", "2026-12-05"],
      ["recu", "2026-12-05"],
    ]);
  });

  it("avertissements : exemples du gabarit laissés, article de colis inconnu, commande déjà enregistrée", () => {
    const r = analyser(
      avec((o) => {
        o.lien = gabaritCommande.lien as never;
        o.articles[1]!.prix_unitaire = gabaritCommande.articles[0]!.prix_unitaire as never;
        o.colis[0]!.articles = ["VCV-H-M-BN", "Gants"];
      }),
      { commandes: [{ id: "c9", numero: "ar 48213", siteId: "v1", vendeurId: "v1", archiveLe: null }] },
    );
    expect(r.ok && r.avertissements).toEqual([
      "L'IA a laissé le texte d'exemple du gabarit pour : Lien de la commande, Article 2 — Prix unitaire. Ces champs restent à remplir.",
      "Colis 1 : « Gants » ne correspond à aucun article de la commande.",
      "La commande AR-48213 est déjà enregistrée : pour la compléter, ouvrez-la puis « Modifier ».",
    ]);
  });
});

describe("analyserCommande : modification (critère 5, D5)", () => {
  const actuel: FormulaireCommande = {
    ...formulaireCommandeVide("2026-11-28"),
    siteId: "v1",
    numero: "AR-48213",
    dateCommande: "2026-11-28",
    montantTotal: "189,90",
    colis: [],
    articles: [
      {
        ...articleVide(),
        id: "a1",
        designation: "Veste coupe-vent de trail — Homme",
        reference: "VCV-H-M-BN",
      },
      { ...articleVide(), id: "a2", designation: "Collant long de course", reference: "CLC-M" },
    ],
  };

  it("l'e-mail d'expédition ajoute le colis ; une valeur nulle n'efface rien ; l'aperçu liste les changements", () => {
    const r = analyser(
      avec((o) => {
        o.numero = null as never;
        o.montant_total = null as never;
        o.date_limite_retour_annoncee = "2027-01-13" as never;
        o.articles = o.articles.map((a) => ({ ...a, prix_unitaire: null })) as never;
      }),
      { actuel, commandeId: "c1" },
    );
    if (!r.ok) throw new Error(r.erreurs.join("\n"));
    expect([r.valeurs.numero, r.valeurs.montantTotal]).toEqual(["AR-48213", "189,90"]);
    expect(r.valeurs.articles.map((a) => [a.id, a.colis])).toEqual([
      ["a1", "ia-1"],
      ["a2", "ia-1"],
    ]);
    expect(r.changements).toEqual([
      { libelle: "Frais de livraison", avant: "", apres: "0,00" },
      { libelle: "Date limite annoncée", avant: "", apres: "2027-01-13" },
      { libelle: "Colis ajouté", avant: "", apres: "6A12345678901" },
      { libelle: "Veste coupe-vent de trail — Homme — Variante", avant: "", apres: "M — Bleu nuit" },
      { libelle: "Veste coupe-vent de trail — Homme — Colis", avant: "", apres: "6A12345678901" },
      { libelle: "Collant long de course — Variante", avant: "", apres: "M" },
      { libelle: "Collant long de course — Colis", avant: "", apres: "6A12345678901" },
    ]);
    // Le site est le même : aucun avertissement de doublon pour la commande en cours de modification.
    expect(r.avertissements).toEqual([]);
  });

  it("un colis déjà connu (même numéro) n'est pas ajouté deux fois", () => {
    const avecColis = { ...actuel, colis: [{ ...colisVide("k1"), id: "x1", numeroSuivi: "6A12345678901" }] };
    const r = analyser(exemple, { actuel: avecColis, commandeId: "c1" });
    expect(r.ok && r.valeurs.colis.map((k) => k.cle)).toEqual(["k1"]);
  });
});
