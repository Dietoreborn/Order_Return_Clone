import { describe, expect, it } from "vitest";
import { compteurOnglet, elementsATraiter, urgence, type ElementATraiter } from "./echeances";
import { article, colis, commande, d, recu, retour } from "./fabriques.test-utils";
import type { CommandeFaits, ReglagesFaits } from "./types";

const reglages: ReglagesFaits = {
  delaisRappelJours: [7, 2],
  margeRemboursementJours: 3,
  delaiVerificationJours: 5,
};
const elements = (c: CommandeFaits | CommandeFaits[], le: string) =>
  elementsATraiter(Array.isArray(c) ? c : [c], reglages, d(le));
const parType = (liste: ElementATraiter[], type: ElementATraiter["type"]) =>
  liste.filter((e) => e.type === type);

describe("urgence", () => {
  it("sans date cible : sans échéance", () =>
    expect(urgence(null, d("2026-12-17"), [7, 2])).toBe("sans_echeance"));
  it("T33 : calée sur la date avant report (19/12 pour une limite au 21/12)", () => {
    expect(urgence(d("2026-12-19"), d("2026-12-17"), [7, 2])).toBe("urgent");
    expect(urgence(d("2026-12-19"), d("2026-12-12"), [7, 2])).toBe("bientot");
    expect(urgence(d("2026-12-19"), d("2026-12-11"), [7, 2])).toBe("plus_tard");
  });
  it("bornes : le jour même est urgent, la veille dépassée est en retard", () => {
    expect(urgence(d("2026-12-17"), d("2026-12-17"), [7, 2])).toBe("urgent");
    expect(urgence(d("2026-12-16"), d("2026-12-17"), [7, 2])).toBe("en_retard");
  });
  it("T34 : seuils du vendeur, dans n'importe quel ordre", () => {
    expect(urgence(d("2026-12-27"), d("2026-12-17"), [3, 10])).toBe("bientot");
    expect(urgence(d("2026-12-20"), d("2026-12-17"), [3, 10])).toBe("urgent");
  });
});

describe("elementsATraiter : décider d'un retour (rappel 1)", () => {
  it("T3 et T33 : échéance reportée, urgence calée sur la date avant report", () =>
    expect(elements(commande({ articles: [recu("a", "2026-12-05")] }), "2026-12-17")).toEqual([
      {
        type: "decider_retour",
        commandeId: "c1",
        retourId: null,
        colisId: null,
        date: "2026-12-21",
        dateCible: "2026-12-19",
        urgence: "urgent",
        joursRestants: 2,
        origine: "Par prudence (limite légale : lun. 21/12/2026, reportée : week-end)",
      },
    ]));
  it("dit l'origine de l'échéance", () => {
    expect(elements(commande({ articles: [recu("a", "2026-12-01")] }), "2026-12-01")[0]?.origine).toBe(
      "Délai légal (14 jours après réception)",
    );
    const vendeur = commande({
      politique: { delaiRetourJours: 30, departDelai: "reception_article" },
      articles: [recu("a", "2026-12-01")],
    });
    expect(elements(vendeur, "2026-12-01")[0]?.origine).toBe("Délai du vendeur");
    const annoncee = commande({ dateLimiteAnnoncee: d("2027-01-31"), articles: [recu("a", "2026-12-01")] });
    expect(elements(annoncee, "2026-12-01")[0]?.origine).toBe("Date limite annoncée");
  });
  it("T6 : rien à décider tant qu'un article est attendu", () =>
    expect(
      parType(
        elements(commande({ articles: [recu("a", "2026-12-02"), article("b")] }), "2026-12-10"),
        "decider_retour",
      ),
    ).toEqual([]));
  it("T9 : une réception corrigée fait passer de « bientôt » à « urgent » le 14/12/2026", () => {
    expect(elements(commande({ articles: [recu("a", "2026-12-05")] }), "2026-12-14")[0]?.urgence).toBe(
      "bientot",
    );
    expect(elements(commande({ articles: [recu("a", "2026-12-01")] }), "2026-12-14")[0]?.urgence).toBe(
      "urgent",
    );
  });
  it("T35 : échéance dépassée, en retard de 8 jours, jusqu'à « Je garde tout » ou l'archivage", () => {
    expect(elements(commande({ articles: [recu("a", "2026-11-25")] }), "2026-12-17")[0]).toMatchObject({
      urgence: "en_retard",
      joursRestants: -8,
    });
    expect(
      elements(commande({ articles: [recu("a", "2026-11-25", { statut: "conserve" })] }), "2026-12-17"),
    ).toEqual([]);
    expect(
      elements(
        commande({ archiveLe: "2026-12-17T08:00:00Z", articles: [recu("a", "2026-11-25")] }),
        "2026-12-17",
      ),
    ).toEqual([]);
  });
  it("T34 : applique les seuils du vendeur", () => {
    const c = commande({ politique: { delaisRappelJours: [10, 3] }, articles: [recu("a", "2026-12-01")] });
    expect(elements(c, "2026-12-05")[0]?.urgence).toBe("bientot"); // 10 jours avant le 15/12
    expect(elements(c, "2026-12-04")[0]?.urgence).toBe("plus_tard");
  });
  it("T20 : rien pour un particulier sans délai commercial", () =>
    expect(
      elements(
        commande({ politique: { droitLegal: false }, articles: [recu("a", "2026-12-05")] }),
        "2026-12-10",
      ),
    ).toEqual([]));
});

