import { describe, expect, it } from "vitest";
import { suivreThemeSysteme } from "./theme";

function faux(sombre: boolean) {
  const classes = new Set<string>();
  let rappel: (() => void) | null = null;
  const media = {
    matches: sombre,
    addEventListener: (_: "change", r: () => void) => (rappel = r),
    removeEventListener: () => (rappel = null),
  };
  const racine = {
    classList: { toggle: (c: string, actif: boolean) => (actif ? classes.add(c) : classes.delete(c)) },
  };
  return {
    classes,
    media,
    racine,
    changer(s: boolean) {
      media.matches = s;
      rappel?.();
    },
    abonne: () => rappel !== null,
  };
}

describe("suivreThemeSysteme (plan, 7.4)", () => {
  it("pose theme-dark au démarrage quand le système est en sombre", () => {
    const f = faux(true);
    suivreThemeSysteme(f.racine, f.media);
    expect(f.classes.has("theme-dark")).toBe(true);
  });
  it("suit chaque changement du réglage, puis se désabonne", () => {
    const f = faux(false);
    const arreter = suivreThemeSysteme(f.racine, f.media);
    expect(f.classes.has("theme-dark")).toBe(false);
    f.changer(true);
    expect(f.classes.has("theme-dark")).toBe(true);
    f.changer(false);
    expect(f.classes.has("theme-dark")).toBe(false);
    arreter();
    expect(f.abonne()).toBe(false);
  });
});
