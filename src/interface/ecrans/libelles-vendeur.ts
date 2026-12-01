// Libellés de présentation d'un vendeur (listes et fiche), d'après vendeurs.html et vendeur-detail.html.
import { formaterDate, lireDate } from "@/domaine/dates";
import { formaterMontant } from "@/domaine/montants";
import type { Nature, VendeurSaisi } from "@/schemas/vendeur";

const natures: Record<Nature, string> = {
  boutique: "Boutique",
  place_de_marche: "Place de marché",
  vendeur_tiers: "Vendeur professionnel tiers",
  particulier: "Particulier",
};

export const libellesDepart: Record<NonNullable<VendeurSaisi["departDelai"]>, string> = {
  commande: "la commande",
  expedition: "l'expédition",
  reception_article: "réception de chaque article",
  reception_complete: "réception complète",
};

export const libellesModes: Record<VendeurSaisi["modesRetour"][number], string> = {
  point_relais: "point relais",
  bureau_de_poste: "bureau de poste",
  magasin: "en magasin",
  enlevement: "enlèvement",
};

export function libelleNature(nature: Nature): string {
  return natures[nature];
}

export function libelleDelai(v: VendeurSaisi): string {
  if (v.delaiRetourJours !== null && v.departDelai !== null) {
    const jours = `${v.delaiRetourJours} ${v.delaiRetourJours > 1 ? "jours" : "jour"}`;
    return `${jours} après ${libellesDepart[v.departDelai]}`;
  }
  return v.droitRetractationLegal
    ? "Délai légal seulement (14 jours)"
    : "Pas de droit de rétractation, pas de retour";
}

function enumerer(elements: string[]): string {
  return elements.length <= 1
    ? (elements[0] ?? "")
    : `${elements.slice(0, -1).join(", ")} ou ${elements.at(-1)}`;
}

function frais(v: VendeurSaisi): string | null {
  if (v.retourGratuit === true) return "Retour gratuit";
  if (v.retourGratuit === false) {
    return v.coutRetourCentimes === null
      ? "Retour payant"
      : `Retour payant ${formaterMontant(v.coutRetourCentimes, "EUR")}`;
  }
  return null;
}

/** « Retour gratuit (point relais ou bureau de poste) », « Retour payant (6,90 €) »… */
export function libelleFrais(v: VendeurSaisi): string {
  const ordre = Object.keys(libellesModes) as VendeurSaisi["modesRetour"];
  const modes = enumerer(ordre.filter((m) => v.modesRetour.includes(m)).map((m) => libellesModes[m]));
  const base =
    v.retourGratuit === false && v.coutRetourCentimes !== null
      ? `Retour payant (${formaterMontant(v.coutRetourCentimes, "EUR")})`
      : (frais(v) ?? "Frais non renseignés");
  return modes ? `${base} (${modes})`.replace(") (", ", ") : base;
}

/** Résumé d'une ligne de la liste : délai · frais. */
export function resumeVendeur(v: VendeurSaisi): string {
  const f = frais(v);
  if (v.droitRetractationLegal && v.delaiRetourJours === null && f === null && v.modesRetour.length === 0) {
    return "Politique non renseignée";
  }
  return f ? `${libelleDelai(v)} · ${f.charAt(0).toLowerCase()}${f.slice(1)}` : libelleDelai(v);
}

const departsFormulaire: Record<string, string> = {
  commande: "Commande",
  expedition: "Expédition",
  reception_article: "Réception de l'article",
  reception_complete: "Réception complète",
};
const modesFormulaire: Record<string, string> = {
  point_relais: "Point relais",
  bureau_de_poste: "Bureau de poste",
  magasin: "En magasin",
  enlevement: "Enlèvement",
};
const enJours = new Set([
  "delaiRetourJours",
  "delaiEnvoiJours",
  "delaiRemboursementJours",
  "seuilBientot",
  "seuilUrgent",
]);

/** Valeur d'un champ du formulaire telle qu'on la lit (aperçu des changements de l'import par IA). */
export function valeurLisible(
  champ: string,
  valeur: unknown,
  transporteurs: { id: string; nom: string }[],
): string {
  if (valeur === "" || valeur === null || valeur === undefined) return "";
  if (typeof valeur === "boolean") return valeur ? "Oui" : "Non";
  if (Array.isArray(valeur)) return valeur.map((m) => modesFormulaire[String(m)] ?? String(m)).join(", ");
  const texte = String(valeur);
  if (champ === "nature") return natures[texte as Nature] ?? texte;
  if (champ === "departDelai") return departsFormulaire[texte] ?? texte;
  if (champ === "retourGratuit") return texte === "oui" ? "Oui" : "Non";
  if (champ === "transporteurHabituelId") return transporteurs.find((t) => t.id === texte)?.nom ?? texte;
  if (champ === "coutRetour") return `${texte}\u00A0€`;
  if (champ === "politiqueVerifieeLe") return formaterDate(lireDate(texte), "court");
  if (enJours.has(champ)) return `${texte} ${texte === "1" || texte === "0" ? "jour" : "jours"}`;
  return texte;
}
