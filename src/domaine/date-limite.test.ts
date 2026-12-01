import { describe, expect, it } from "vitest";
import { dateCommerciale, dateLimiteArticle, dateLimiteCommande, quantiteConcernee } from "./delais-retour";
import { article, commande, d, recu, retour } from "./fabriques.test-utils";

const parArticle30 = { delaiRetourJours: 30, departDelai: "reception_article" as const };

describe("dateCommerciale", () => {
  it("T22 : la date annoncée remplace le calcul", () =>
    expect(
      dateCommerciale(recu("a", "2026-12-05"), commande({ dateLimiteAnnoncee: d("2027-01-31") })),
    ).toEqual({
      etat: "definie",
      date: "2027-01-31",
      origine: "annoncee",
      approximation: null,
    }));
  it("est absente sans délai commercial", () =>
    expect(dateCommerciale(recu("a", "2026-12-05"), commande())).toEqual({ etat: "aucune" }));
  it("part de la date de commande", () =>
    expect(
      dateCommerciale(
        recu("a", "2026-12-05"),
        commande({ politique: { delaiRetourJours: 30, departDelai: "commande" } }),
      ),
    ).toMatchObject({ date: "2026-12-20", origine: "commerciale" }));
  it("T24 : part de l'expédition, ou de la commande par prudence si elle est inconnue (H6)", () => {
    const c = commande({ politique: { delaiRetourJours: 30, departDelai: "expedition" } });
    expect(dateCommerciale(recu("a", "2026-12-05", { dateExpedition: d("2026-12-03") }), c)).toEqual({
      etat: "definie",
      date: "2027-01-02",
      origine: "commerciale",
      approximation: null,
    });
    expect(dateCommerciale(recu("a", "2026-12-05"), c)).toEqual({
      etat: "definie",
      date: "2026-12-20",
      origine: "commerciale",
      approximation: "expedition_inconnue",
    });
  });
  it("part de la réception de l'article, sinon n'a pas commencé", () => {
    const c = commande({ politique: parArticle30 });
    expect(dateCommerciale(recu("a", "2026-12-02"), c)).toMatchObject({ date: "2027-01-01" });
    expect(dateCommerciale(article("b"), c)).toEqual({ etat: "non_commencee" });
  });
  it("T25 : part de la réception complète, sinon n'a pas commencé", () => {
    const pol = { delaiRetourJours: 30, departDelai: "reception_complete" as const };
    const complete = commande({
      politique: pol,
      articles: [recu("a", "2026-12-02"), recu("b", "2026-12-09")],
    });
    expect(dateCommerciale(complete.articles[0]!, complete)).toMatchObject({ date: "2027-01-08" });
    expect(dateCommerciale(complete.articles[1]!, complete)).toMatchObject({ date: "2027-01-08" });
    const partielle = commande({ politique: pol, articles: [recu("a", "2026-12-02"), article("b")] });
    expect(dateCommerciale(partielle.articles[0]!, partielle)).toEqual({ etat: "non_commencee" });
  });
});

describe("quantiteConcernee", () => {
  it("T29 : retire les quantités déjà dans des retours non archivés", () => {
    const a = recu("a", "2026-12-05", { quantite: 2 });
    const c = commande({
      articles: [a],
      retours: [
        retour("r1", { articles: [{ articleId: "a", quantite: 1 }] }),
        retour("r2", { articles: [{ articleId: "a", quantite: 1 }], archiveLe: "2026-12-10T10:00:00Z" }),
      ],
    });
    expect(quantiteConcernee(a, c)).toBe(1);
  });
  it("vaut 0 pour un article attendu, annulé ou conservé", () => {
    expect(quantiteConcernee(article("a"), commande())).toBe(0);
    expect(quantiteConcernee(article("a", { statut: "annule" }), commande())).toBe(0);
    expect(quantiteConcernee(recu("a", "2026-12-05", { statut: "conserve" }), commande())).toBe(0);
  });
});

