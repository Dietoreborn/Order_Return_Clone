/** Deux initiales sans accent : celles des deux premiers mots, ou les deux premières lettres d'un mot seul. */
export function initiales(nom: string): string {
  const mots = nom.trim().split(/\s+/).filter(Boolean);
  const lettres = mots.length >= 2 ? [mots[0]![0], mots[1]![0]] : [...(mots[0] ?? "")].slice(0, 2);
  return lettres.join("").normalize("NFD").replace(/\p{M}/gu, "").toLocaleUpperCase("fr");
}

/** data-composant « monogramme » : pastille typographique d'un vendeur ou d'un transporteur (pas d'image). */
export function Monogramme({ nom, taille = "liste" }: { nom: string; taille?: "liste" | "fiche" }) {
  const dimensions = taille === "liste" ? "w-10 h-10 text-footnote" : "w-11 h-11 text-subhead";
  return (
    <span
      aria-hidden="true"
      className={`${dimensions} rounded-full bg-muted text-foreground font-bold inline-flex items-center justify-center shrink-0`}
      data-composant="monogramme"
      data-variante="vendeur"
    >
      {initiales(nom)}
    </span>
  );
}
