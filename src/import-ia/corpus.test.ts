// Rejoue le corpus de réponses d'IA (src/import-ia/__corpus__, lot 4, D7) : chaque réponse collée doit donner le
// résultat attendu, avec le contexte fictif ci-dessous.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { formulaireCommandeVide } from "@/schemas/commande";
import { analyserCommande } from "./analyse-commande";
import { analyserRetour } from "./analyse-retour";

const dossier = fileURLToPath(new URL("./__corpus__/", import.meta.url));
const vendeurs = [
  { id: "v1", nom: "Altitude Running", domaine: "altitude-running.exemple", archiveLe: null },
  { id: "v2", nom: "Placéo", domaine: "placeo.exemple", archiveLe: null },
  { id: "v3", nom: "Cycles Rhône Pro", domaine: null, archiveLe: null },
];
const transporteurs = [
  { id: "t1", nom: "Colissimo", motifNumero: "^[0-9][A-Z][0-9]{11}$", archiveLe: null },
  { id: "t2", nom: "Mondial Relay", motifNumero: null, archiveLe: null },
];
const ar48213 = {
  id: "c1",
  numero: "AR-48213",
  siteId: "v1",
  vendeurId: "v1",
  archiveLe: null,
  devise: "EUR",
  articles: [
    { id: "a1", designation: "Veste coupe-vent de trail — Homme", reference: "VCV-H-M-BN" },
    { id: "a2", designation: "Collant long de course", reference: "CLC-M" },
  ],
};

function analyser(nom: string, texte: string) {
  if (nom.includes("-retour-"))
    return analyserRetour(texte, {
      actuel: null,
      commande: null,
      commandes: [ar48213],
      vendeurs,
      transporteurs,
      candidats: (c) => c.articles.map((a) => ({ id: a.id, plafond: 1 })),
    });
  return analyserCommande(texte, {
    actuel: formulaireCommandeVide("2026-12-17"),
    commandeId: null,
    vendeurs,
    transporteurs,
    commandes: [],
  });
}

const cas = readdirSync(dossier)
  .filter((f) => f.endsWith(".txt"))
  .map((f) => f.replace(/\.txt$/, ""));

describe("corpus de réponses d'IA", () => {
  it("contient au moins douze cas", () => expect(cas.length).toBeGreaterThanOrEqual(12));
  it.each(cas)("%s", (nom) => {
    const texte = readFileSync(`${dossier}${nom}.txt`, "utf-8");
    const attendu = JSON.parse(readFileSync(`${dossier}${nom}.attendu.json`, "utf-8")) as Record<
      string,
      unknown
    >;
    expect(analyser(`-${nom}`, texte)).toMatchObject(attendu);
  });
});
