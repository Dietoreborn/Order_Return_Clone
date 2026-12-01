import { describe, expect, it } from "vitest";
import { formulaireVendeurVide, schemaVendeur, type FormulaireVendeur } from "@/schemas/vendeur";
import { libelleDelai, libelleFrais, libelleNature, resumeVendeur, valeurLisible } from "./libelles-vendeur";

const v = (valeurs: Partial<FormulaireVendeur>) =>
  schemaVendeur.parse({ ...formulaireVendeurVide(), nom: "X", ...valeurs });

describe("libellés d'un vendeur (vendeurs.html, vendeur-detail.html)", () => {
  it("nomme la nature", () => {
    expect(libelleNature("boutique")).toBe("Boutique");
    expect(libelleNature("place_de_marche")).toBe("Place de marché");
    expect(libelleNature("vendeur_tiers")).toBe("Vendeur professionnel tiers");
    expect(libelleNature("particulier")).toBe("Particulier");
  });
  it("décrit le délai commercial, sinon le délai légal, sinon l'absence d'échéance", () => {
    expect(libelleDelai(v({ delaiRetourJours: "14", departDelai: "reception_complete" }))).toBe(
      "14 jours après réception complète",
    );
    expect(libelleDelai(v({ delaiRetourJours: "30", departDelai: "reception_article" }))).toBe(
      "30 jours après réception de chaque article",
    );
    expect(libelleDelai(v({ delaiRetourJours: "30", departDelai: "commande" }))).toBe(
      "30 jours après la commande",
    );
    expect(libelleDelai(v({ delaiRetourJours: "1", departDelai: "expedition" }))).toBe(
      "1 jour après l'expédition",
    );
    expect(libelleDelai(v({}))).toBe("Délai légal seulement (14 jours)");
    expect(libelleDelai(v({ nature: "particulier", droitRetractationLegal: false }))).toBe(
      "Pas de droit de rétractation, pas de retour",
    );
  });
  it("décrit les frais et les modes de retour", () => {
    expect(libelleFrais(v({ retourGratuit: "oui", modesRetour: ["point_relais", "bureau_de_poste"] }))).toBe(
      "Retour gratuit (point relais ou bureau de poste)",
    );
    expect(libelleFrais(v({ retourGratuit: "non", coutRetour: "6,90" }))).toBe("Retour payant (6,90 €)");
    expect(libelleFrais(v({ retourGratuit: "non" }))).toBe("Retour payant");
    expect(libelleFrais(v({ modesRetour: ["magasin", "enlevement", "point_relais"] }))).toBe(
      "Frais non renseignés (point relais, en magasin ou enlèvement)",
    );
  });
  it("résume une ligne de la liste", () => {
    expect(
      resumeVendeur(v({ delaiRetourJours: "14", departDelai: "reception_complete", retourGratuit: "oui" })),
    ).toBe("14 jours après réception complète · retour gratuit");
    expect(
      resumeVendeur(
        v({
          delaiRetourJours: "30",
          departDelai: "reception_article",
          retourGratuit: "non",
          coutRetour: "6,90",
        }),
      ),
    ).toBe("30 jours après réception de chaque article · retour payant 6,90 €");
    expect(resumeVendeur(v({ retourGratuit: "oui" }))).toBe(
      "Délai légal seulement (14 jours) · retour gratuit",
    );
    // vendeurs.html : Occaz'Market et Julien R.
    expect(resumeVendeur(v({}))).toBe("Politique non renseignée");
    expect(resumeVendeur(v({ nature: "particulier", droitRetractationLegal: false }))).toBe(
      "Pas de droit de rétractation, pas de retour",
    );
  });
});

describe("valeurLisible (aperçu des changements de l'import par IA)", () => {
  const transporteurs = [{ id: "t1", nom: "Colissimo" }];
  it.each([
    ["delaiRetourJours", "14", "14 jours"],
    ["delaiRetourJours", "1", "1 jour"],
    ["departDelai", "reception_complete", "Réception complète"],
    ["nature", "place_de_marche", "Place de marché"],
    ["retourGratuit", "non", "Non"],
    ["droitRetractationLegal", false, "Non"],
    ["modesRetour", ["point_relais", "magasin"], "Point relais, En magasin"],
    ["coutRetour", "4,90", "4,90\u00A0€"],
    ["transporteurHabituelId", "t1", "Colissimo"],
    ["politiqueVerifieeLe", "2026-11-28", "28/11/2026"],
    ["nom", "Placéo", "Placéo"],
    ["notes", "", ""],
  ])("%s = %j → %j", (champ, valeur, attendu) =>
    expect(valeurLisible(champ, valeur, transporteurs)).toBe(attendu),
  );
});
