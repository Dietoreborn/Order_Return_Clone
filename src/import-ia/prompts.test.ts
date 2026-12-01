import { describe, expect, it } from "vitest";
import { lireDate } from "@/domaine/dates";
import { genererPrompt } from "./prompts";

const contexte = {
  dateDuJour: lireDate("2026-12-17"),
  vendeurs: ["Placéo", "altitude Running", "Électro Discount"],
  transporteurs: ["Mondial Relay", "Colissimo"],
};

describe("genererPrompt (plan, 6.2)", () => {
  it("fige le texte du prompt « vendeur »", () =>
    expect(genererPrompt("vendeur", contexte)).toMatchSnapshot());

  it("injecte la date du jour et les noms enregistrés, triés et séparés par des points-virgules", () => {
    const prompt = genererPrompt("vendeur", contexte);
    expect(prompt).toContain("- Date du jour : 2026-12-17.");
    expect(prompt).toContain("- Vendeurs enregistrés : altitude Running; Électro Discount; Placéo.");
    expect(prompt).toContain("- Transporteurs enregistrés : Colissimo; Mondial Relay.");
    expect(prompt).toContain('Le champ "type" vaut "vendeur" et le champ "version_schema" vaut 1.');
    expect(prompt).not.toMatch(/\{\{|\[BLOC COMMUN\]/);
  });

  it("écrit « aucun » quand rien n'est enregistré", () => {
    const prompt = genererPrompt("vendeur", { ...contexte, vendeurs: [], transporteurs: [] });
    expect(prompt).toContain("- Vendeurs enregistrés : aucun.");
    expect(prompt).toContain("- Transporteurs enregistrés : aucun.");
  });

  it("termine par l'adresse du vendeur quand elle est donnée, sinon par « Document fourni : »", () => {
    expect(
      genererPrompt("vendeur", { ...contexte, document: " https://www.altitude-running.exemple " }),
    ).toMatch(/Document fourni :\nhttps:\/\/www\.altitude-running\.exemple$/);
    expect(genererPrompt("vendeur", contexte)).toMatch(/Document fourni :$/);
  });
});
