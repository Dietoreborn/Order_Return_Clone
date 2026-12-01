import { describe, expect, it } from "vitest";
import { dateReceptionFinale, echeanceLegale } from "./delais-retour";
import { article, commande, recu } from "./fabriques.test-utils";

const recuLe = (le: string) => commande({ articles: [recu("a", le)] });

describe("dateReceptionFinale", () => {
  it("prend la réception la plus tardive des articles non annulés", () =>
    expect(
      dateReceptionFinale([recu("a", "2026-12-02"), recu("b", "2026-12-09", { statut: "conserve" })]),
    ).toBe("2026-12-09"));
  it("est nulle tant qu'un article non annulé est attendu", () =>
    expect(dateReceptionFinale([recu("a", "2026-12-02"), article("b")])).toBeNull());
  it("ignore les articles annulés (T10)", () =>
    expect(dateReceptionFinale([recu("a", "2026-12-02"), article("b", { statut: "annule" })])).toBe(
      "2026-12-02",
    ));
  it("est nulle sans article ou quand tout est annulé", () => {
    expect(dateReceptionFinale([])).toBeNull();
    expect(dateReceptionFinale([article("a", { statut: "annule" })])).toBeNull();
  });
});

describe("echeanceLegale", () => {
  it.each([
    ["T1, exemple de service-public.fr", "2025-06-03", "2025-06-17", "2025-06-17", null],
    ["T2, échéance un mardi", "2026-12-01", "2026-12-15", "2026-12-15", null],
    ["T3, échéance un samedi", "2026-12-05", "2026-12-19", "2026-12-21", "week-end"],
    ["T4, Noël puis week-end", "2026-12-11", "2026-12-25", "2026-12-28", "jour férié (Noël) puis week-end"],
    ["T5, lundi de Pâques", "2027-03-15", "2027-03-29", "2027-03-30", "jour férié (lundi de Pâques)"],
    ["T11, Armistice", "2026-10-28", "2026-11-11", "2026-11-12", "jour férié (Armistice)"],
    ["T12, lundi de Pentecôte", "2026-05-11", "2026-05-25", "2026-05-26", "jour férié (lundi de Pentecôte)"],
    ["T13, Ascension", "2026-04-30", "2026-05-14", "2026-05-15", "jour férié (Ascension)"],
    ["T14, Noël un samedi", "2027-12-11", "2027-12-25", "2027-12-27", "jour férié (Noël) puis week-end"],
    ["T15, année bissextile", "2028-02-15", "2028-02-29", "2028-02-29", null],
    ["T16, veille du jour de l'an", "2026-12-17", "2026-12-31", "2026-12-31", null],
  ])("%s : reçu le %s → brute %s, date %s", (_cas, le, brute, date, motifReport) =>
    expect(echeanceLegale(recuLe(le))).toEqual({ etat: "definie", brute, date, motifReport }),
  );

  it("T6 : n'a pas commencé tant qu'un article est attendu, puis part du dernier bien reçu", () => {
    expect(echeanceLegale(commande({ articles: [recu("a", "2026-12-02"), article("b")] }))).toEqual({
      etat: "non_commencee",
    });
    expect(
      echeanceLegale(commande({ articles: [recu("a", "2026-12-02"), recu("b", "2026-12-09")] })),
    ).toMatchObject({
      etat: "definie",
      date: "2026-12-23",
    });
  });

  it("T10 et T26 : un article annulé ne compte pas", () =>
    expect(
      echeanceLegale(commande({ articles: [recu("a", "2026-12-02"), article("b", { statut: "annule" })] })),
    ).toMatchObject({ etat: "definie", date: "2026-12-16" }));

  it("H9 : un article exclu, même attendu ou reçu plus tard, ne retarde pas l'échéance", () => {
    const exclu = { excluRetractation: true };
    expect(
      echeanceLegale(commande({ articles: [recu("a", "2026-12-02"), recu("b", "2026-12-20", exclu)] })),
    ).toMatchObject({ date: "2026-12-16" });
    expect(
      echeanceLegale(commande({ articles: [recu("a", "2026-12-02"), article("b", exclu)] })),
    ).toMatchObject({
      date: "2026-12-16",
    });
  });

  it("traite un article reçu sans date comme non reçu (donnée incohérente)", () =>
    expect(echeanceLegale(commande({ articles: [article("a", { statut: "recu" })] }))).toEqual({
      etat: "non_commencee",
    }));

  it("n'est pas applicable sans droit légal (T20) ou sans article éligible", () => {
    expect(
      echeanceLegale(commande({ politique: { droitLegal: false }, articles: [recu("a", "2026-12-02")] })),
    ).toEqual({
      etat: "non_applicable",
    });
    expect(
      echeanceLegale(commande({ articles: [recu("a", "2026-12-02", { excluRetractation: true })] })),
    ).toEqual({
      etat: "non_applicable",
    });
    expect(echeanceLegale(commande({ articles: [article("a", { statut: "annule" })] }))).toEqual({
      etat: "non_applicable",
    });
  });
});