describe("elementsATraiter : retours (rappels 2 à 5)", () => {
  const a = recu("a", "2026-12-05", { prixUnitaire: 5490 });
  const avecRetour = (r: Parameters<typeof retour>[1], pol = {}) =>
    commande({
      politique: pol,
      articles: [a],
      retours: [retour("r", { articles: [{ articleId: "a", quantite: 1 }], ...r })],
    });

  it("rappel 2 : déclarer le retour avant la limite de l'article", () =>
    expect(elements(avecRetour({}), "2026-12-17")).toEqual([
      expect.objectContaining({
        type: "declarer_retour",
        retourId: "r",
        date: "2026-12-21",
        dateCible: "2026-12-19",
        urgence: "urgent",
      }),
    ]));
  it("rappel 2 sans échéance connue : sans échéance", () => {
    const c = commande({
      politique: { droitLegal: false },
      articles: [a],
      retours: [retour("r", { articles: [{ articleId: "a", quantite: 1 }] })],
    });
    expect(elements(c, "2026-12-17")).toEqual([
      expect.objectContaining({
        type: "declarer_retour",
        date: null,
        dateCible: null,
        urgence: "sans_echeance",
      }),
    ]);
  });
  it("rappel 3 : envoyer le colis retour (T8a)", () =>
    expect(elements(avecRetour({ declareLe: d("2026-12-01") }), "2026-12-14")).toEqual([
      expect.objectContaining({
        type: "envoyer_retour",
        date: "2026-12-15",
        urgence: "urgent",
        origine: "14 jours après la déclaration",
      }),
    ]));
  it("rappel 4, T31 : relancer le remboursement après la marge, en retard compté depuis la date attendue", () => {
    const r = { declareLe: d("2026-12-01"), envoyeLe: d("2026-12-20") };
    const pol = { delaiRemboursementJours: 10 };
    expect(elements(avecRetour(r, pol), "2027-01-01")).toEqual([]);
    expect(elements(avecRetour(r, pol), "2027-01-02")).toEqual([
      expect.objectContaining({
        type: "relancer_remboursement",
        date: "2026-12-30",
        urgence: "en_retard",
        joursRestants: -3,
      }),
    ]);
  });
  it("rappel 5, T32 : vérifier le remboursement après le délai de vérification", () => {
    const r = {
      declareLe: d("2026-12-01"),
      envoyeLe: d("2026-12-03"),
      emailRemboursementLe: d("2026-12-10"),
    };
    expect(elements(avecRetour(r), "2026-12-14")).toEqual([]);
    expect(elements(avecRetour(r), "2026-12-15")).toEqual([
      expect.objectContaining({ type: "verifier_remboursement", date: "2026-12-15", urgence: "urgent" }),
    ]);
  });
  it("rien pour un retour terminé ou archivé", () => {
    expect(elements(avecRetour({ remboursementVerifieLe: d("2026-12-15") }), "2026-12-17")).toEqual([]);
    expect(elements(avecRetour({ archiveLe: "2026-12-16T08:00:00Z" }), "2026-12-17")).toEqual([
      expect.objectContaining({ type: "decider_retour" }),
    ]);
  });
});

describe("elementsATraiter : colis attendus", () => {
  it("liste les colis non reçus et les articles sans suivi, hors du classement d'urgence", () => {
    const c = commande({
      articles: [article("a"), article("b"), recu("c", "2026-12-15")],
      colis: [
        colis("k1", { articleIds: ["a"], dateLivraisonPrevue: d("2026-12-18") }),
        colis("k2", { articleIds: ["c"], dateReception: d("2026-12-15") }),
      ],
    });
    expect(parType(elements(c, "2026-12-17"), "colis_attendu")).toEqual([
      expect.objectContaining({
        colisId: "k1",
        date: "2026-12-18",
        urgence: "sans_echeance",
        joursRestants: 1,
      }),
      expect.objectContaining({ colisId: null, date: null, urgence: "sans_echeance", joursRestants: null }),
    ]);
  });
});

