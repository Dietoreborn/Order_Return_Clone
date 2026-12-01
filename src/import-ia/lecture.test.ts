import { describe, expect, it } from "vitest";
import { extraireObjetJson, localiserErreurJson, retirerExemples, verifierEnTete } from "./lecture";

describe("extraireObjetJson (plan, 6.5)", () => {
  it("lit un objet entouré de texte et de balises de bloc de code", () =>
    expect(
      extraireObjetJson(
        'Voici la fiche :\n```json\n{ "type": "vendeur", "nom": "A {b}" }\n```\nBonne journée',
      ),
    ).toEqual({
      ok: true,
      objet: { type: "vendeur", nom: "A {b}" },
    }));
  it("retire le BOM, les espaces de largeur nulle et les espaces insécables", () =>
    expect(extraireObjetJson('﻿{​"type": "vendeur"}')).toEqual({ ok: true, objet: { type: "vendeur" } }));
  it("tient compte des accolades et guillemets échappés dans les chaînes", () =>
    expect(extraireObjetJson('{"notes": "un \\"}\\" piège"}')).toEqual({
      ok: true,
      objet: { notes: 'un "}" piège' },
    }));
  it("refuse une réponse sans objet", () =>
    expect(extraireObjetJson("Je ne peux pas consulter ce site.")).toEqual({
      ok: false,
      erreur: "Aucun objet JSON trouvé dans la réponse. Recopiez toute la réponse de l'IA.",
    }));
  it("refuse plusieurs objets au premier niveau", () =>
    expect(extraireObjetJson('{"a": 1}\n{"b": 2}')).toEqual({
      ok: false,
      erreur: "La réponse contient plusieurs objets JSON : n'en gardez qu'un.",
    }));
  it("situe une erreur de syntaxe par ligne et colonne, avec un extrait", () => {
    const resultat = extraireObjetJson(
      '{\n  "type": "vendeur",\n  "nom": "Placéo"\n  "nature": "boutique"\n}',
    );
    expect(resultat.ok).toBe(false);
    expect(!resultat.ok && resultat.erreur).toMatch(/^JSON illisible, ligne 4, colonne 3 : /);
  });
  it("signale un objet jamais refermé", () =>
    expect(extraireObjetJson('{"type": "vendeur"')).toEqual({
      ok: false,
      erreur:
        "JSON incomplet : l'accolade ouvrante n'est jamais refermée. Recopiez toute la réponse de l'IA.",
    }));
});

describe("localiserErreurJson : messages des trois navigateurs", () => {
  const source = '{\n  "a": 1\n  "b": 2\n}';
  const attendu = 'JSON illisible, ligne 3, colonne 3 : « "b": 2 } »';
  it("Chrome : position", () =>
    expect(
      localiserErreurJson(source, "Expected ',' or '}' after property value in JSON at position 13"),
    ).toBe(attendu));
  it("Firefox : ligne et colonne", () =>
    expect(
      localiserErreurJson(source, "JSON.parse: expected ',' or '}' at line 3 column 3 of the JSON data"),
    ).toBe(attendu));
  it("Safari : aucun emplacement", () =>
    expect(localiserErreurJson(source, "JSON Parse error: Expected '}'")).toBe(
      "JSON illisible : vérifiez les virgules, les guillemets et les accolades, ou redemandez la réponse à l'IA.",
    ));
});

describe("verifierEnTete", () => {
  it("accepte le bon type et la version 1", () =>
    expect(verifierEnTete({ type: "vendeur", version_schema: 1 }, "vendeur")).toEqual([]));
  it("signale un type manquant ou différent, avec l'article qui convient", () => {
    expect(verifierEnTete({ version_schema: 1 }, "vendeur")).toEqual(["Type : champ manquant"]);
    expect(verifierEnTete({ type: "commande", version_schema: 1 }, "vendeur")).toEqual([
      "Ce JSON décrit une commande, pas un vendeur",
    ]);
    expect(verifierEnTete({ type: "retour", version_schema: 1 }, "vendeur")).toEqual([
      "Ce JSON décrit un retour, pas un vendeur",
    ]);
    expect(verifierEnTete({ type: "facture", version_schema: 1 }, "vendeur")).toEqual([
      "Ce JSON décrit « facture », pas un vendeur",
    ]);
  });
  it("signale une version de schéma inattendue ou absente", () => {
    expect(verifierEnTete({ type: "vendeur", version_schema: 2 }, "vendeur")).toEqual([
      "Version du schéma : 1 attendu, 2 reçu",
    ]);
    expect(verifierEnTete({ type: "vendeur" }, "vendeur")).toEqual(["Version du schéma : champ manquant"]);
  });
  it("refuse ce qui n'est pas un objet", () =>
    expect(verifierEnTete([1, 2], "vendeur")).toEqual([
      "La réponse doit être un objet JSON, pas une liste.",
    ]));
});

describe("retirerExemples : texte du gabarit recopié tel quel", () => {
  const gabarit = {
    type: "vendeur",
    version_schema: 1,
    nom: "Nom commercial du vendeur",
    politique: { delai: "Nombre de jours, ou null", modes: ["un mode par élément"] },
    source: { le: "Date de ta lecture (nous sommes le {{DATE_DU_JOUR}})" },
  };
  it("remplace par null les valeurs d'exemple, garde type, version et les vraies valeurs", () =>
    expect(
      retirerExemples(
        {
          type: "vendeur",
          version_schema: 1,
          nom: "Placéo",
          politique: { delai: " Nombre de jours, ou null ", modes: ["un mode par élément"] },
          source: { le: "Date de ta lecture (nous sommes le 2026-11-30)" },
          autre: "Nom commercial du vendeur",
        },
        gabarit,
      ),
    ).toEqual({
      objet: {
        type: "vendeur",
        version_schema: 1,
        nom: "Placéo",
        politique: { delai: null, modes: null },
        source: { le: null },
        autre: "Nom commercial du vendeur",
      },
      chemins: ["politique.delai", "politique.modes", "source.le"],
    }));
  it("laisse intact ce qui n'est pas un objet", () =>
    expect(retirerExemples([1], gabarit)).toEqual({ objet: [1], chemins: [] }));
});

describe("retirerExemples : listes d'objets et de textes (lot 4)", () => {
  const gabarit = {
    type: "commande",
    articles: [{ designation: "Désignation de l'article", prix_unitaire: "Nombre : prix d'une unité" }],
    colis: [{ articles: ["Référence d'un article : un par élément"] }],
  };
  it("applique l'élément d'exemple à chaque élément de la liste ; retire les textes d'exemple d'une liste", () =>
    expect(
      retirerExemples(
        {
          type: "commande",
          articles: [
            { designation: "Veste", prix_unitaire: "Nombre : prix d'une unité" },
            { designation: "Désignation de l'article", prix_unitaire: 60 },
          ],
          colis: [{ articles: ["CLC-M", "Référence d'un article : un par élément"] }],
        },
        gabarit,
      ),
    ).toEqual({
      objet: {
        type: "commande",
        articles: [
          { designation: "Veste", prix_unitaire: null },
          { designation: null, prix_unitaire: 60 },
        ],
        colis: [{ articles: ["CLC-M"] }],
      },
      chemins: ["articles.1.prix_unitaire", "articles.2.designation", "colis.1.articles"],
    }));
});
