import { describe, expect, it } from "vitest";
import { auditer, auditerDossier } from "./audit-jetons.mjs";

describe("audit des jetons (plan, 7.4)", () => {
  it("signale une couleur hexadécimale et une taille en pixels, avec la ligne", () =>
    expect(
      auditer([
        {
          chemin: "src/interface/composants/A.tsx",
          contenu: 'const a = 1;\n<div style={{ color: "#FF0000" }} />',
        },
        { chemin: "src/interface/composants/B.css", contenu: ".b {\n  margin: 12px;\n  width: 1.5px;\n}" },
      ]),
    ).toEqual([
      { chemin: "src/interface/composants/A.tsx", ligne: 2, valeur: "#FF0000" },
      { chemin: "src/interface/composants/B.css", ligne: 2, valeur: "12px" },
      { chemin: "src/interface/composants/B.css", ligne: 3, valeur: "1.5px" },
    ]));
  it("ignore les deux fichiers de thème et les classes Tailwind sans valeur en dur", () =>
    expect(
      auditer([
        { chemin: "src/interface/theme/tokens.css", contenu: "--background: #FFFFFF; --space-unit: 4px;" },
        { chemin: "src/interface/theme/theme.css", contenu: "--x: #000;" },
        {
          chemin: "src/interface/composants/C.tsx",
          contenu: '<a className="min-h-11 px-4 text-body" href="#ancre" />',
        },
      ]),
    ).toEqual([]));
  it("passe sur le dépôt", async () => expect(await auditerDossier("src/interface")).toEqual([]));
});
