// Jeu de démonstration des maquettes (H14) : vendeurs et transporteurs de vendeurs.html et transporteurs.html,
// avec des domaines fictifs en .exemple. Chargé dans le dépôt mémoire par chargerDemonstration.
import type { Page } from "@playwright/test";
import {
  articleVide,
  colisVide,
  formulaireCommandeVide,
  schemaCommande,
  type FormulaireArticle,
  type FormulaireCommande,
} from "../src/schemas/commande";
import {
  formulaireTransporteurVide,
  schemaTransporteur,
  type FormulaireTransporteur,
} from "../src/schemas/transporteur";
import { formulaireVendeurVide, schemaVendeur, type FormulaireVendeur } from "../src/schemas/vendeur";

const transporteur = (v: Partial<FormulaireTransporteur>) =>
  schemaTransporteur.parse({ ...formulaireTransporteurVide(), ...v });
const vendeur = (v: Partial<FormulaireVendeur>) => schemaVendeur.parse({ ...formulaireVendeurVide(), ...v });

export const transporteursDemonstration = [
  transporteur({
    nom: "Colissimo",
    modeleUrlSuivi: "https://suivi.transporteur.exemple/{numero}",
    motifNumero: "^[0-9][A-Z][0-9]{11}$",
  }),
  transporteur({
    nom: "Mondial Relay",
    modeleUrlSuivi: "https://suivi.transporteur.exemple/{numero}?cp={code_postal}",
  }),
  transporteur({ nom: "Chronopost", modeleUrlSuivi: "https://suivi.transporteur.exemple/{numero}" }),
  transporteur({ nom: "Colis Privé", modeleUrlSuivi: "https://suivi.transporteur.exemple/{numero}" }),
];

/** Le transporteur habituel est désigné par son nom, remplacé par son identifiant au chargement. */
export const vendeursDemonstration = [
  vendeur({
    nom: "Altitude Running",
    siteWeb: "https://www.altitude-running.exemple",
    delaiRetourJours: "14",
    departDelai: "reception_complete",
    retourGratuit: "oui",
    modesRetour: ["point_relais", "bureau_de_poste"],
    delaiRemboursementJours: "10",
    transporteurHabituelId: "Colissimo",
    lienPortailRetour: "https://www.altitude-running.exemple/retours",
    serviceClientPage: "https://www.altitude-running.exemple/contact",
    politiqueSourceUrl: "https://www.altitude-running.exemple/cgv",
    politiqueVerifieeLe: "2026-11-28",
  }),
  vendeur({
    nom: "Placéo",
    nature: "place_de_marche",
    delaiRetourJours: "14",
    departDelai: "reception_article",
    retourGratuit: "oui",
  }),
  vendeur({
    nom: "Cycles Rhône Pro",
    nature: "vendeur_tiers",
    delaiRetourJours: "30",
    departDelai: "reception_article",
    retourGratuit: "non",
    coutRetour: "6,90",
  }),
  vendeur({
    nom: "Maison Lune",
    delaiRetourJours: "30",
    departDelai: "reception_article",
    retourGratuit: "oui",
  }),
  vendeur({
    nom: "Atelier Nord",
    delaiRetourJours: "30",
    departDelai: "reception_complete",
    delaiEnvoiJours: "30",
    retourGratuit: "non",
    coutRetour: "4,90",
  }),
  vendeur({
    nom: "Électro Discount",
    delaiRetourJours: "14",
    departDelai: "reception_article",
    retourGratuit: "non",
    coutRetour: "5,90",
  }),
  vendeur({ nom: "Occaz'Market", nature: "place_de_marche" }),
  vendeur({ nom: "Julien R.", nature: "particulier", droitRetractationLegal: false }),
];

/** Charge le jeu dans le dépôt mémoire de la page (session ouverte) ; renvoie l'identifiant de chaque vendeur par nom. */
export async function chargerDemonstration(page: Page): Promise<Record<string, string>> {
  return page.evaluate(
    async ({ transporteurs, vendeurs }) => {
      const depot = window.__butoirDepot;
      if (!depot)
        throw new Error(
          "Dépôt mémoire absent : les tests de bout en bout tournent avec l'adaptateur mémoire.",
        );
      const parNom: Record<string, string> = {};
      for (const t of transporteurs) parNom[t.nom] = (await depot.enregistrerTransporteur(t)).id;
      const ids: Record<string, string> = {};
      for (const v of vendeurs) {
        const habituel = v.transporteurHabituelId ? (parNom[v.transporteurHabituelId] ?? null) : null;
        ids[v.nom] = (await depot.enregistrerVendeur({ ...v, transporteurHabituelId: habituel })).id;
      }
      await depot.enregistrerReglages({ codePostal: "69003" });
      return {
        ...ids,
        ...Object.fromEntries(Object.entries(parNom).map(([n, id]) => [`transporteur:${n}`, id])),
      };
    },
    { transporteurs: transporteursDemonstration, vendeurs: vendeursDemonstration },
  );
}

