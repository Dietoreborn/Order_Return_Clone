import { describe, expect, it } from "vitest";
import {
  avertissementsEtapes,
  formulaireRetourVide,
  schemaRetour,
  versFormulaireRetour,
  type FormulaireRetour,
} from "./retour";

/** Veste (1 exemplaire encore concerné) et chaussettes (3). */
const plafonds = { veste: 1, chaussettes: 3 };
const base: FormulaireRetour = {
  ...formulaireRetourVide("c1", [
    { articleId: "veste", selectionne: true, quantite: "1" },
    { articleId: "chaussettes", selectionne: false, quantite: "3" },
  ]),
  motif: " Taille trop grande ",
  modeRetour: "point_relais",
};
const erreurs = (valeurs: unknown) => {
  const r = schemaRetour(plafonds).safeParse(valeurs);
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
};

describe("schemaRetour (plan, 3.2 et 6.3)", () => {
  it("garde les articles cochés avec leur quantité ; montants en centimes ; vides à null", () =>
    expect(
      schemaRetour(plafonds).parse({
        ...base,
        declareLe: "2026-12-18",
        transporteurId: "t-mr",
        numeroSuivi: "48291077",
        urlEtiquette: "https://suivi.transporteur.exemple/etiquette/48291077",
        montantAnnonce: "129,90",
      }),
    ).toEqual({
      commandeId: "c1",
      articles: [{ articleId: "veste", quantite: 1 }],
      numeroRetour: null,
      motif: "Taille trop grande",
      modeRetour: "point_relais",
      declareLe: "2026-12-18",
      envoyeLe: null,
      emailRemboursementLe: null,
      remboursementVerifieLe: null,
      transporteurId: "t-mr",
      numeroSuivi: "48291077",
      urlEtiquette: "https://suivi.transporteur.exemple/etiquette/48291077",
      dateLimiteEnvoi: null,
      montantAttenduSaisiCentimes: null,
      montantAnnonceCentimes: 12990,
      montantConstateCentimes: null,
      notes: null,
    }));

  it("au moins un article ; quantité entière, entre 1 et la quantité encore concernée", () => {
    expect(erreurs({ ...base, articles: base.articles.map((a) => ({ ...a, selectionne: false })) })).toEqual({
      articles: "Choisissez au moins un article à retourner.",
    });
    expect(
      erreurs({
        ...base,
        articles: [
          { articleId: "veste", selectionne: true, quantite: "2" },
          { articleId: "chaussettes", selectionne: true, quantite: "0" },
        ],
      }),
    ).toEqual({
      "articles.0.quantite": "1 au plus (quantité encore concernée).",
      "articles.1.quantite": "Entre 1 et 3.",
    });
  });

  it("messages des autres champs", () =>
    expect(
      erreurs({ ...base, urlEtiquette: "etiquette.pdf", montantConstate: "dix", declareLe: "18/12/2026" }),
    ).toEqual({
      urlEtiquette: "L'adresse doit commencer par https:// ou http://",
      montantConstate: "Montant invalide (exemple : 4,90).",
      declareLe: "Date invalide (format AAAA-MM-JJ).",
    }));

  it("D2 : « envoyé » sans « déclaré » coche « déclaré » à la même date", () => {
    const r = schemaRetour(plafonds).parse({ ...base, envoyeLe: "2026-12-19" });
    expect([r.declareLe, r.envoyeLe]).toEqual(["2026-12-19", "2026-12-19"]);
  });

  it("avertissements d'ordre, jamais bloquants", () => {
    expect(avertissementsEtapes({ ...base, envoyeLe: "2026-12-19" })).toEqual([
      "« Déclaré au vendeur » sera coché à la même date que l'envoi.",
    ]);
    expect(
      avertissementsEtapes({
        ...base,
        declareLe: "2026-12-18",
        envoyeLe: "2026-12-17",
        remboursementVerifieLe: "2026-12-20",
      }),
    ).toEqual([
      "L'envoi est daté avant la déclaration.",
      "Le remboursement est vérifié sans e-mail de remboursement noté.",
    ]);
    expect(avertissementsEtapes(base)).toEqual([]);
  });

  it("versFormulaireRetour : aller-retour avec un retour enregistré, articles non retournés proposés décochés", () => {
    const saisie = schemaRetour(plafonds).parse({ ...base, montantAttenduSaisi: "100" });
    const formulaire = versFormulaireRetour(saisie, ["veste", "chaussettes"], plafonds);
    expect(formulaire.articles).toEqual([
      { articleId: "veste", selectionne: true, quantite: "1" },
      { articleId: "chaussettes", selectionne: false, quantite: "3" },
    ]);
    expect(formulaire.montantAttenduSaisi).toBe("100,00");
    expect(schemaRetour(plafonds).parse(formulaire)).toEqual(saisie);
  });
});
