import { describe, expect, it } from "vitest";
import { normaliserDomaine, normaliserNom } from "./normalisation";

describe("normaliserNom (T37)", () => {
  it.each([
    ["Placéo", "placeo"],
    ["  Altitude   Running!! ", "altitude running"],
    ["L’Atelier-Vélo", "l atelier velo"],
    ["ÉCOLE & Cie.", "ecole cie"],
  ])("« %s » → « %s »", (texte, attendu) => expect(normaliserNom(texte)).toBe(attendu));
});

describe("normaliserDomaine (T37)", () => {
  it.each([
    ["https://www.Altitude-Running.exemple/fr", "altitude-running.exemple"],
    ["http://shop.exemple:8080/chemin?x=1", "shop.exemple"],
    ["WWW.exemple.fr", "exemple.fr"],
    [" exemple.fr/ ", "exemple.fr"],
    ["exemple.fr#ancre", "exemple.fr"],
    ["", ""],
  ])("« %s » → « %s »", (texte, attendu) => expect(normaliserDomaine(texte)).toBe(attendu));
});