describe("tri et compteur d'onglet", () => {
  it("trie par urgence, le plus ancien retard d'abord, colis attendus à la fin", () => {
    const liste = elements(
      [
        commande({ id: "plus-tard", articles: [recu("a", "2026-12-16")] }),
        commande({ id: "retard-recent", articles: [recu("a", "2026-11-30")] }),
        commande({ id: "colis", articles: [article("a")] }),
        commande({ id: "urgent", articles: [recu("a", "2026-12-05")] }),
        commande({ id: "retard-ancien", articles: [recu("a", "2026-11-20")] }),
        commande({ id: "bientot", articles: [recu("a", "2026-12-08")] }),
      ],
      "2026-12-17",
    );
    expect(liste.map((e) => [e.commandeId, e.urgence])).toEqual([
      ["retard-ancien", "en_retard"],
      ["retard-recent", "en_retard"],
      ["urgent", "urgent"],
      ["bientot", "bientot"],
      ["plus-tard", "plus_tard"],
      ["colis", "sans_echeance"],
    ]);
    expect(compteurOnglet(liste)).toBe(3);
  });
  it("garde l'ordre d'arrivée à égalité et met les colis sans date après les autres", () => {
    const liste = elements(
      [
        commande({ id: "sans-suivi", articles: [article("a")] }),
        commande({ id: "u1", articles: [recu("a", "2026-12-05")] }),
        commande({ id: "u2", articles: [recu("a", "2026-12-05")] }),
        commande({
          id: "colis-date",
          articles: [article("a")],
          colis: [colis("k", { articleIds: ["a"], dateLivraisonPrevue: d("2026-12-18") })],
        }),
      ],
      "2026-12-17",
    );
    expect(liste.map((e) => e.commandeId)).toEqual(["u1", "u2", "colis-date", "sans-suivi"]);
  });
  it("place un élément sans échéance après « plus tard » et avant les colis", () => {
    const liste = elements(
      [
        commande({ id: "colis", articles: [article("a")] }),
        commande({
          id: "sans",
          politique: { droitLegal: false },
          articles: [recu("a", "2026-12-05")],
          retours: [retour("r", { articles: [{ articleId: "a", quantite: 1 }] })],
        }),
        commande({ id: "plus-tard", articles: [recu("a", "2026-12-16")] }),
      ],
      "2026-12-17",
    );
    expect(liste.map((e) => e.commandeId)).toEqual(["plus-tard", "sans", "colis"]);
  });
});