// --- Commandes des maquettes (commandes.html, commande-detail.html), vues le jeudi 17/12/2026. Quand une maquette
// n'affiche pas une date, elle se déduit de l'échéance affichée (plan, lot 2) : par exemple, la limite du mardi 22/12
// du sac Placéo donne une réception le 08/12. Sites, vendeurs et transporteurs sont désignés par leur nom.

type ArticleDemo = Partial<FormulaireArticle> & { designation: string };
const article = (a: ArticleDemo): FormulaireArticle => ({ ...articleVide(), ...a });
const recu = (le: string, a: ArticleDemo) => article({ statut: "recu", dateReception: le, ...a });
const commande = (c: Partial<FormulaireCommande>) =>
  schemaCommande.parse({ ...formulaireCommandeVide("2026-12-17"), ...c });

export const commandesDemonstration = [
  commande({
    siteId: "Électro Discount",
    numero: "ED-90211",
    dateCommande: "2026-11-23",
    montantTotal: "49,99",
    colis: [
      {
        ...colisVide("k1"),
        transporteurId: "Chronopost",
        numeroSuivi: "XY123456789FR",
        dateReception: "2026-11-25",
      },
    ],
    articles: [recu("2026-11-25", { colis: "k1", designation: "Clavier sans fil", prixUnitaire: "49,99" })],
  }),
  commande({
    siteId: "Altitude Running",
    numero: "AR-48213",
    dateCommande: "2026-11-28",
    montantTotal: "189,90",
    fraisLivraison: "0",
    lien: "https://www.altitude-running.exemple/compte/commandes/AR-48213",
    colis: [
      {
        ...colisVide("k1"),
        transporteurId: "Colissimo",
        numeroSuivi: "6A12345678901",
        dateExpedition: "2026-12-02",
        dateReception: "2026-12-05",
      },
    ],
    articles: [
      recu("2026-12-05", {
        colis: "k1",
        designation: "Veste coupe-vent de trail — Homme",
        variante: "M — Bleu nuit",
        reference: "VCV-H-M-BN",
        prixUnitaire: "129,90",
      }),
      recu("2026-12-05", {
        colis: "k1",
        designation: "Collant long de course",
        variante: "M",
        reference: "CLC-M",
        prixUnitaire: "60,00",
      }),
    ],
  }),
  commande({
    siteId: "Placéo",
    numero: "PLC-119402",
    dateCommande: "2026-12-04",
    montantTotal: "64,90",
    colis: [
      {
        ...colisVide("k1"),
        transporteurId: "Colis Privé",
        numeroSuivi: "CP0912345",
        dateReception: "2026-12-08",
      },
    ],
    articles: [
      recu("2026-12-08", { colis: "k1", designation: "Sac à dos de randonnée 20 L", prixUnitaire: "64,90" }),
    ],
  }),
  commande({
    siteId: "Placéo",
    vendeurId: "Cycles Rhône Pro",
    numero: "PLC-118873",
    dateCommande: "2026-11-30",
    montantTotal: "108,89",
    fraisLivraison: "4,99",
    colis: [
      {
        ...colisVide("k1"),
        transporteurId: "Colissimo",
        numeroSuivi: "6A23456789012",
        dateReception: "2026-12-02",
      },
      {
        ...colisVide("k2"),
        transporteurId: "Mondial Relay",
        numeroSuivi: "39184726",
        dateReception: "2026-12-09",
      },
    ],
    articles: [
      recu("2026-12-02", { colis: "k1", designation: "Lampe frontale 900 lumens", prixUnitaire: "79,00" }),
      recu("2026-12-09", { colis: "k2", designation: "Batterie de rechange", prixUnitaire: "24,90" }),
    ],
  }),
  commande({
    siteId: "Maison Lune",
    numero: "ML-77120",
    dateCommande: "2026-12-10",
    montantTotal: "158,00",
    fraisLivraison: "0",
    colis: [
      {
        ...colisVide("k1"),
        transporteurId: "Colissimo",
        numeroSuivi: "6A34567890123",
        dateReception: "2026-12-14",
      },
      {
        ...colisVide("k2"),
        transporteurId: "Mondial Relay",
        numeroSuivi: "48291034",
        dateLivraisonPrevue: "2026-12-18",
        urlRetrait: "https://suivi.transporteur.exemple/retrait/48291034",
      },
    ],
    articles: [
      recu("2026-12-14", {
        colis: "k1",
        designation: "Housse de couette 240 × 220 cm",
        prixUnitaire: "119,00",
      }),
      article({ colis: "k2", designation: "Taies d'oreiller 65 × 65 cm (lot de 2)", prixUnitaire: "39,00" }),
    ],
  }),
  commande({
    siteId: "Occaz'Market",
    vendeurId: "Julien R.",
    numero: "OM-5521",
    dateCommande: "2026-12-08",
    montantTotal: "180,00",
    articles: [recu("2026-12-12", { designation: "Montre GPS d'occasion", prixUnitaire: "180,00" })],
  }),
];

