import { describe, expect, it } from "vitest";
import { lireDate } from "@/domaine/dates";
import {
  reglagesParDefaut,
  type Commande,
  type Retour,
  type Transporteur,
  type Vendeur,
} from "@/donnees/depot";
import { formulaireVendeurVide, schemaVendeur, type FormulaireVendeur } from "@/schemas/vendeur";
import { candidatsRetour, vueCarteRetour, vueRetour } from "./libelles-retour";

const d = lireDate;
const nb = " ";
const aujourdhui = d("2026-12-17");
const reglages = { ...reglagesParDefaut, delaisRappelJours: [7, 2] };

const vendeur = (id: string, v: Partial<FormulaireVendeur>): Vendeur => ({
  ...schemaVendeur.parse({ ...formulaireVendeurVide(), ...v }),
  id,
  archiveLe: null,
});
const altitude = vendeur("v-alt", {
  nom: "Altitude Running",
  delaiRetourJours: "14",
  departDelai: "reception_complete",
});
const atelier = vendeur("v-an", {
  nom: "Atelier Nord",
  delaiRetourJours: "30",
  departDelai: "reception_complete",
  delaiEnvoiJours: "30",
});
const electro = vendeur("v-ed", {
  nom: "Électro Discount",
  delaiRetourJours: "14",
  departDelai: "reception_article",
});
const transporteurs = new Map<string, Transporteur>([
  [
    "t-col",
    {
      id: "t-col",
      nom: "Colissimo",
      modeleUrlSuivi: null,
      motifNumero: null,
      serviceClient: null,
      notes: null,
      archiveLe: null,
    },
  ],
  [
    "t-mr",
    {
      id: "t-mr",
      nom: "Mondial Relay",
      modeleUrlSuivi: null,
      motifNumero: null,
      serviceClient: null,
      notes: null,
      archiveLe: null,
    },
  ],
]);

const retour = (p: Partial<Retour>): Retour => ({
  id: "r",
  commandeId: "c",
  articles: [{ articleId: "a1", quantite: 1 }],
  numeroRetour: null,
  motif: null,
  modeRetour: null,
  declareLe: null,
  envoyeLe: null,
  emailRemboursementLe: null,
  remboursementVerifieLe: null,
  transporteurId: null,
  numeroSuivi: null,
  urlEtiquette: null,
  dateLimiteEnvoi: null,
  montantAttenduSaisiCentimes: null,
  montantAnnonceCentimes: null,
  montantConstateCentimes: null,
  notes: null,
  archiveLe: null,
  ...p,
});
const commande = (
  numero: string,
  vendeurId: string,
  designation: string,
  prix: number,
  recuLe: string,
  r: Retour,
  autres: Commande["articles"] = [],
): Commande => ({
  id: "c",
  siteId: vendeurId,
  vendeurId,
  numero,
  lien: null,
  dateCommande: d("2026-11-15"),
  montantTotalCentimes: null,
  fraisLivraisonCentimes: null,
  devise: "EUR",
  dateLimiteAnnoncee: null,
  notes: null,
  archiveLe: null,
  colis: [],
  articles: [
    {
      id: "a1",
      colis: null,
      designation,
      reference: null,
      variante: null,
      quantite: 1,
      prixUnitaireCentimes: prix,
      statut: "recu",
      dateReception: d(recuLe),
      excluRetractation: false,
    },
    ...autres,
  ],
  retours: [r],
});

const veste = retour({ modeRetour: "point_relais" });
const ar48213 = commande("AR-48213", "v-alt", "Veste coupe-vent de trail", 12990, "2026-12-05", veste, [
  {
    id: "a2",
    colis: null,
    designation: "Collant",
    reference: null,
    variante: null,
    quantite: 1,
    prixUnitaireCentimes: 6000,
    statut: "recu",
    dateReception: d("2026-12-05"),
    excluRetractation: false,
  },
]);
const pull = retour({
  numeroRetour: "RET-55102-1",
  declareLe: d("2026-12-01"),
  transporteurId: "t-mr",
  numeroSuivi: "57302918",
});
const an55102 = commande("AN-55102", "v-an", "Pull col roulé", 8900, "2026-11-29", pull);
const ecouteurs = retour({
  declareLe: d("2026-11-24"),
  envoyeLe: d("2026-11-26"),
  transporteurId: "t-col",
  numeroSuivi: "8R98765432109",
});
const ed88410 = commande("ED-88410", "v-ed", "Écouteurs sans fil", 5999, "2026-11-20", ecouteurs);
const chemise = retour({
  declareLe: d("2026-11-28"),
  envoyeLe: d("2026-11-30"),
  emailRemboursementLe: d("2026-12-10"),
  montantAnnonceCentimes: 4990,
  transporteurId: "t-col",
  numeroSuivi: "8R87654321098",
});
const an54877 = commande("AN-54877", "v-an", "Chemise en flanelle", 5490, "2026-11-24", chemise);
const gilet = retour({
  declareLe: d("2026-10-29"),
  envoyeLe: d("2026-10-30"),
  emailRemboursementLe: d("2026-11-12"),
  remboursementVerifieLe: d("2026-11-20"),
  montantAnnonceCentimes: 7500,
  montantConstateCentimes: 7500,
});
const ar47390 = commande("AR-47390", "v-alt", "Gilet d'hydratation 5 L", 7500, "2026-10-25", gilet);

