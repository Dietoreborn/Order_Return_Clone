import { describe, expect, it } from "vitest";
import { lireDate } from "@/domaine/dates";
import type { Commande, Vendeur } from "@/donnees/depot";
import { formulaireVendeurVide, schemaVendeur, type FormulaireVendeur } from "@/schemas/vendeur";
import {
  enteteCommande,
  libelleStatutCommande,
  ligneArticle,
  ligneColis,
  politiqueResumee,
  trierCartes,
  vueCarteCommande,
  vueEcheance,
} from "./libelles-commande";

const d = lireDate;
const nb = " ";
/** Date des maquettes. */
const aujourdhui = d("2026-12-17");
const seuils = [7, 2];

const vendeur = (id: string, valeurs: Partial<FormulaireVendeur>): Vendeur => ({
  ...schemaVendeur.parse({ ...formulaireVendeurVide(), ...valeurs }),
  id,
  archiveLe: null,
});
const altitude = vendeur("v-alt", {
  nom: "Altitude Running",
  siteWeb: "https://www.altitude-running.exemple",
  delaiRetourJours: "14",
  departDelai: "reception_complete",
  retourGratuit: "oui",
  modesRetour: ["point_relais", "bureau_de_poste"],
  delaiRemboursementJours: "10",
});
const placeo = vendeur("v-plc", {
  nom: "Placéo",
  nature: "place_de_marche",
  siteWeb: "https://placeo.exemple",
});
const cyclesRhone = vendeur("v-crp", {
  nom: "Cycles Rhône Pro",
  nature: "vendeur_tiers",
  delaiRetourJours: "30",
  departDelai: "reception_article",
});
const particulier = vendeur("v-jr", {
  nom: "Julien R.",
  nature: "particulier",
  droitRetractationLegal: false,
});
const electro = vendeur("v-ed", { nom: "Électro Discount" });

type Article = Commande["articles"][number];
const article = (id: string, p: Partial<Article>): Article => ({
  id,
  colis: null,
  designation: "Article",
  reference: null,
  variante: null,
  quantite: 1,
  prixUnitaireCentimes: null,
  statut: "attendu",
  dateReception: null,
  excluRetractation: false,
  ...p,
});
const commande = (p: Partial<Commande>): Commande => ({
  id: "c",
  siteId: "v-alt",
  vendeurId: "v-alt",
  numero: null,
  lien: null,
  dateCommande: d("2026-11-28"),
  montantTotalCentimes: null,
  fraisLivraisonCentimes: null,
  devise: "EUR",
  dateLimiteAnnoncee: null,
  notes: null,
  archiveLe: null,
  retours: [],
  colis: [],
  articles: [],
  ...p,
});

const ar48213 = commande({
  numero: "AR-48213",
  montantTotalCentimes: 18990,
  fraisLivraisonCentimes: 0,
  colis: [
    {
      id: "k1",
      cle: "k1",
      transporteurId: "t-col",
      numeroSuivi: "6A12345678901",
      codePostal: null,
      urlRetrait: null,
      dateExpedition: d("2026-12-02"),
      dateLivraisonPrevue: null,
      dateReception: d("2026-12-05"),
    },
  ],
  articles: [
    article("a1", {
      colis: "k1",
      designation: "Veste coupe-vent de trail — Homme",
      variante: "M — Bleu nuit",
      reference: "VCV-H-M-BN",
      prixUnitaireCentimes: 12990,
      statut: "recu",
      dateReception: d("2026-12-05"),
    }),
    article("a2", {
      colis: "k1",
      designation: "Collant long de course",
      variante: "M",
      reference: "CLC-M",
      prixUnitaireCentimes: 6000,
      statut: "recu",
      dateReception: d("2026-12-05"),
    }),
  ],
});

