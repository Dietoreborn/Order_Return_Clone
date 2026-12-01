import { describe, expect, it } from "vitest";
import { formulaireRetourVide, type FormulaireRetour } from "@/schemas/retour";
import { analyserRetour, type ContexteImportRetour } from "./analyse-retour";

/** Exemple de la section 6.4 du plan. */
const exemple = {
  type: "retour",
  version_schema: 1,
  commande: { numero: "AR-48213", vendeur: "Altitude Running" },
  numero_retour: "RET-48213-1",
  motif: "Taille trop grande",
  mode_retour: "point_relais",
  articles: [{ designation: "Veste coupe-vent de trail — Homme", reference: "VCV-H-M-BN", quantite: 1 }],
  etapes: { declare_le: "2026-12-18", envoye_le: null, email_remboursement_le: null },
  colis_retour: {
    transporteur: "Mondial Relay",
    numero_suivi: "48291077",
    url_etiquette: "https://suivi.transporteur.exemple/etiquette/48291077",
    date_limite_envoi: "2027-01-01",
  },
  montant_annonce: null,
  devise: "EUR",
  notes: null,
};
type Exemple = typeof exemple & Record<string, unknown>;
const avec = (modif: (o: Exemple) => void) => {
  const copie = structuredClone(exemple) as Exemple;
  modif(copie);
  return copie;
};
const json = (o: unknown) => JSON.stringify(o);

const vendeurs = [
  { id: "v1", nom: "Altitude Running", domaine: "altitude-running.exemple", archiveLe: null },
  { id: "v2", nom: "Électro Discount", domaine: null, archiveLe: null },
];
const transporteurs = [
  { id: "t1", nom: "Colissimo", motifNumero: "^[0-9][A-Z][0-9]{11}$", archiveLe: null },
  { id: "t2", nom: "Mondial Relay", motifNumero: "^[0-9]{8}$", archiveLe: null },
];
const ar48213 = {
  id: "c1",
  numero: "AR-48213",
  siteId: "v1",
  vendeurId: "v1",
  archiveLe: null,
  devise: "EUR",
  articles: [
    { id: "a1", designation: "Veste coupe-vent de trail — Homme", reference: "VCV-H-M-BN" },
    { id: "a2", designation: "Collant long de course", reference: "CLC-M" },
  ],
};
const ed90211 = {
  id: "c2",
  numero: "ED-90211",
  siteId: "v2",
  vendeurId: "v2",
  archiveLe: null,
  devise: "EUR",
  articles: [{ id: "b1", designation: "Clavier sans fil", reference: null }],
};
const depuisCommande: ContexteImportRetour = {
  actuel: null,
  commande: ar48213,
  commandes: [ar48213, ed90211],
  vendeurs,
  transporteurs,
  candidats: (c) => c.articles.map((a) => ({ id: a.id, plafond: 1 })),
};
const analyser = (o: unknown, contexte: Partial<ContexteImportRetour> = {}) =>
  analyserRetour(json(o), { ...depuisCommande, ...contexte });