const vue = (r: Retour, c: Commande, v: Vendeur) => vueRetour(r, c, v, transporteurs, aujourdhui, reglages);

describe("vueRetour (retour-detail.html, jeudi 17/12/2026)", () => {
  it("à déclarer : par prudence avant le samedi, mode prévu", () =>
    expect(vue(veste, ar48213, altitude)).toEqual({
      titre: "Veste coupe-vent de trail",
      sousTitre: "Altitude Running · AR-48213",
      etat: "a_declarer",
      echeance: {
        titre: "Avant le sam. 19/12/2026",
        urgence: "urgent",
        urgenceTexte: "Urgent · 2 j",
        ligne: "Par prudence (limite légale : lun. 21/12/2026) · Mode prévu : point relais",
      },
      action: { etape: "declareLe", libelle: "Déclaré au vendeur" },
      etapes: [
        { etape: "declareLe", libelle: "Déclaré au vendeur", valeur: "À faire", fait: false },
        { etape: "envoyeLe", libelle: "Envoyé", valeur: "—", fait: false },
        { etape: "emailRemboursementLe", libelle: "E-mail de remboursement reçu", valeur: "—", fait: false },
        { etape: "remboursementVerifieLe", libelle: "Remboursement vérifié", valeur: "—", fait: false },
      ],
      montants: { lignes: [{ libelle: "Montant attendu", valeur: `129,90${nb}€` }], ecart: null },
    }));

  it("déclaré, à envoyer : délai du vendeur pour envoyer", () => {
    const v = vue(pull, an55102, atelier);
    expect([v.titre, v.echeance, v.action]).toEqual([
      "Pull col roulé · RET-55102-1",
      {
        titre: "À envoyer avant le jeu. 31/12/2026",
        urgence: "plus_tard",
        urgenceTexte: "Plus tard · 14 j",
        ligne: "Délai du vendeur pour envoyer (30 jours après déclaration du 01/12)",
      },
      { etape: "envoyeLe", libelle: "Marquer envoyé" },
    ]);
    expect(v.etapes.map((e) => e.valeur)).toEqual(["01/12/2026", "À faire", "—", "—"]);
  });

  it("envoyé, remboursement en retard (critère 3)", () => {
    const v = vue(ecouteurs, ed88410, electro);
    expect([v.echeance, v.action]).toEqual([
      {
        titre: "Au plus tard le mar. 08/12/2026",
        urgence: "en_retard",
        urgenceTexte: "En retard · 9 j",
        ligne: "Remboursement légal (14 jours après déclaration du 24/11) · Colissimo 8R98765432109",
      },
      { etape: "emailRemboursementLe", libelle: "E-mail reçu" },
    ]);
    expect(v.etapes.map((e) => e.valeur)).toEqual(["24/11/2026", "26/11/2026", "En retard", "—"]);
  });

  it("e-mail reçu, à vérifier, avec écart (critère 4)", () => {
    const v = vue(chemise, an54877, atelier);
    expect([v.echeance, v.action, v.montants]).toEqual([
      {
        titre: "À vérifier depuis le mar. 15/12/2026",
        urgence: "en_retard",
        urgenceTexte: "À vérifier",
        ligne: "E-mail de remboursement reçu le jeu. 10/12/2026 · Colissimo 8R87654321098",
      },
      { etape: "remboursementVerifieLe", libelle: "Vérifié sur mon compte" },
      {
        lignes: [
          { libelle: "Attendu", valeur: `54,90${nb}€` },
          { libelle: "Annoncé", valeur: `49,90${nb}€` },
        ],
        ecart: `Écart : −5,00${nb}€`,
      },
    ]);
    expect(v.etapes.at(-1)?.valeur).toBe("À vérifier");
  });

  it("terminé, puis archivé", () => {
    const termine = vue(gilet, ar47390, altitude);
    expect([termine.echeance, termine.action, termine.montants]).toEqual([
      {
        titre: "Remboursement vérifié le 20/11/2026",
        urgence: "sans_echeance",
        urgenceTexte: "Terminé",
        ligne: `75,00${nb}€ attendus, annoncés et constatés`,
      },
      { etape: "archiver", libelle: "Archiver" },
      { lignes: [{ libelle: "Constaté sur le compte", valeur: `75,00${nb}€` }], ecart: null },
    ]);
    const archive = vue({ ...gilet, archiveLe: "2026-11-21T10:00:00Z" }, ar47390, altitude);
    expect([archive.echeance, archive.action]).toEqual([
      {
        titre: "Retour archivé (lecture seule)",
        urgence: "sans_echeance",
        urgenceTexte: "Archivé",
        ligne: `Terminé le ven. 20/11/2026 · 75,00${nb}€ vérifiés`,
      },
      { etape: "desarchiver", libelle: "Désarchiver" },
    ]);
  });
});