describe("dateLimiteArticle", () => {
  it("T7 : la plus tardive du légal et du commercial, par article", () => {
    const c = commande({
      politique: parArticle30,
      articles: [recu("a", "2026-12-02"), recu("b", "2026-12-09")],
    });
    expect(dateLimiteArticle(c.articles[0]!, c)).toMatchObject({
      etat: "definie",
      date: "2027-01-01",
      origine: "commerciale",
      dateRappel: "2027-01-01",
    });
    expect(dateLimiteArticle(c.articles[1]!, c)).toMatchObject({
      date: "2027-01-08",
      origine: "commerciale",
    });
  });
  it("T23 : le légal l'emporte, rappel calé sur l'échéance avant report", () => {
    const c = commande({
      politique: { delaiRetourJours: 30, departDelai: "commande" },
      articles: [recu("a", "2026-12-05")],
    });
    expect(dateLimiteArticle(c.articles[0]!, c)).toMatchObject({
      date: "2026-12-21",
      origine: "legale",
      dateRappel: "2026-12-19",
    });
  });
  it("à égalité, l'origine légale est retenue", () => {
    const c = commande({ dateLimiteAnnoncee: d("2026-12-15"), articles: [recu("a", "2026-12-01")] });
    expect(dateLimiteArticle(c.articles[0]!, c)).toMatchObject({ date: "2026-12-15", origine: "legale" });
  });
  it("T21 : un article exclu n'a que le commercial, sans report", () => {
    const c = commande({
      politique: parArticle30,
      articles: [recu("a", "2026-12-05", { excluRetractation: true })],
    });
    expect(dateLimiteArticle(c.articles[0]!, c)).toMatchObject({
      date: "2027-01-04",
      origine: "commerciale",
      dateRappel: "2027-01-04",
      legale: { etat: "non_applicable" },
    });
  });
  it("T22 : la date annoncée plus tardive l'emporte", () => {
    const c = commande({ dateLimiteAnnoncee: d("2027-01-31"), articles: [recu("a", "2026-12-05")] });
    expect(dateLimiteArticle(c.articles[0]!, c)).toMatchObject({ date: "2027-01-31", origine: "annoncee" });
  });
  it("T20 : ni légal ni commercial, aucune échéance", () => {
    const c = commande({ politique: { droitLegal: false }, articles: [recu("a", "2026-12-05")] });
    expect(dateLimiteArticle(c.articles[0]!, c)).toEqual({ etat: "aucune" });
  });
  it("légal non commencé : date commerciale indicative, sans rappel", () => {
    const c = commande({ politique: parArticle30, articles: [recu("a", "2026-12-02"), article("b")] });
    expect(dateLimiteArticle(c.articles[0]!, c)).toEqual({
      etat: "legale_non_commencee",
      indicative: "2027-01-01",
    });
    expect(dateLimiteArticle(c.articles[1]!, c)).toEqual({ etat: "legale_non_commencee", indicative: null });
  });
  it("un article attendu sans droit légal n'a pas encore d'échéance", () => {
    const c = commande({ politique: { droitLegal: false, delaiRetourJours: 30, departDelai: "commande" } });
    expect(dateLimiteArticle(article("a"), c)).toEqual({
      etat: "legale_non_commencee",
      indicative: "2026-12-20",
    });
  });
  it("T29 : n'est plus concerné une fois conservé, annulé ou entièrement retourné", () => {
    const a = recu("a", "2026-12-05", { quantite: 2 });
    const retourne = commande({
      articles: [a],
      retours: [retour("r", { articles: [{ articleId: "a", quantite: 2 }] })],
    });
    expect(dateLimiteArticle(a, retourne)).toEqual({ etat: "non_concerne" });
    expect(dateLimiteArticle(a, retourne, { ignorerRetours: true })).toMatchObject({ etat: "definie" });
    expect(dateLimiteArticle(recu("a", "2026-12-05", { statut: "conserve" }), commande())).toEqual({
      etat: "non_concerne",
    });
    expect(dateLimiteArticle(article("a", { statut: "annule" }), commande())).toEqual({
      etat: "non_concerne",
    });
  });
});

describe("dateLimiteCommande", () => {
  it("T7 : la plus proche des dates des articles, avec l'article qui la porte", () => {
    const c = commande({
      politique: parArticle30,
      articles: [recu("a", "2026-12-02"), recu("b", "2026-12-09")],
    });
    expect(dateLimiteCommande(c)).toEqual({
      etat: "definie",
      date: "2027-01-01",
      origine: "commerciale",
      dateRappel: "2027-01-01",
      motifReport: null,
      articleIds: ["a"],
    });
  });
  it("T3 : garde le motif de report et le rappel avant report", () =>
    expect(dateLimiteCommande(commande({ articles: [recu("a", "2026-12-05")] }))).toEqual({
      etat: "definie",
      date: "2026-12-21",
      origine: "legale",
      dateRappel: "2026-12-19",
      motifReport: "week-end",
      articleIds: ["a"],
    }));
  it("T9 : une réception corrigée change la date limite, rien n'est stocké", () => {
    expect(dateLimiteCommande(commande({ articles: [recu("a", "2026-12-05")] }))).toMatchObject({
      date: "2026-12-21",
    });
    expect(dateLimiteCommande(commande({ articles: [recu("a", "2026-12-01")] }))).toMatchObject({
      date: "2026-12-15",
    });
  });
  it("prend le rappel le plus proche, même s'il vient d'un autre article", () => {
    const c = commande({
      politique: { delaiRetourJours: 30, departDelai: "commande" },
      articles: [recu("a", "2026-12-05", { excluRetractation: true }), recu("b", "2026-12-05")],
    });
    // a (exclu) : commercial 20/12, rappel 20/12. b : légal 21/12 (brute 19/12) > commercial 20/12, rappel 19/12.
    expect(dateLimiteCommande(c)).toMatchObject({
      date: "2026-12-20",
      dateRappel: "2026-12-19",
      articleIds: ["a"],
    });
    const egalite = commande({ articles: [recu("a", "2026-12-05"), recu("b", "2026-12-05")] });
    expect(dateLimiteCommande(egalite)).toMatchObject({ articleIds: ["a", "b"], dateRappel: "2026-12-19" });
  });
  it("T6 : légal non commencé tant qu'un article est attendu", () => {
    const c = commande({ politique: parArticle30, articles: [recu("a", "2026-12-02"), article("b")] });
    expect(dateLimiteCommande(c)).toEqual({ etat: "legale_non_commencee", indicative: "2027-01-01" });
  });
  it("T20, T29 et archivage : aucune échéance", () => {
    expect(
      dateLimiteCommande(commande({ politique: { droitLegal: false }, articles: [recu("a", "2026-12-05")] })),
    ).toEqual({ etat: "aucune" });
    expect(
      dateLimiteCommande(commande({ articles: [recu("a", "2026-12-05", { statut: "conserve" })] })),
    ).toEqual({
      etat: "aucune",
    });
    expect(
      dateLimiteCommande(
        commande({ archiveLe: "2026-12-10T10:00:00Z", articles: [recu("a", "2026-12-05")] }),
      ),
    ).toEqual({ etat: "aucune" });
  });
  it("T29 : un retour partiel laisse la date limite à la commande", () => {
    const a = recu("a", "2026-12-05", { quantite: 2 });
    const c = commande({
      articles: [a],
      retours: [retour("r", { articles: [{ articleId: "a", quantite: 1 }] })],
    });
    expect(dateLimiteCommande(c)).toMatchObject({ etat: "definie", date: "2026-12-21" });
  });
});
