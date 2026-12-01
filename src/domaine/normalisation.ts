// Formes normalisées pour rapprocher des noms et des domaines (plan, 4.2 ; import IA au lot 4).

/** Minuscules, sans accents, ponctuation remplacée par des espaces, espaces compactés. */
export function normaliserNom(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Minuscules, sans protocole, sans « www. », sans chemin, requête, ancre ni port. */
export function normaliserDomaine(texte: string): string {
  return texte
    .trim()
    .toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
    .replace(/[/?#].*$/, "")
    .replace(/:\d+$/, "")
    .replace(/^www\./, "");
}
