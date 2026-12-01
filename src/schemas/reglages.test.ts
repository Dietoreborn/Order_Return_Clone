import { describe, expect, it } from "vitest";
import { reglagesParDefaut } from "@/donnees/depot";
import { schemaReglages, versFormulaireReglages } from "./reglages";

const formulaire = versFormulaireReglages({ ...reglagesParDefaut, codePostal: "69003" });
const erreurs = (valeurs: unknown) => {
  const r = schemaReglages.safeParse(valeurs);
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
};

describe("schemaReglages", () => {
  it("relit les réglages enregistrés", () => {
    expect(formulaire).toEqual({
      seuilBientot: "7",
      seuilUrgent: "2",
      codePostal: "69003",
      margeRemboursementJours: "3",
      delaiVerificationJours: "5",
    });
    expect(schemaReglages.parse(formulaire)).toEqual({
      delaisRappelJours: [7, 2],
      codePostal: "69003",
      margeRemboursementJours: 3,
      delaiVerificationJours: 5,
    });
  });

  it("code postal facultatif ; marges à zéro admises", () =>
    expect(
      schemaReglages.parse({
        ...formulaire,
        codePostal: " ",
        margeRemboursementJours: "0",
        delaiVerificationJours: "0",
      }),
    ).toMatchObject({ codePostal: null, margeRemboursementJours: 0, delaiVerificationJours: 0 }));

  it("refuse des seuils absents, nuls ou dans le mauvais ordre, et un code postal invalide", () => {
    expect(erreurs({ ...formulaire, seuilBientot: "", seuilUrgent: "0" })).toEqual({
      seuilBientot: "Nombre de jours supérieur à 0.",
      seuilUrgent: "Nombre de jours supérieur à 0.",
    });
    expect(erreurs({ ...formulaire, seuilBientot: "2", seuilUrgent: "2" })).toEqual({
      seuilBientot: "Le seuil « Bientôt » doit dépasser le seuil « Urgent ».",
    });
    expect(erreurs({ ...formulaire, codePostal: "750", margeRemboursementJours: "" })).toEqual({
      codePostal: "Cinq chiffres, par exemple 69003.",
      margeRemboursementJours: "Nombre de jours entier, positif ou nul.",
    });
  });
});
