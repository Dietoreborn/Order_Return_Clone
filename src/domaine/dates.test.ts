import { describe, expect, it } from "vitest";
import {
  ErreurDate,
  aujourdhuiAParis,
  ajouterJours,
  ecartEnJours,
  formaterDate,
  jourDeLaSemaine,
  lireDate,
  plusProche,
  plusTardive,
} from "./dates";

const d = lireDate;

describe("lireDate (T19)", () => {
  it("refuse le 29 février d'une année non bissextile", () =>
    expect(() => lireDate("2026-02-29")).toThrow(ErreurDate));
  it("accepte le 29 février d'une année bissextile", () => expect(lireDate("2028-02-29")).toBe("2028-02-29"));
  it("refuse le format JJ/MM/AAAA", () => expect(() => lireDate("29/02/2028")).toThrow(ErreurDate));
  it("refuse les mois et jours sans zéro", () => expect(() => lireDate("2026-1-5")).toThrow(ErreurDate));
  it("refuse un mois ou un jour hors calendrier", () => {
    expect(() => lireDate("2026-13-01")).toThrow(ErreurDate);
    expect(() => lireDate("2026-04-31")).toThrow(ErreurDate);
    expect(() => lireDate("2026-00-10")).toThrow(ErreurDate);
    expect(() => lireDate("2026-01-00")).toThrow(ErreurDate);
  });
  it("traite les siècles selon le calendrier grégorien", () => {
    expect(() => lireDate("2100-02-29")).toThrow(ErreurDate);
    expect(lireDate("2000-02-29")).toBe("2000-02-29");
  });
  it("donne un message en français", () =>
    expect(() => lireDate("hier")).toThrow("Date invalide : « hier »"));
});

describe("aujourdhuiAParis (T18)", () => {
  it.each([
    ["2026-12-31T23:30:00Z", "2027-01-01"],
    ["2026-06-30T22:30:00Z", "2026-07-01"],
    ["2026-03-29T00:30:00Z", "2026-03-29"],
    ["2026-10-25T22:59:00Z", "2026-10-25"],
    ["2026-10-25T23:00:00Z", "2026-10-26"],
  ])("%s → %s", (instant, attendu) => expect(aujourdhuiAParis(new Date(instant))).toBe(attendu));
});

describe("ajouterJours et ecartEnJours", () => {
  it.each([
    ["2026-12-01", 14, "2026-12-15"],
    ["2026-12-31", 1, "2027-01-01"],
    ["2028-02-28", 1, "2028-02-29"],
    ["2026-02-28", 1, "2026-03-01"],
    ["2026-03-01", -1, "2026-02-28"],
    ["2000-01-01", 366, "2001-01-01"],
    ["1999-12-31", 0, "1999-12-31"],
  ] as const)("%s + %i = %s", (depart, n, attendu) => expect(ajouterJours(d(depart), n)).toBe(attendu));

  it("compte les jours entre deux dates, négatifs dans le passé", () => {
    expect(ecartEnJours(d("2026-12-01"), d("2027-01-01"))).toBe(31);
    expect(ecartEnJours(d("2026-12-17"), d("2026-12-09"))).toBe(-8);
    expect(ecartEnJours(d("2028-02-01"), d("2028-03-01"))).toBe(29);
  });
});

describe("jourDeLaSemaine", () => {
  it.each([
    ["2026-12-17", 4],
    ["2026-12-19", 6],
    ["2026-12-20", 7],
    ["2026-12-21", 1],
    ["2025-06-17", 2],
  ] as const)("%s → %i", (date, jour) => expect(jourDeLaSemaine(d(date))).toBe(jour));
});

describe("plusTardive et plusProche", () => {
  it("ignorent les valeurs nulles", () => {
    expect(plusTardive(null, d("2026-12-01"), d("2026-11-30"))).toBe("2026-12-01");
    expect(plusProche(null, d("2026-12-01"), d("2026-11-30"))).toBe("2026-11-30");
  });
  it("renvoient null sans date", () => {
    expect(plusTardive(null, null)).toBeNull();
    expect(plusProche()).toBeNull();
  });
});

describe("formaterDate", () => {
  it("formate au style court", () => expect(formaterDate(d("2026-12-08"), "court")).toBe("08/12/2026"));
  it("formate avec le jour abrégé", () =>
    expect(formaterDate(d("2026-12-08"), "avecJour")).toBe("mar. 08/12/2026"));
  it("formate au style long", () =>
    expect(formaterDate(d("2026-12-08"), "long")).toBe("mardi 8 décembre 2026"));
  it("couvre les sept jours et les mois", () => {
    expect(formaterDate(d("2026-12-13"), "avecJour")).toBe("dim. 13/12/2026");
    expect(formaterDate(d("2027-01-01"), "long")).toBe("vendredi 1er janvier 2027");
    expect(formaterDate(d("2026-08-15"), "long")).toBe("samedi 15 août 2026");
  });
});
