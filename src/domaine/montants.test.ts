import { describe, expect, it } from "vitest";
import { formaterMontant, versCentimes } from "./montants";

const nbsp = " ";
const fine = " ";

describe("versCentimes (H3)", () => {
  it.each([
    [24.9, 2490],
    [0.1 + 0.2, 30],
    [129.9, 12990],
    [12.5, 1250],
    [1.005, 101],
    [0, 0],
  ])("%d → %i", (euros, centimes) => expect(versCentimes(euros)).toBe(centimes));
  it("refuse un nombre non fini", () => expect(() => versCentimes(Number.NaN)).toThrow("Montant invalide"));
});

describe("formaterMontant", () => {
  it("formate en euros avec une espace insécable (T30)", () =>
    expect(formaterMontant(15490, "EUR")).toBe(`154,90${nbsp}€`));
  it("garde les centimes à deux chiffres", () => expect(formaterMontant(1290, "EUR")).toBe(`12,90${nbsp}€`));
  it("sépare les milliers par une espace fine insécable", () =>
    expect(formaterMontant(123456, "EUR")).toBe(`1${fine}234,56${nbsp}€`));
  it("signe un écart négatif", () => expect(formaterMontant(-10, "EUR")).toBe(`-0,10${nbsp}€`));
  it("écrit le code ISO pour une autre devise (H18)", () =>
    expect(formaterMontant(1200, "USD")).toBe(`12,00${nbsp}USD`));
});
