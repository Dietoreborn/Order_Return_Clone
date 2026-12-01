// Audit des jetons (plan, 7.4) : aucune couleur hexadécimale ni taille en pixels écrite dans src/interface, hors des
// deux fichiers de thème. Usage : npm run audit:jetons (code de sortie 1 en cas de violation).
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const fichiersDeTheme = new Set(["src/interface/theme/tokens.css", "src/interface/theme/theme.css"]);
const extensions = /\.(ts|tsx|css|html)$/;
const tests = /\.test\.(ts|tsx)$/;
const motifs = [
  /(?<![\w&])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g, // couleur hexadécimale
  /(?<![\w-])\d+(?:\.\d+)?px\b/g, // taille en pixels
];

/** @param {{ chemin: string, contenu: string }[]} fichiers */
export function auditer(fichiers) {
  const violations = [];
  for (const { chemin, contenu } of fichiers) {
    if (fichiersDeTheme.has(chemin)) continue;
    contenu.split("\n").forEach((texte, i) => {
      const trouvees = motifs
        .flatMap((motif) => [...texte.matchAll(motif)])
        .sort((a, b) => a.index - b.index);
      for (const m of trouvees) violations.push({ chemin, ligne: i + 1, valeur: m[0] });
    });
  }
  return violations;
}

async function lister(dossier) {
  const entrees = await readdir(dossier, { withFileTypes: true });
  const chemins = await Promise.all(
    entrees.map((e) => (e.isDirectory() ? lister(join(dossier, e.name)) : [join(dossier, e.name)])),
  );
  return chemins.flat();
}

export async function auditerDossier(dossier) {
  const chemins = (await lister(dossier)).filter((c) => extensions.test(c) && !tests.test(c));
  const fichiers = await Promise.all(
    chemins.map(async (c) => ({
      chemin: relative(process.cwd(), c).split("\\").join("/"),
      contenu: await readFile(c, "utf8"),
    })),
  );
  return auditer(fichiers);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const violations = await auditerDossier("src/interface");
  for (const v of violations) console.error(`${v.chemin}:${v.ligne} : valeur en dur « ${v.valeur} »`);
  console.log(`Audit des jetons : ${violations.length} violation(s).`);
  process.exit(violations.length ? 1 : 0);
}
