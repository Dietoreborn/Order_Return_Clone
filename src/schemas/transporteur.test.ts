import { describe, expect, it } from "vitest";
import { formulaireTransporteurVide, schemaTransporteur, versFormulaireTransporteur } from "./transporteur";

const colissimo = {
  ...formulaireTransporteurVide(),
  nom: "Colissimo",
  modeleUrlSuivi: " https://suivi.transporteur.exemple/{numero}?cp={code_postal} ",
  motifNumero: "^[0-9][A-Z][0-9]{11}$",
};
const erreurs = (valeurs: unknown) => {
  const r = schemaTransporteur.safeParse(valeurs);
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
};

describe("schemaTransporteur", () => {
  it("lit un transporteur complet", () =>
    expect(schemaTransporteur.parse(colissimo)).toEqual({
      nom: "Colissimo",
      modeleUrlSuivi: "https://suivi.transporteur.exemple/{numero}?cp={code_postal}",
      motifNumero: "^[0-9][A-Z][0-9]{11}$",
      serviceClient: null,
      notes: null,
    }));
  it("refuse un modèle sans {numero}, avec le message du design", () =>
    expect(erreurs({ ...colissimo, modeleUrlSuivi: "https://suivi.transporteur.exemple/suivi" })).toEqual({
      modeleUrlSuivi: "Le modèle doit contenir {numero}",
    }));
  it("refuse un modèle qui n'est pas une adresse web", () =>
    expect(erreurs({ ...colissimo, modeleUrlSuivi: "suivi/{numero}" })).toEqual({
      modeleUrlSuivi: "L'adresse doit commencer par https:// ou http://",
    }));
  it("refuse un motif de numéro invalide", () =>
    expect(erreurs({ ...colissimo, motifNumero: "[0-9" })).toEqual({
      motifNumero: "Expression régulière invalide.",
    }));
  it("refuse un nom vide", () =>
    expect(erreurs({ ...colissimo, nom: "" })).toEqual({ nom: "Le nom est obligatoire." }));
  it("accepte un transporteur sans modèle ni motif", () =>
    expect(
      schemaTransporteur.parse({ ...formulaireTransporteurVide(), nom: "Remise en main propre" }),
    ).toMatchObject({
      modeleUrlSuivi: null,
      motifNumero: null,
    }));
  it("se relit à l'identique depuis le formulaire", () => {
    const saisi = schemaTransporteur.parse({ ...colissimo, notes: "Point relais près du bureau" });
    expect(schemaTransporteur.parse(versFormulaireTransporteur(saisi))).toEqual(saisi);
    expect(
      versFormulaireTransporteur(schemaTransporteur.parse({ ...formulaireTransporteurVide(), nom: "X" })),
    ).toEqual({
      ...formulaireTransporteurVide(),
      nom: "X",
    });
  });
});