describe("vueCarteRetour (retours.html)", () => {
  const carte = (r: Retour, c: Commande, v: Vendeur) => vueCarteRetour(r, c, v, aujourdhui, reglages);
  it("textes et puces des cartes", () => {
    expect(carte(ecouteurs, ed88410, electro)).toMatchObject({
      titre: "Électro Discount",
      articles: "Écouteurs sans fil",
      montant: `59,99${nb}€`,
      etapes: [
        { libelle: "Déclaré", fait: true },
        { libelle: "Envoyé", fait: true },
        { libelle: "E-mail", fait: false },
        { libelle: "Vérifié", fait: false },
      ],
      urgence: "en_retard",
      puce: "En retard · 9 j",
      ecart: null,
    });
    expect(carte(chemise, an54877, atelier)).toMatchObject({
      puce: "À vérifier",
      ecart: `Écart : −5,00${nb}€`,
    });
    expect(carte(veste, ar48213, altitude)).toMatchObject({ urgence: "urgent", puce: "À déclarer · 2 j" });
    expect(carte(pull, an55102, atelier)).toMatchObject({
      articles: "Pull col roulé · RET-55102-1",
      urgence: "plus_tard",
      puce: "À envoyer · 14 j",
    });
    expect(carte(gilet, ar47390, altitude)).toMatchObject({ urgence: "sans_echeance", puce: "Terminé" });
  });
});

describe("candidatsRetour : articles qu'un retour peut contenir, et plafond de chacun", () => {
  const base = commande("X-1", "v-alt", "Chaussettes", 990, "2026-12-05", veste);
  const a1 = { ...base.articles[0]!, quantite: 3 };
  const attendu = { ...a1, id: "a2", designation: "Bonnet", statut: "attendu" as const, dateReception: null };
  const annule = { ...a1, id: "a3", designation: "Gants", statut: "annule" as const };
  const c: Commande = {
    ...base,
    articles: [a1, attendu, annule],
    retours: [
      retour({ id: "r1", articles: [{ articleId: "a1", quantite: 1 }] }),
      retour({ id: "r2", articles: [{ articleId: "a1", quantite: 1 }], archiveLe: "2026-12-10T08:00:00Z" }),
    ],
  };

  it("nouveau retour : seuls les articles reçus, moins les quantités des autres retours, archivés compris", () => {
    expect(candidatsRetour(c, null)).toEqual([{ id: "a1", plafond: 1 }]);
  });

  it("modification : la quantité déjà dans ce retour reste disponible", () => {
    expect(candidatsRetour(c, "r1")).toEqual([{ id: "a1", plafond: 2 }]);
  });

  it("toutes les quantités retournées : plus aucun candidat", () => {
    const pleine = {
      ...c,
      retours: [...c.retours, retour({ id: "r3", articles: [{ articleId: "a1", quantite: 1 }] })],
    };
    expect(candidatsRetour(pleine, null)).toEqual([]);
    expect(candidatsRetour(pleine, "r3")).toEqual([{ id: "a1", plafond: 1 }]);
  });
});
