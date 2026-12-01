import { describe, expect, it } from "vitest";
import { lireDate } from "@/domaine/dates";
import { gabaritCommande, gabaritRetour, gabaritVendeur, genererPrompt } from "./prompts";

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

describe("genererPrompt « commande » (lot 4, D1 : modèle TrailRaceAtlas)", () => {
  const prompt = genererPrompt("commande", contexte);

  it("fige le texte", () => expect(prompt).toMatchSnapshot("commande"));

  it("demande de lire le document collé à la fin, sans rien déduire, et se termine par « Document fourni : »", () => {
    expect(prompt).toMatch(/^Tu remplis la fiche d'une commande passée en ligne/);
    expect(prompt).toContain("N'écris que ce que tu as lu");
    expect(prompt).toContain("« vendu par … »");
    expect(prompt).toContain(
      "vendeurs : altitude Running; Électro Discount; Placéo ; transporteurs : Colissimo; Mondial Relay.",
    );
    expect(prompt).toContain("(nous sommes le 2026-12-17)");
    expect(prompt.endsWith("\n\nDocument fourni :\n")).toBe(true);
    expect(prompt).not.toMatch(/\{\{/);
  });

  it("contient le gabarit JSON « commande », lisible tel quel", () => {
    const json = JSON.parse(prompt.slice(prompt.indexOf("\n{\n") + 1, prompt.lastIndexOf("}") + 1)) as Record<
      string,
      unknown
    >;
    expect(json).toMatchObject({ type: "commande", version_schema: 1 });
    expect(Object.keys(json)).toEqual(Object.keys(gabaritCommande));
    expect(Object.keys(gabaritCommande.colis[0]!)).toContain("date_livraison");
  });
});

describe("genererPrompt « retour » (lot 4, D1 et D6)", () => {
  it("fige le texte, depuis une commande et depuis « Ajouter »", () => {
    expect(
      genererPrompt("retour", {
        ...contexte,
        commande:
          "AR-48213 chez Altitude Running ; articles : Veste coupe-vent de trail (VCV-H-M-BN) × 1 ; Collant long de course (CLC-M) × 1",
      }),
    ).toMatchSnapshot("depuis une commande");
    expect(genererPrompt("retour", contexte)).toMatchSnapshot("depuis Ajouter");
  });

  it("donne la commande concernée, ou demande de la lire dans le document", () => {
    expect(genererPrompt("retour", { ...contexte, commande: "AR-48213 chez Altitude Running" })).toContain(
      "Commande concernée : AR-48213 chez Altitude Running.",
    );
    expect(genererPrompt("retour", contexte)).toContain(
      "Commande concernée : aucune indiquée, lis son numéro et son vendeur dans le document.",
    );
  });

  it("contient le gabarit JSON « retour » et se termine par « Document fourni : »", () => {
    const prompt = genererPrompt("retour", contexte);
    const json = JSON.parse(prompt.slice(prompt.indexOf("\n{\n") + 1, prompt.lastIndexOf("}") + 1)) as Record<
      string,
      unknown
    >;
    expect(json).toMatchObject({ type: "retour", version_schema: 1 });
    expect(Object.keys(json)).toEqual(Object.keys(gabaritRetour));
    expect(prompt.endsWith("\n\nDocument fourni :\n")).toBe(true);
  });
});