describe("vueEcheance : bloc d'échéance des maquettes (jeudi 17/12/2026)", () => {
  it("reçue, délai légal reporté (critère 2)", () =>
    expect(vueEcheance(ar48213, altitude, aujourdhui, seuils)).toEqual({
      titre: "Date limite de retour",
      date: "lun. 21/12/2026",
      urgence: "urgent",
      urgenceTexte: "Urgent · dans 2 jours",
      report: "reportée du samedi 19/12 au lundi 21/12 (week-end)",
      lignes: ["Origine : Délai légal (14 jours après réception)"],
      prudence: "Par prudence, les rappels visent le samedi 19/12",
      progression: 12 / 14,
    }));

  it("place de marché, deux colis : délai du vendeur, échéance la plus proche", () =>
    expect(
      vueEcheance(
        commande({
          siteId: "v-plc",
          vendeurId: "v-crp",
          dateCommande: d("2026-11-29"),
          articles: [
            article("a1", { statut: "recu", dateReception: d("2026-12-02") }),
            article("a2", { statut: "recu", dateReception: d("2026-12-09") }),
          ],
        }),
        cyclesRhone,
        aujourdhui,
        seuils,
      ),
    ).toEqual({
      titre: "Échéance la plus proche",
      date: "ven. 01/01/2027",
      urgence: "plus_tard",
      urgenceTexte: "Plus tard · 15 j",
      report: null,
      lignes: ["Origine : Délai du vendeur (30 jours après réception de chaque article)"],
      prudence: null,
      progression: 15 / 30,
    }));

  it("délai dépassé", () =>
    expect(
      vueEcheance(
        commande({
          siteId: "v-ed",
          vendeurId: "v-ed",
          dateCommande: d("2026-11-23"),
          articles: [article("a1", { statut: "recu", dateReception: d("2026-11-25") })],
        }),
        electro,
        aujourdhui,
        seuils,
      ),
    ).toEqual({
      titre: "Délai dépassé",
      date: "mer. 09/12/2026",
      urgence: "en_retard",
      urgenceTexte: "En retard · 8 j",
      report: null,
      lignes: ["Origine : Délai légal (14 jours après réception)"],
      prudence: null,
      progression: 1,
    }));

  it("partiellement reçue : délai légal pas encore commencé, date du vendeur à titre indicatif", () =>
    expect(
      vueEcheance(
        commande({
          articles: [article("a1", { statut: "recu", dateReception: d("2026-12-14") }), article("a2", {})],
        }),
        vendeur("v-ml", { nom: "Maison Lune", delaiRetourJours: "30", departDelai: "reception_article" }),
        aujourdhui,
        seuils,
      ),
    ).toEqual({
      titre: "Sans échéance",
      date: null,
      urgence: "sans_echeance",
      urgenceTexte: null,
      report: null,
      lignes: [
        "Délai légal pas encore commencé : 1 article attendu",
        "Date du vendeur à titre indicatif : 13/01/2027",
      ],
      prudence: null,
      progression: null,
    }));

  it("vendeur particulier, tout conservé, archivée", () => {
    const recue = [article("a1", { statut: "recu", dateReception: d("2026-12-12") })];
    expect(vueEcheance(commande({ articles: recue }), particulier, aujourdhui, seuils)).toMatchObject({
      titre: "Sans échéance",
      lignes: [
        "Pas de droit de rétractation : vendeur particulier",
        "Aucun rappel de retour programmé pour cette commande.",
      ],
    });
    expect(
      vueEcheance(
        commande({ articles: [{ ...recue[0]!, statut: "conserve" }] }),
        electro,
        aujourdhui,
        seuils,
      ),
    ).toMatchObject({ titre: "Sans échéance", lignes: ["Tout conservé : plus de rappel"] });
    expect(
      vueEcheance(
        commande({ articles: recue, archiveLe: "2026-12-01T10:00:00Z" }),
        electro,
        aujourdhui,
        seuils,
      ),
    ).toEqual({
      titre: "Commande archivée — lecture seule",
      date: null,
      urgence: "sans_echeance",
      urgenceTexte: null,
      report: null,
      lignes: [],
      prudence: null,
      progression: null,
    });
  });
});

