import { describe, expect, it } from "vitest";
import { lireDate } from "@/domaine/dates";
import { formulaireVendeurVide, schemaVendeur } from "@/schemas/vendeur";
import type { Commande, Vendeur } from "./depot";
import { versFaits } from "./faits";

const d = lireDate;
const vendeur: Vendeur = {
  ...schemaVendeur.parse({
    ...formulaireVendeurVide(),
    nom: "Cycles Rhône Pro",
    nature: "vendeur_tiers",
    delaiRetourJours: "30",
    departDelai: "reception_article",
    seuilBientot: "10",
    seuilUrgent: "3",
  }),
  id: "v2",
  archiveLe: null,
};
const commande: Commande = {
  id: "c1",
  siteId: "v1",
  vendeurId: "v2",
  numero: "PLC-118873",
  lien: null,
  dateCommande: d("2026-11-29"),
  montantTotalCentimes: 10889,
  fraisLivraisonCentimes: 499,
  devise: "EUR",
  dateLimiteAnnoncee: null,
  notes: null,
  archiveLe: null,
  retours: [],
  colis: [
    {
      id: "k1",
      cle: "k1",
      transporteurId: "t1",
      numeroSuivi: "6A23456789012",
      codePostal: null,
      urlRetrait: null,
      dateExpedition: d("2026-11-30"),
      dateLivraisonPrevue: null,
      dateReception: d("2026-12-02"),
    },
  ],
  articles: [
    {
      id: "a1",
      colis: "k1",
      designation: "Lampe frontale",
      reference: null,
      variante: null,
      quantite: 1,
      prixUnitaireCentimes: 7900,
      statut: "recu",
      dateReception: d("2026-12-02"),
      excluRetractation: false,
    },
    {
      id: "a2",
      colis: null,
      designation: "Batterie",
      reference: null,
      variante: null,
      quantite: 2,
      prixUnitaireCentimes: 2490,
      statut: "attendu",
      dateReception: null,
      excluRetractation: true,
    },
  ],
};

describe("versFaits : commande et vendeur → faits du module de règles", () => {
  it("reprend la politique du vendeur, l'expédition du colis de chaque article et les colis", () =>
    expect(versFaits(commande, vendeur)).toEqual({
      id: "c1",
      dateCommande: "2026-11-29",
      dateLimiteAnnoncee: null,
      archiveLe: null,
      politique: {
        delaiRetourJours: 30,
        departDelai: "reception_article",
        droitLegal: true,
        delaiEnvoiJours: null,
        delaiRemboursementJours: null,
        delaisRappelJours: [10, 3],
      },
      articles: [
        {
          id: "a1",
          quantite: 1,
          prixUnitaire: 7900,
          statut: "recu",
          dateReception: "2026-12-02",
          excluRetractation: false,
          dateExpedition: "2026-11-30",
        },
        {
          id: "a2",
          quantite: 2,
          prixUnitaire: 2490,
          statut: "attendu",
          dateReception: null,
          excluRetractation: true,
          dateExpedition: null,
        },
      ],
      colis: [{ id: "k1", dateReception: "2026-12-02", dateLivraisonPrevue: null, articleIds: ["a1"] }],
      retours: [],
    }));
});

describe("versFaits : retours", () => {
  it("reprend étapes, articles, date limite d'envoi saisie, montants et archivage", () => {
    const avecRetour: Commande = {
      ...commande,
      retours: [
        {
          id: "r1",
          commandeId: "c1",
          articles: [{ articleId: "a1", quantite: 1 }],
          numeroRetour: "RET-1",
          motif: null,
          modeRetour: "point_relais",
          declareLe: d("2026-12-03"),
          envoyeLe: null,
          emailRemboursementLe: null,
          remboursementVerifieLe: null,
          transporteurId: null,
          numeroSuivi: null,
          urlEtiquette: null,
          dateLimiteEnvoi: d("2026-12-20"),
          montantAttenduSaisiCentimes: 7500,
          montantAnnonceCentimes: null,
          montantConstateCentimes: null,
          notes: null,
          archiveLe: null,
        },
      ],
    };
    expect(versFaits(avecRetour, vendeur).retours).toEqual([
      {
        id: "r1",
        articles: [{ articleId: "a1", quantite: 1 }],
        declareLe: "2026-12-03",
        envoyeLe: null,
        emailRemboursementLe: null,
        remboursementVerifieLe: null,
        dateLimiteEnvoiSaisie: "2026-12-20",
        montantAttenduSaisi: 7500,
        montantAnnonce: null,
        montantConstate: null,
        archiveLe: null,
      },
    ]);
  });
});
