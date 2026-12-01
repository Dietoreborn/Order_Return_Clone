import { describe, expect, it } from "vitest";
import { lireDate } from "@/domaine/dates";
import { gabaritVendeur, genererPrompt } from "./prompts";

const contexte = {
  dateDuJour: lireDate("2026-12-17"),
  vendeurs: ["Placéo", "altitude Running", "Électro Discount"],
  transporteurs: ["Mondial Relay", "Colissimo"],
};
const avecAdresse = { ...contexte, document: " https://www.amazon.fr " };

describe("genererPrompt « vendeur » (plan, 6.2 ; modèle du prompt de TrailRaceAtlas)", () => {
  it("fige le texte, avec et sans adresse", () => {
    expect(genererPrompt("vendeur", avecAdresse)).toMatchSnapshot("avec adresse");
    expect(genererPrompt("vendeur", contexte)).toMatchSnapshot("sans adresse");
  });

  it("place l'adresse en tête et fait chercher les pages des retours sur le site", () => {
    const prompt = genererPrompt("vendeur", avecAdresse);
    expect(prompt).toMatch(/^Tu remplis la fiche d'un vendeur en ligne/);
    expect(prompt).toContain("\n\nVendeur : https://www.amazon.fr\n\n");
    expect(prompt).toContain("trouve toi-même, sur le même site, les pages qui parlent des retours");
    expect(prompt).toContain("conditions générales de vente");
    expect(prompt).toContain("avec les adresses web en clair (pas de lien Markdown)");
  });

  it("sans adresse, demande de lire le document joint", () => {
    const prompt = genererPrompt("vendeur", contexte);
    expect(prompt).toContain("Vendeur : voir le document joint à ce message");
    expect(prompt).toContain("1. Lis le document joint.");
  });

  it("injecte la date du jour et les noms enregistrés, triés, ou « aucun »", () => {
    const prompt = genererPrompt("vendeur", avecAdresse);
    expect(prompt).toContain(
      "vendeurs : altitude Running; Électro Discount; Placéo ; transporteurs : Colissimo; Mondial Relay.",
    );
    expect(prompt).toContain("(nous sommes le 2026-12-17)");
    expect(genererPrompt("vendeur", { ...contexte, vendeurs: [], transporteurs: [] })).toContain(
      "vendeurs : aucun ; transporteurs : aucun.",
    );
    expect(prompt).not.toMatch(/\{\{/);
  });

  it("se termine par le gabarit JSON, lisible tel quel", () => {
    const prompt = genererPrompt("vendeur", avecAdresse);
    const json = JSON.parse(prompt.slice(prompt.indexOf("\n{\n") + 1)) as Record<string, unknown>;
    expect(json.type).toBe("vendeur");
    expect(json.version_schema).toBe(1);
    expect(Object.keys(json)).toEqual(Object.keys(gabaritVendeur));
    expect(Object.keys(json)).toContain("remarques");
  });
});