// Commandes des retours de retours.html et a-traiter.html (lot 3) ; AR-47390 est archivée après son retour.
commandesDemonstration.push(
  commande({
    siteId: "Électro Discount",
    numero: "ED-88410",
    dateCommande: "2026-11-15",
    montantTotal: "59,99",
    articles: [
      recu("2026-11-20", {
        designation: "Écouteurs sans fil à réduction de bruit",
        variante: "Noir",
        prixUnitaire: "59,99",
      }),
    ],
  }),
  commande({
    siteId: "Atelier Nord",
    numero: "AN-54877",
    dateCommande: "2026-11-18",
    montantTotal: "54,90",
    articles: [
      recu("2026-11-24", {
        designation: "Chemise en flanelle",
        variante: "M — Vert forêt",
        prixUnitaire: "54,90",
      }),
    ],
  }),
  commande({
    siteId: "Atelier Nord",
    numero: "AN-55102",
    dateCommande: "2026-11-25",
    montantTotal: "89,00",
    articles: [recu("2026-11-29", { designation: "Pull col roulé en laine mérinos", prixUnitaire: "89,00" })],
  }),
  commande({
    siteId: "Altitude Running",
    numero: "AR-49001",
    dateCommande: "2026-12-16",
    montantTotal: "19,90",
    articles: [article({ designation: "Chaussettes de trail (lot de 3)", prixUnitaire: "19,90" })],
  }),
  commande({
    siteId: "Altitude Running",
    numero: "AR-47390",
    dateCommande: "2026-10-20",
    montantTotal: "75,00",
    articles: [recu("2026-10-25", { designation: "Gilet d'hydratation 5 L", prixUnitaire: "75,00" })],
  }),
);

/** Retours des maquettes, désignés par le numéro de commande ; transporteurs par leur nom. */
export const retoursDemonstration = [
  { commande: "AR-48213", article: 0, valeurs: { modeRetour: "point_relais" } },
  {
    commande: "ED-88410",
    article: 0,
    valeurs: {
      declareLe: "2026-11-24",
      envoyeLe: "2026-11-26",
      transporteurId: "Colissimo",
      numeroSuivi: "8R98765432109",
    },
  },
  {
    commande: "AN-54877",
    article: 0,
    valeurs: {
      declareLe: "2026-11-28",
      envoyeLe: "2026-11-30",
      emailRemboursementLe: "2026-12-10",
      montantAnnonceCentimes: 4990,
      transporteurId: "Colissimo",
      numeroSuivi: "8R87654321098",
    },
  },
  {
    commande: "AN-55102",
    article: 0,
    valeurs: {
      numeroRetour: "RET-55102-1",
      declareLe: "2026-12-01",
      transporteurId: "Mondial Relay",
      numeroSuivi: "57302918",
      urlEtiquette: "https://suivi.transporteur.exemple/etiquette/57302918",
    },
  },
  {
    commande: "AR-47390",
    article: 0,
    valeurs: {
      declareLe: "2026-10-29",
      envoyeLe: "2026-10-30",
      emailRemboursementLe: "2026-11-12",
      remboursementVerifieLe: "2026-11-20",
      montantAnnonceCentimes: 7500,
      montantConstateCentimes: 7500,
    },
  },
] as const;

/** Charge les commandes de démonstration ; `ids` vient de chargerDemonstration. Renvoie l'identifiant par numéro. */
export async function chargerCommandesDemonstration(
  page: Page,
  ids: Record<string, string>,
): Promise<Record<string, string>> {
  return page.evaluate(
    async ({ commandes, ids, retours }) => {
      const depot = window.__butoirDepot!;
      const parNumero: Record<string, string> = {};
      for (const c of commandes) {
        const enregistree = await depot.enregistrerCommande({
          ...c,
          siteId: ids[c.siteId]!,
          vendeurId: ids[c.vendeurId]!,
          colis: c.colis.map((k) => ({
            ...k,
            transporteurId: k.transporteurId ? (ids[`transporteur:${k.transporteurId}`] ?? null) : null,
          })),
        });
        parNumero[c.numero ?? enregistree.id] = enregistree.id;
      }
      for (const r of retours) {
        const c = (await depot.lireCommande(parNumero[r.commande]!))!;
        const valeurs: Record<string, unknown> = { ...r.valeurs };
        if (typeof valeurs.transporteurId === "string")
          valeurs.transporteurId = ids[`transporteur:${valeurs.transporteurId}`] ?? null;
        const enregistre = await depot.enregistrerRetour({
          commandeId: c.id,
          articles: [{ articleId: c.articles[r.article]!.id, quantite: 1 }],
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
          ...(valeurs as object),
        } as Parameters<typeof depot.enregistrerRetour>[0]);
        parNumero[`retour:${r.commande}`] = enregistre.id;
      }
      await depot.archiverCommande(parNumero["AR-47390"]!, true);
      return parNumero;
    },
    { commandes: commandesDemonstration, ids, retours: retoursDemonstration },
  );
}
