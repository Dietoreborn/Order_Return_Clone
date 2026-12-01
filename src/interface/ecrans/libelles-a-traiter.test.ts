import { beforeAll, describe, expect, it } from "vitest";
import { lireDate } from "@/domaine/dates";
import type { Commande, Reglages, Transporteur, Vendeur } from "@/donnees/depot";
import { DepotMemoire } from "@/donnees/depot-memoire";
import { chargerDemonstrationDans } from "../../../e2e/demonstration-depot";
import { vueATraiter, type VueATraiter } from "./libelles-a-traiter";

const nb = "\u00A0";
let ids: Record<string, string>;
let donnees: {
  commandes: Commande[];
  vendeurs: Map<string, Vendeur>;
  transporteurs: Map<string, Transporteur>;
  reglages: Reglages;
};

beforeAll(async () => {
  const depot = new DepotMemoire({ comptes: [{ email: "moi@exemple.fr", motDePasse: "secret-de-test" }] });
  await depot.seConnecter("moi@exemple.fr", "secret-de-test");
  ids = await chargerDemonstrationDans(depot);
  const vendeurs = [
    ...(await depot.listerVendeurs({ archives: false })),
    ...(await depot.listerVendeurs({ archives: true })),
  ];
  const transporteurs = await depot.listerTransporteurs({ archives: false });
  donnees = {
    commandes: [
      ...(await depot.listerCommandes({ archives: false })),
      ...(await depot.listerCommandes({ archives: true })),
    ],
    vendeurs: new Map(vendeurs.map((v) => [v.id, v])),
    transporteurs: new Map(transporteurs.map((t) => [t.id, t])),
    reglages: await depot.lireReglages(),
  };
});

const vue = (jour: string, reglages?: Partial<Reglages>): VueATraiter =>
  vueATraiter({ ...donnees, reglages: { ...donnees.reglages, ...reglages }, aujourdhui: lireDate(jour) });
const resume = (e: VueATraiter["sections"][number]["elements"][number]) => ({
  date: e.date,
  puce: e.puce,
  titre: e.titre,
  sousTitre: e.sousTitre,
  detail: e.detail,
  action: e.action.libelle,
  secondaire: e.secondaire?.libelle ?? null,
});

