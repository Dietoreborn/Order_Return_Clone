import { describe, expect, it } from "vitest";
import { lireConfiguration } from "./configuration";

describe("lireConfiguration", () => {
  it("choisit Supabase quand l'adresse et la clé sont fournies", () =>
    expect(
      lireConfiguration({
        VITE_SUPABASE_URL: "https://abc.supabase.co",
        VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
      }),
    ).toEqual({ mode: "supabase", url: "https://abc.supabase.co", clePublique: "sb_publishable_x" }));

  it("choisit la mémoire sans configuration", () =>
    expect(lireConfiguration({})).toEqual({ mode: "memoire" }));

  it("refuse une configuration à moitié remplie", () =>
    expect(() => lireConfiguration({ VITE_SUPABASE_URL: "https://abc.supabase.co" })).toThrow(
      "VITE_SUPABASE_PUBLISHABLE_KEY manquante",
    ));
});
