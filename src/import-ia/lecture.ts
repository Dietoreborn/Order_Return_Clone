// Lecture tolérante d'une réponse d'IA (plan, section 6.5) : on retrouve l'objet JSON au milieu du texte, on le lit,
// puis on contrôle son en-tête. Les champs eux-mêmes sont contrôlés par le schéma d'import de chaque type.
import type { TypeImport } from "./prompts";

export type ResultatExtraction = { ok: true; objet: unknown } | { ok: false; erreur: string };

/** Nom de chaque type avec son déterminant (« un vendeur », « une commande »). */
const libellesTypes: Record<string, string> = {
  vendeur: "un vendeur",
  transporteur: "un transporteur",
  commande: "une commande",
  retour: "un retour",
};

function nettoyer(texte: string): string {
  return texte
    .replace(/\uFEFF/g, "")
    .replace(/[\u200B-\u200D\u2060]/g, "")
    .replace(/[\u00A0\u202F]/g, " ")
    .replace(/```[a-zA-Z]*/g, "");
}

/** Position de l'accolade qui ferme celle de `debut`, chaînes et échappements compris ; -1 si elle manque. */
function fermeture(texte: string, debut: number): number {
  let profondeur = 0;
  let dansChaine = false;
  for (let i = debut; i < texte.length; i++) {
    const c = texte[i];
    if (dansChaine) {
      if (c === "\\") i++;
      else if (c === '"') dansChaine = false;
    } else if (c === '"') dansChaine = true;
    else if (c === "{") profondeur++;
    else if (c === "}" && --profondeur === 0) return i;
  }
  return -1;
}

/**
 * Message d'erreur de syntaxe situé par ligne et colonne. Chrome donne une position (« at position 42 »), Firefox une
 * ligne et une colonne ; Safari ne donne rien : le message invite alors à relire la ponctuation.
 */
export function localiserErreurJson(source: string, message: string): string {
  let index: number | null = null;
  const position = /position (\d+)/.exec(message);
  const ligneColonne = /line (\d+) column (\d+)/.exec(message);
  if (position) index = Number(position[1]);
  else if (ligneColonne) {
    const lignes = source.split("\n").slice(0, Number(ligneColonne[1]) - 1);
    index = lignes.reduce((n, l) => n + l.length + 1, 0) + Number(ligneColonne[2]) - 1;
  }
  if (index === null) {
    return "JSON illisible : vérifiez les virgules, les guillemets et les accolades, ou redemandez la réponse à l'IA.";
  }
  const avant = source.slice(0, index).split("\n");
  const extrait = source
    .slice(index, index + 40)
    .replace(/\s+/g, " ")
    .trim();
  return `JSON illisible, ligne ${avant.length}, colonne ${(avant.at(-1) ?? "").length + 1} : « ${extrait} »`;
}

export function extraireObjetJson(texte: string): ResultatExtraction {
  const propre = nettoyer(texte);
  const debut = propre.indexOf("{");
  if (debut < 0) {
    return {
      ok: false,
      erreur: "Aucun objet JSON trouvé dans la réponse. Recopiez toute la réponse de l'IA.",
    };
  }
  const fin = fermeture(propre, debut);
  if (fin < 0) {
    return {
      ok: false,
      erreur:
        "JSON incomplet : l'accolade ouvrante n'est jamais refermée. Recopiez toute la réponse de l'IA.",
    };
  }
  if (propre.indexOf("{", fin + 1) >= 0) {
    return { ok: false, erreur: "La réponse contient plusieurs objets JSON : n'en gardez qu'un." };
  }
  const source = propre.slice(debut, fin + 1);
  try {
    return { ok: true, objet: JSON.parse(source) as unknown };
  } catch (e) {
    return { ok: false, erreur: localiserErreurJson(source, e instanceof Error ? e.message : String(e)) };
  }
}

/** Contrôle de "type" et de "version_schema" ; liste vide si l'en-tête convient. */
export function verifierEnTete(objet: unknown, typeAttendu: TypeImport): string[] {
  if (Array.isArray(objet)) return ["La réponse doit être un objet JSON, pas une liste."];
  if (typeof objet !== "object" || objet === null) return ["La réponse doit être un objet JSON."];
  const { type, version_schema: version } = objet as Record<string, unknown>;
  const erreurs: string[] = [];
  if (type === undefined || type === null || type === "") erreurs.push("Type : champ manquant");
  else if (type !== typeAttendu) {
    const recu = (typeof type === "string" && libellesTypes[type]) || `« ${String(type)} »`;
    erreurs.push(`Ce JSON décrit ${recu}, pas ${libellesTypes[typeAttendu] ?? typeAttendu}`);
  }
  if (version === undefined || version === null) erreurs.push("Version du schéma : champ manquant");
  else if (version !== 1) erreurs.push(`Version du schéma : 1 attendu, ${String(version)} reçu`);
  return erreurs;
}

const estObjet = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Le texte d'exemple, où {{DATE_DU_JOUR}} vaut n'importe quelle date. */
function correspond(valeur: unknown, exemple: unknown): boolean {
  if (Array.isArray(exemple)) {
    return (
      Array.isArray(valeur) &&
      valeur.length === exemple.length &&
      valeur.every((v, i) => correspond(v, exemple[i]))
    );
  }
  if (typeof exemple !== "string" || typeof valeur !== "string") return false;
  const motif = exemple
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace("\\{\\{DATE_DU_JOUR\\}\\}", "\\d{4}-\\d{2}-\\d{2}");
  return new RegExp(`^${motif}$`).test(valeur.trim());
}

/**
 * Valeurs d'exemple du gabarit recopiées telles quelles par l'IA → null, avec leurs chemins (« politique.delai »,
 * « articles.2.prix_unitaire »).
 * "type" et "version_schema" ne sont pas des exemples : ils restent.
 */
export function retirerExemples(objet: unknown, gabarit: object): { objet: unknown; chemins: string[] } {
  const chemins: string[] = [];
  function parcourir(
    o: Record<string, unknown>,
    g: Record<string, unknown>,
    prefixe: string,
  ): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(o).map(([cle, valeur]) => {
        const exemple = g[cle];
        const chemin = prefixe + cle;
        if (estObjet(valeur) && estObjet(exemple)) return [cle, parcourir(valeur, exemple, `${chemin}.`)];
        // Liste à un élément d'exemple (lot 4) : objet appliqué à chaque élément (chemins numérotés à partir de 1),
        // texte retiré de la liste ; une liste qui ne contenait que l'exemple vaut null.
        if (Array.isArray(valeur) && Array.isArray(exemple) && exemple.length === 1) {
          const modele = exemple[0];
          if (estObjet(modele))
            return [
              cle,
              valeur.map((v, i) => (estObjet(v) ? parcourir(v, modele, `${chemin}.${i + 1}.`) : v)),
            ];
          if (typeof modele === "string") {
            const gardes = valeur.filter((v) => !correspond(v, modele));
            if (gardes.length === valeur.length) return [cle, valeur];
            chemins.push(chemin);
            return [cle, gardes.length ? gardes : null];
          }
        }
        if (chemin !== "type" && chemin !== "version_schema" && correspond(valeur, exemple)) {
          chemins.push(chemin);
          return [cle, null];
        }
        return [cle, valeur];
      }),
    );
  }
  if (!estObjet(objet)) return { objet, chemins };
  return { objet: parcourir(objet, gabarit as Record<string, unknown>, ""), chemins };
}
