import { describe, expect, it } from "vitest";
import { lireDate as d } from "./dates";
import { dimancheDePaques, estJourOuvrable, joursFeries, reporterAuJourOuvrable } from "./feries";

describe("dimancheDePaques (T17)", () => {
  it.each([
    [2025, "2025-04-20"],
    [2026, "2026-04-05"],
    [2027, "2027-03-28"],
    [2028, "2028-04-16"],
    [2029, "2029-04-01"],
    [2030, "2030-04-21"],
  ])("%i → %s", (annee, attendu) => expect(dimancheDePaques(annee)).toBe(attendu));
});

describe("joursFeries", () => {
  it("donne les onze jours fériés de métropole en 2026", () =>
    expect([...joursFeries(2026)]).toEqual([
      ["2026-01-01", "jour de l'an"],
      ["2026-04-06", "lundi de Pâques"],
      ["2026-05-01", "fête du Travail"],
      ["2026-05-08", "Victoire 1945"],
      ["2026-05-14", "Ascension"],
      ["2026-05-25", "lundi de Pentecôte"],
      ["2026-07-14", "fête nationale"],
      ["2026-08-15", "Assomption"],
      ["2026-11-01", "Toussaint"],
      ["2026-11-11", "Armistice"],
      ["2026-12-25", "Noël"],
    ]));
  it("place l'Ascension 2026 au 14/05 et le lundi de Pentecôte 2027 au 17/05 (T17)", () => {
    expect(joursFeries(2026).get(d("2026-05-14"))).toBe("Ascension");
    expect(joursFeries(2027).get(d("2027-05-17"))).toBe("lundi de Pentecôte");
  });
  it("ne compte ni le Vendredi saint ni le 26 décembre (H5)", () => {
    expect(joursFeries(2026).has(d("2026-04-03"))).toBe(false);
    expect(joursFeries(2026).has(d("2026-12-26"))).toBe(false);
  });
});

describe("estJourOuvrable", () => {
  it("exclut samedi, dimanche et jours fériés", () => {
    expect(estJourOuvrable(d("2026-12-17"))).toBe(true);
    expect(estJourOuvrable(d("2026-12-19"))).toBe(false);
    expect(estJourOuvrable(d("2026-12-20"))).toBe(false);
    expect(estJourOuvrable(d("2026-12-25"))).toBe(false);
  });
});

describe("reporterAuJourOuvrable", () => {
  it.each([
    ["T3, samedi", "2026-12-19", "2026-12-21", "week-end"],
    ["T4, Noël un vendredi", "2026-12-25", "2026-12-28", "jour férié (Noël) puis week-end"],
    ["T5, lundi de Pâques", "2027-03-29", "2027-03-30", "jour férié (lundi de Pâques)"],
    ["T11, Armistice", "2026-11-11", "2026-11-12", "jour férié (Armistice)"],
    ["T12, lundi de Pentecôte", "2026-05-25", "2026-05-26", "jour férié (lundi de Pentecôte)"],
    ["T13, Ascension", "2026-05-14", "2026-05-15", "jour férié (Ascension)"],
    ["T14, Noël un samedi", "2027-12-25", "2027-12-27", "jour férié (Noël) puis week-end"],
    [
      "week-end puis lundi férié",
      "2026-05-23",
      "2026-05-26",
      "week-end puis jour férié (lundi de Pentecôte)",
    ],
    ["jour de l'an un vendredi", "2027-01-01", "2027-01-04", "jour férié (jour de l'an) puis week-end"],
  ])("%s : %s → %s", (_cas, brute, date, motif) =>
    expect(reporterAuJourOuvrable(d(brute))).toEqual({ date, motif }),
  );

  it.each([
    ["T1", "2025-06-17"],
    ["T2", "2026-12-15"],
    ["T15, 29 février", "2028-02-29"],
    ["T16, veille du jour de l'an", "2026-12-31"],
  ])("%s : %s n'est pas reporté", (_cas, date) =>
    expect(reporterAuJourOuvrable(d(date))).toEqual({ date, motif: null }),
  );
});