describe("en-tête, articles, colis, politique", () => {
  it("en-tête d'une boutique et d'une place de marché", () => {
    expect(enteteCommande(ar48213, altitude, altitude)).toEqual({
      surtitre: "Boutique · altitude-running.exemple",
      titre: "Altitude Running",
      sousTitre: `Passée le sam. 28/11/2026 · 189,90${nb}€ (livraison offerte)`,
    });
    expect(
      enteteCommande(
        commande({ montantTotalCentimes: 10889, fraisLivraisonCentimes: 499 }),
        placeo,
        cyclesRhone,
      ),
    ).toEqual({
      surtitre: "Place de marché · placeo.exemple",
      titre: "Placéo · vendu par Cycles Rhône Pro",
      sousTitre: `Passée le sam. 28/11/2026 · 108,89${nb}€ dont 4,99${nb}€ de livraison`,
    });
  });

  it("ligne d'article et de colis", () => {
    expect(ligneArticle(ar48213.articles[0]!, "EUR")).toEqual({
      titre: "Veste coupe-vent de trail — Homme — M — Bleu nuit",
      prix: `129,90${nb}€`,
      detail: "Réf. VCV-H-M-BN · Qté 1 · Reçu le 05/12/2026",
    });
    expect(ligneArticle(article("x", { designation: "Taies", quantite: 2 }), "EUR").detail).toBe(
      "Qté 2 · Attendu",
    );
    expect(ligneColis(ar48213.colis[0]!, "Colissimo", 2)).toEqual({
      titre: "Colissimo · 6A12345678901",
      detail: "Reçu le sam. 05/12/2026 · 2 articles",
    });
    expect(
      ligneColis(
        { ...ar48213.colis[0]!, dateReception: null, dateLivraisonPrevue: d("2026-12-18") },
        null,
        1,
      ),
    ).toEqual({
      titre: "Colis · 6A12345678901",
      detail: "Attendu · livraison prévue ven. 18/12/2026 · 1 article",
    });
  });

  it("politique résumée et statut", () => {
    expect(politiqueResumee(altitude)).toBe(
      "14 jours après réception complète ; retour gratuit (point relais ou bureau de poste) ; remboursement sous 10 jours.",
    );
    expect(libelleStatutCommande("partiellement_recue")).toBe("Partiellement reçue");
  });
});

describe("carte de commande (commandes.html) et ordre de la liste", () => {
  it("textes de la carte AR-48213 au 17/12/2026", () =>
    expect(vueCarteCommande(ar48213, altitude, altitude, aujourdhui, seuils)).toEqual({
      titre: "Altitude Running",
      montant: `189,90${nb}€`,
      articles: "Veste coupe-vent de trail — Homme + 1 autre",
      detail: "28/11/2026 · Reçue · 1 colis",
      urgence: "urgent",
      echeance: "Urgent · lun. 21/12 (2 j)",
      tri: [1, "2026-12-19"],
    }));

  it("place de marché, délai dépassé, sans échéance", () => {
    const placeoCrp = commande({
      siteId: "v-plc",
      vendeurId: "v-crp",
      articles: [
        article("a1", { designation: "Lampe", statut: "recu", dateReception: d("2026-12-02") }),
        article("a2", { designation: "Batterie", statut: "recu", dateReception: d("2026-12-09") }),
        article("a3", { designation: "Sangle", statut: "recu", dateReception: d("2026-12-09") }),
      ],
    });
    expect(vueCarteCommande(placeoCrp, placeo, cyclesRhone, aujourdhui, seuils)).toMatchObject({
      titre: "Placéo · vendu par Cycles Rhône Pro",
      articles: "Lampe + 2 autres",
      detail: "28/11/2026 · Reçue · 0 colis",
      echeance: "Plus tard · ven. 01/01 (15 j)",
    });
    const retard = commande({
      articles: [article("a1", { statut: "recu", dateReception: d("2026-11-25") })],
    });
    expect(vueCarteCommande(retard, electro, electro, aujourdhui, seuils)).toMatchObject({
      urgence: "en_retard",
      echeance: "En retard · 8 j",
      tri: [0, "2026-12-09"],
    });
    const attendue = commande({ articles: [article("a1", {})] });
    expect(vueCarteCommande(attendue, electro, electro, aujourdhui, seuils)).toMatchObject({
      urgence: "sans_echeance",
      echeance: "Sans échéance",
      detail: "28/11/2026 · En attente · 0 colis",
      tri: [2, "9999-12-31"],
    });
  });

  it("ordre : en retard, puis échéance la plus proche, puis sans échéance (les plus récentes d'abord)", () => {
    const carte = (id: string, rang: 0 | 1 | 2, date: string, dateCommande: string) => ({
      id,
      dateCommande,
      tri: [rang, date] as const,
    });
    expect(
      trierCartes([
        carte("sans-ancienne", 2, "9999-12-31", "2026-11-01"),
        carte("plus-tard", 1, "2027-01-01", "2026-11-30"),
        carte("retard", 0, "2026-12-09", "2026-11-23"),
        carte("sans-recente", 2, "9999-12-31", "2026-12-10"),
        carte("urgent", 1, "2026-12-19", "2026-11-28"),
      ]).map((c) => c.id),
    ).toEqual(["retard", "urgent", "plus-tard", "sans-recente", "sans-ancienne"]);
  });
});