describe("T38 : le jeu de démonstration des maquettes, au jeudi 17/12/2026 (a-traiter.html)", () => {
  const pol = (p: Partial<CommandeFaits["politique"]>) => p;
  const demonstration: CommandeFaits[] = [
    // ED-90211 : clavier reçu le 25/11, délai légal au 09/12 dépassé.
    commande({
      id: "ED-90211",
      dateCommande: d("2026-11-23"),
      politique: pol({ delaiRetourJours: 14, departDelai: "reception_article" }),
      articles: [recu("clavier", "2026-11-25")],
      colis: [colis("k1", { dateReception: d("2026-11-25"), articleIds: ["clavier"] })],
    }),
    // ED-88410 : écouteurs retournés, déclarés le 24/11, envoyés le 26/11, remboursement attendu le 08/12.
    commande({
      id: "ED-88410",
      dateCommande: d("2026-11-15"),
      politique: pol({ delaiRetourJours: 14, departDelai: "reception_article" }),
      articles: [recu("ecouteurs", "2026-11-20", { prixUnitaire: 5999 })],
      retours: [
        retour("r-ecouteurs", {
          articles: [{ articleId: "ecouteurs", quantite: 1 }],
          declareLe: d("2026-11-24"),
          envoyeLe: d("2026-11-26"),
        }),
      ],
    }),
    // AN-54877 : chemise, e-mail de remboursement le 10/12 (49,90 € annoncés pour 54,90 €), à vérifier depuis le 15/12.
    commande({
      id: "AN-54877",
      dateCommande: d("2026-11-18"),
      politique: pol({ delaiRetourJours: 30, departDelai: "reception_complete", delaiEnvoiJours: 30 }),
      articles: [recu("chemise", "2026-11-24", { prixUnitaire: 5490 })],
      retours: [
        retour("r-chemise", {
          articles: [{ articleId: "chemise", quantite: 1 }],
          declareLe: d("2026-11-28"),
          envoyeLe: d("2026-11-30"),
          emailRemboursementLe: d("2026-12-10"),
          montantAnnonce: 4990,
        }),
      ],
    }),
    // AN-55102 : pull déclaré le 01/12, à envoyer sous 30 jours (31/12) : plus tard.
    commande({
      id: "AN-55102",
      dateCommande: d("2026-11-25"),
      politique: pol({ delaiRetourJours: 30, departDelai: "reception_complete", delaiEnvoiJours: 30 }),
      articles: [recu("pull", "2026-11-29", { prixUnitaire: 8900 })],
      retours: [
        retour("r-pull", { articles: [{ articleId: "pull", quantite: 1 }], declareLe: d("2026-12-01") }),
      ],
    }),
    // AR-48213 : veste à déclarer (rappel 19/12), collant à décider (limite 21/12 reportée).
    commande({
      id: "AR-48213",
      dateCommande: d("2026-11-28"),
      politique: pol({ delaiRetourJours: 14, departDelai: "reception_complete" }),
      articles: [
        recu("veste", "2026-12-05", { prixUnitaire: 12990 }),
        recu("collant", "2026-12-05", { prixUnitaire: 6000 }),
      ],
      colis: [colis("k1", { dateReception: d("2026-12-05"), articleIds: ["veste", "collant"] })],
      retours: [retour("r-veste", { articles: [{ articleId: "veste", quantite: 1 }] })],
    }),
    // Placéo : sac reçu le 08/12, limite au 22/12 : bientôt.
    commande({
      id: "PLC-119402",
      dateCommande: d("2026-12-04"),
      politique: pol({ delaiRetourJours: 14, departDelai: "reception_article" }),
      articles: [recu("sac", "2026-12-08")],
      colis: [colis("k1", { dateReception: d("2026-12-08"), articleIds: ["sac"] })],
    }),
    // Placéo vendu par Cycles Rhône Pro : 30 jours après réception de chaque article, limite au 01/01/2027 : plus tard.
    commande({
      id: "PLC-118873",
      dateCommande: d("2026-11-30"),
      politique: pol({ delaiRetourJours: 30, departDelai: "reception_article" }),
      articles: [recu("lampe", "2026-12-02"), recu("batterie", "2026-12-09")],
      colis: [
        colis("k1", { dateReception: d("2026-12-02"), articleIds: ["lampe"] }),
        colis("k2", { dateReception: d("2026-12-09"), articleIds: ["batterie"] }),
      ],
    }),
    // ML-77120 : taies attendues (colis prévu le 18/12), délai légal pas commencé.
    commande({
      id: "ML-77120",
      dateCommande: d("2026-12-10"),
      politique: pol({ delaiRetourJours: 30, departDelai: "reception_article" }),
      articles: [recu("housse", "2026-12-14"), article("taies")],
      colis: [
        colis("k1", { dateReception: d("2026-12-14"), articleIds: ["housse"] }),
        colis("k2", { dateLivraisonPrevue: d("2026-12-18"), articleIds: ["taies"] }),
      ],
    }),
    // AR-49001 : chaussettes commandées le 16/12, pas encore de suivi.
    commande({
      id: "AR-49001",
      dateCommande: d("2026-12-16"),
      politique: pol({ delaiRetourJours: 14, departDelai: "reception_complete" }),
      articles: [article("chaussettes")],
    }),
    // OM-5521 : vendeur particulier, sans échéance ; AR-47390 : archivée.
    commande({
      id: "OM-5521",
      dateCommande: d("2026-12-08"),
      politique: pol({ droitLegal: false }),
      articles: [recu("montre", "2026-12-12")],
    }),
    commande({
      id: "AR-47390",
      dateCommande: d("2026-10-20"),
      archiveLe: "2026-11-21T10:00:00Z",
      politique: pol({ delaiRetourJours: 14, departDelai: "reception_complete" }),
      articles: [recu("gilet", "2026-10-25")],
    }),
  ];
  const liste = elements(demonstration, "2026-12-17");
  const section = (u: ElementATraiter["urgence"]) =>
    liste
      .filter((e) => e.type !== "colis_attendu" && e.urgence === u)
      .map((e) => `${e.type}:${e.commandeId}`);

  it("En retard 3, Urgent 2, Bientôt 1, Colis attendus 2, Plus tard 2 ; compteur 5", () => {
    expect(section("en_retard")).toEqual([
      "relancer_remboursement:ED-88410",
      "decider_retour:ED-90211",
      "verifier_remboursement:AN-54877",
    ]);
    expect(section("urgent")).toEqual(["declarer_retour:AR-48213", "decider_retour:AR-48213"]);
    expect(section("bientot")).toEqual(["decider_retour:PLC-119402"]);
    expect(parType(liste, "colis_attendu").map((e) => e.commandeId)).toEqual(["ML-77120", "AR-49001"]);
    expect(section("plus_tard")).toEqual(["envoyer_retour:AN-55102", "decider_retour:PLC-118873"]);
    expect(compteurOnglet(liste)).toBe(5);
  });
});
