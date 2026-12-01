import { describe, expect, it } from "vitest";
import { DepotMemoire } from "@/donnees/depot-memoire";
import { DepotSupabase } from "@/donnees/depot-supabase";
import { creerDepot } from "./composition";

describe("creerDepot", () => {
  it("prend l'adaptateur mémoire sans configuration Supabase", () =>
    expect(creerDepot({ mode: "memoire" })).toBeInstanceOf(DepotMemoire));

  it("prend l'adaptateur Supabase quand il est configuré", () =>
    expect(
      creerDepot({ mode: "supabase", url: "https://abc.supabase.co", clePublique: "sb_publishable_x" }),
    ).toBeInstanceOf(DepotSupabase));
});
