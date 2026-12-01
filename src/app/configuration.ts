export type Configuration = { mode: "supabase"; url: string; clePublique: string } | { mode: "memoire" };

/** Choisit l'adaptateur de données d'après les variables d'environnement de Vite. */
export function lireConfiguration(env: Record<string, string | undefined>): Configuration {
  const url = env.VITE_SUPABASE_URL?.trim() || undefined;
  const clePublique = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || undefined;
  if (!url && !clePublique) return { mode: "memoire" };
  if (!url) throw new Error("Configuration incomplète : VITE_SUPABASE_URL manquante");
  if (!clePublique) throw new Error("Configuration incomplète : VITE_SUPABASE_PUBLISHABLE_KEY manquante");
  return { mode: "supabase", url, clePublique };
}