describe("À traiter au jeudi 17/12/2026, jeu de démonstration (a-traiter.html, critère 5)", () => {
  it("sections, effectifs et pastille", () => {
    const v = vue("2026-12-17");
    expect(v.sections.map((s) => [s.titre, s.elements.length])).toEqual([
      ["En retard", 3],
      ["Urgent", 2],
      ["Bientôt", 1],
      ["Plus tard", 2],
    ]);
    expect(v.colis).toHaveLength(2);
    expect(v.compteur).toBe(5);
  });

  it("En retard : relancer, délai dépassé, vérifier (ordre strict des dates, plan 4.7)", () => {
    const [relancer, depasse, verifier] = vue("2026-12-17").sections[0]!.elements.map(resume);
    expect(relancer).toEqual({
      date: "mar. 08/12/2026",
      puce: "En retard · 9 j",
      titre: "Relancer le remboursement",
      sousTitre: "Électro Discount · Écouteurs sans fil à réduction de bruit — Noir",
      detail: `59,99${nb}€ attendus · Remboursement légal (14 jours après déclaration du 24/11)`,
      action: "E-mail reçu",
      secondaire: null,
    });
    expect(depasse).toEqual({
      date: "mer. 09/12/2026",
      puce: "En retard · 8 j",
      titre: "Délai de retour dépassé",
      sousTitre: "Électro Discount · Clavier sans fil",
      detail: "Délai légal (14 jours après réception)",
      action: "Je garde tout",
      secondaire: "Archiver",
    });
    expect(verifier).toEqual({
      date: "mar. 15/12/2026",
      puce: "En retard · à vérifier",
      titre: "Vérifier le remboursement",
      sousTitre: "Atelier Nord · Chemise en flanelle — M — Vert forêt",
      detail: `49,90${nb}€ annoncés le jeu. 10/12/2026 · Écart : −5,00${nb}€`,
      action: "Vérifié sur mon compte",
      secondaire: null,
    });
  });

  it("Urgent : déclarer le retour de la veste, puis garder ou retourner le collant ; jalon du report", () => {
    const [declarer, decider] = vue("2026-12-17").sections[1]!.elements;
    expect(resume(declarer!)).toEqual({
      date: "avant le sam. 19/12/2026",
      puce: "Urgent · dans 2 jours",
      titre: "Déclarer le retour",
      sousTitre: "Altitude Running · Veste coupe-vent de trail — Homme",
      detail: "Par prudence (limite légale : lun. 21/12/2026)",
      action: "Déclaré au vendeur",
      secondaire: "Portail de retour",
    });
    expect(declarer!.jalon?.texte).toBe("Limite légale reportée du sam. 19/12 au lun. 21/12 (week-end)");
    expect(declarer!.vers).toBe(`/retours/${ids["retour:AR-48213"]}`);
    expect(resume(decider!)).toEqual({
      date: "lun. 21/12/2026",
      puce: "Urgent · dans 2 jours",
      titre: "Garder ou retourner",
      sousTitre: "Altitude Running · Collant long de course",
      detail: "Par prudence, les rappels visent le samedi 19/12",
      action: "Je garde tout",
      secondaire: "Créer un retour",
    });
    expect(decider!.jalon?.texte).toBe("Délai légal reporté du sam. 19/12 au lun. 21/12 (week-end)");
    expect(decider!.secondaire).toEqual({
      libelle: "Créer un retour",
      vers: `/retours/nouveau?commande=${ids["AR-48213"]}`,
    });
    expect(decider!.action.message).toBe("Collant long de course conservé");
  });

  it("Bientôt et Plus tard", () => {
    const v = vue("2026-12-17");
    expect(resume(v.sections[2]!.elements[0]!)).toEqual({
      date: "mar. 22/12/2026",
      puce: "Bientôt · dans 5 jours",
      titre: "Garder ou retourner",
      sousTitre: "Placéo · Sac à dos de randonnée 20 L",
      detail: "Délai légal (14 jours après réception)",
      action: "Je garde tout",
      secondaire: "Créer un retour",
    });
    expect(v.sections[2]!.elements[0]!.jalon).toBeNull();
    expect(v.sections[3]!.elements.map((e) => [e.titre, e.sousTitre, e.action.libelle])).toEqual([
      ["Envoyer le retour", "Atelier Nord · Pull col roulé en laine mérinos · RET-55102-1", "Marquer envoyé"],
      ["Garder ou retourner", "Placéo · Lampe frontale 900 lumens + 1 autre", "Je garde tout"],
    ]);
    expect(v.sections[3]!.elements[0]!.secondaire).toEqual({
      libelle: "Étiquette de retour",
      href: "https://suivi.transporteur.exemple/etiquette/57302918",
    });
    expect(v.prochaine).toBe(
      "jeu. 31/12/2026 (Atelier Nord · Pull col roulé en laine mérinos · RET-55102-1)",
    );
  });

  it("Colis attendus : colis suivi (suivi et retrait) et commande sans suivi", () => {
    const [attendu, sansSuivi] = vue("2026-12-17").colis;
    expect(attendu).toMatchObject({
      variante: "attendu",
      titre: "Maison Lune",
      lignes: [
        "Taies d'oreiller 65 × 65 cm (lot de 2)",
        "Mondial Relay 48291034 · prévue le ven. 18/12/2026",
      ],
      commandeId: ids["ML-77120"],
    });
    expect(attendu!.colisId).not.toBeNull();
    expect(attendu!.lienSuivi).toMatch(/48291034/);
    expect(sansSuivi).toMatchObject({
      variante: "sans-suivi",
      titre: "Altitude Running",
      lignes: ["Chaussettes de trail (lot de 3)", "Commande du mer. 16/12/2026 · pas encore de suivi"],
      colisId: null,
      vers: `/commandes/${ids["AR-49001"]}/modifier`,
    });
  });
});

describe("À traiter : seuils et cas limites", () => {
  it("critère 6 : les seuils des réglages changent le classement (10 et 6 j : le sac passe en Urgent ; 3 et 1 j : plus rien d'urgent)", () => {
    const larges = vue("2026-12-17", { delaisRappelJours: [10, 6] });
    expect(larges.sections.find((s) => s.titre === "Urgent")!.elements.map((e) => e.titre)).toEqual([
      "Déclarer le retour",
      "Garder ou retourner",
      "Garder ou retourner",
    ]);
    const serres = vue("2026-12-17", { delaisRappelJours: [3, 1] });
    expect(serres.sections.map((s) => s.titre)).toEqual(["En retard", "Bientôt", "Plus tard"]);
    expect(serres.compteur).toBe(3);
  });

  it("sans commande : rien, pas de prochaine échéance", () => {
    const v = vueATraiter({ ...donnees, commandes: [], aujourdhui: lireDate("2026-12-17") });
    expect([v.sections, v.colis, v.compteur, v.prochaine]).toEqual([[], [], 0, null]);
  });
});
