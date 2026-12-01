import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { DepotSupabase } from "./depot-supabase";
import { executerContratDepot } from "./contrat-depot";

// Supabase local (`supabase start`) : adresse et clés lues dans `supabase status`.
// La clé secrète locale sert seulement à créer un compte neuf par test (inscriptions fermées).
const statut = JSON.parse(
  execFileSync("npx", ["supabase", "status", "-o", "json"], { encoding: "utf8" }),
) as Record<string, string>;
const url = statut.API_URL ?? "";
const clePublique = statut.PUBLISHABLE_KEY ?? "";
const admin = createClient(url, statut.SECRET_KEY ?? "", { auth: { persistSession: false } });

async function creerCompte() {
  const email = `essai-${randomUUID()}@exemple.fr`;
  const motDePasse = `mdp-${randomUUID()}`;
  const { error } = await admin.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
  if (error) throw error;
  return { email, motDePasse };
}

executerContratDepot("Supabase local", async () => ({
  depot: new DepotSupabase({ url, clePublique, persisterSession: false }),
  ...(await creerCompte()),
  autre: await creerCompte(),
}));
