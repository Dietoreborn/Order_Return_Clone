import { describe, expect, it } from "vitest";
import { lienDeSuivi, numeroReconnu } from "./liens";

const modele = "https://suivi.transporteur.exemple/{numero}?cp={code_postal}";

describe("lienDeSuivi (T36)", () => {
  it("remplace le numéro et le code postal", () =>
    expect(lienDeSuivi(modele, "6A12345678901", "69003")).toEqual({
      url: "https://suivi.transporteur.exemple/6A12345678901?cp=69003",
    }));
  it("signale le code postal manquant", () =>
    expect(lienDeSuivi(modele, "6A12345678901", null)).toEqual({ erreur: "code_postal_manquant" }));
  it("se passe du code postal quand le modèle n'en veut pas", () =>
    expect(lienDeSuivi("https://t.exemple/s?n={numero}", "X1", null)).toEqual({
      url: "https://t.exemple/s?n=X1",
    }));
  it("signale le modèle absent", () => {
    expect(lienDeSuivi(null, "X1", "69003")).toEqual({ erreur: "modele_absent" });
    expect(lienDeSuivi("  ", "X1", "69003")).toEqual({ erreur: "modele_absent" });
  });
  it("signale le numéro absent", () =>
    expect(lienDeSuivi(modele, " ", "69003")).toEqual({ erreur: "numero_absent" }));
  it("encode les valeurs et remplace chaque occurrence", () =>
    expect(lienDeSuivi("https://t.exemple/{numero}/{numero}", " AB 12/3 ", null)).toEqual({
      url: "https://t.exemple/AB%2012%2F3/AB%2012%2F3",
    }));
});

describe("numeroReconnu (essai de reconnaissance)", () => {
  it("dit si le numéro correspond au motif du transporteur", () => {
    expect(numeroReconnu("^[0-9][A-Z][0-9]{11}$", "6A12345678901")).toBe(true);
    expect(numeroReconnu("^[0-9][A-Z][0-9]{11}$", "XX")).toBe(false);
  });
  it("ne se prononce pas sans motif ou avec un motif invalide", () => {
    expect(numeroReconnu(null, "6A12345678901")).toBeNull();
    expect(numeroReconnu("[0-9", "6A12345678901")).toBeNull();
  });
});