describe("analyserRetour : depuis une commande (D6)", () => {
  it("coche l'article reconnu, remplit étapes et colis retour, reconnaît le transporteur", () => {
    const r = analyser(exemple);
    if (!r.ok) throw new Error(r.erreurs.join("\n"));
    expect(r.commande.id).toBe("c1");
    expect(r.valeurs.articles).toEqual([
      { articleId: "a1", selectionne: true, quantite: "1" },
      { articleId: "a2", selectionne: false, quantite: "1" },
    ]);
    expect(r.valeurs).toMatchObject({
      commandeId: "c1",
      numeroRetour: "RET-48213-1",
      modeRetour: "point_relais",
      declareLe: "2026-12-18",
      transporteurId: "t2",
      numeroSuivi: "48291077",
      dateLimiteEnvoi: "2027-01-01",
    });
    expect(r.transporteur).toEqual({ trouve: transporteurs[1], par: "nom" });
    expect(r.champsPreRemplis).toEqual(
      expect.arrayContaining(["articles.0.selectionne", "numeroRetour", "transporteurId", "urlEtiquette"]),
    );
    expect(r.avertissements).toEqual([]);
  });

  it("quantité plafonnée, article inconnu, commande différente, autre devise : signalés", () => {
    const r = analyser(
      avec((o) => {
        o.commande.numero = "AR-49001";
        o.articles = [
          { designation: "Veste coupe-vent de trail — Homme", reference: "VCV-H-M-BN", quantite: 2 },
          { designation: "Bonnet", reference: null as never, quantite: 1 },
        ];
        o.montant_annonce = 129.9 as never;
        o.devise = "USD";
      }),
    );
    expect(r.ok && r.valeurs.articles[0]).toEqual({ articleId: "a1", selectionne: true, quantite: "1" });
    expect(r.ok && r.avertissements).toEqual([
      "Le document parle de la commande AR-49001, pas de AR-48213 : vérifiez qu'il s'agit du bon retour.",
      "« Veste coupe-vent de trail — Homme » : 2 exemplaires indiqués, 1 retournable ; la quantité est ramenée à 1.",
      "« Bonnet » ne correspond à aucun article retournable de la commande : cochez l'article dans la liste.",
      "Le montant annoncé est en USD, la commande en EUR : vérifiez-le.",
    ]);
  });

  it("refuse un JSON d'un autre type et liste les erreurs", () => {
    expect(analyser({ type: "commande", version_schema: 1 })).toEqual({
      ok: false,
      erreurs: ["Ce JSON décrit une commande, pas un retour"],
    });
    expect(analyser(avec((o) => (o.mode_retour = "poste")))).toEqual({
      ok: false,
      erreurs: [
        "Mode de retour : valeur inconnue « poste » ; valeurs possibles : point_relais, bureau_de_poste, magasin, enlevement",
      ],
    });
  });
});

describe("analyserRetour : depuis « Ajouter » (D6)", () => {
  const depuisAjouter = { commande: null };

  it("retrouve la commande par son numéro et son vendeur", () => {
    const r = analyser(exemple, depuisAjouter);
    expect(r.ok && r.commande.id).toBe("c1");
  });

  it("commande introuvable ou numéro absent : le dire, et renvoyer au choix manuel", () => {
    expect(
      analyser(
        avec((o) => (o.commande.numero = "AR-1")),
        depuisAjouter,
      ),
    ).toEqual({
      ok: false,
      erreurs: [
        "Commande AR-1 chez Altitude Running introuvable parmi les commandes en cours : choisissez-la dans l'onglet « Manuel », ou enregistrez-la d'abord.",
      ],
    });
    expect(
      analyser(
        avec((o) => (o.commande = null as never)),
        depuisAjouter,
      ),
    ).toEqual({
      ok: false,
      erreurs: [
        "Le document ne donne pas le numéro de la commande : choisissez-la dans l'onglet « Manuel ».",
      ],
    });
  });
});

describe("analyserRetour : modification", () => {
  it("une valeur nulle n'efface rien ; l'aperçu liste les changements ; aucun article décoché", () => {
    const actuel: FormulaireRetour = {
      ...formulaireRetourVide("c1", [
        { articleId: "a1", selectionne: false, quantite: "1" },
        { articleId: "a2", selectionne: true, quantite: "1" },
      ]),
      motif: "Couleur",
      declareLe: "2026-12-18",
    };
    const r = analyser(
      avec((o) => {
        o.motif = null as never;
        o.etapes.envoye_le = "2026-12-19" as never;
      }),
      { actuel },
    );
    if (!r.ok) throw new Error(r.erreurs.join("\n"));
    expect(r.valeurs.motif).toBe("Couleur");
    expect(r.valeurs.articles.map((l) => l.selectionne)).toEqual([true, true]);
    expect(r.changements).toEqual([
      { libelle: "Numéro de retour", avant: "", apres: "RET-48213-1" },
      { libelle: "Mode de retour", avant: "", apres: "point_relais" },
      { libelle: "Envoyé le", avant: "", apres: "2026-12-19" },
      { libelle: "Transporteur du colis retour", avant: "", apres: "Mondial Relay" },
      { libelle: "Numéro de suivi", avant: "", apres: "48291077" },
      {
        libelle: "Étiquette ou QR code",
        avant: "",
        apres: "https://suivi.transporteur.exemple/etiquette/48291077",
      },
      { libelle: "Date limite d'envoi indiquée", avant: "", apres: "2027-01-01" },
      { libelle: "Article retourné", avant: "", apres: "Veste coupe-vent de trail — Homme × 1" },
    ]);
  });
});
