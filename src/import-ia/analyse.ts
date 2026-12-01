// Analyse d'une réponse d'IA collée dans l'onglet « JSON IA » (plan, 6.5, étapes 4 à 7) : rien n'est enregistré ici,
// le résultat pré-remplit le formulaire, que l'utilisateur relit avant « Enregistrer ».
import { cheminsJsonVendeur, libellesChampsVendeur, lireVendeurImporte } from "@/schemas/import-vendeur";
import { droitLegalParDefaut, schemaVendeur, type FormulaireVendeur } from "@/schemas/vendeur";
import { extraireObjetJson, retirerExemples, verifierEnTete } from "./lecture";
import { gabaritVendeur, type TypeImport } from "./prompts";
import {
  apercuDesChangements,
  rapprocherTransporteur,
  rapprocherVendeur,
  type RapprochementTransporteur,
} from "./rapprochement";

interface VendeurConnu {
  id: string;
  nom: string;
  domaine: string | null;
  archiveLe: string | null;
}
interface TransporteurConnu {
  id: string;
  nom: string;
  motifNumero: string | null;
  archiveLe: string | null;
}

export interface ContexteImportVendeur<
  V extends VendeurConnu = VendeurConnu,
  T extends TransporteurConnu = TransporteurConnu,
> {
  /** Valeurs actuelles du formulaire : vides en création, celles de la fiche en modification. */
  actuel: FormulaireVendeur;
  /** Fiche en cours de modification, null en création. */
  vendeurId: string | null;
  vendeurs: readonly V[];
  transporteurs: readonly T[];
}

export interface Changement {
  champ: keyof FormulaireVendeur;
  libelle: string;
  avant: unknown;
  apres: unknown;
}

export type AnalyseVendeur<V, T> =
  | {
      ok: true;
      valeurs: FormulaireVendeur;
      champsPreRemplis: (keyof FormulaireVendeur)[];
      changements: Changement[];
      transporteur: RapprochementTransporteur<T>;
      doublon: V | null;
      avertissements: string[];
      remarques: string | null;
    }
  | { ok: false; erreurs: string[] };

const minuscule = (m: string) => (m.charAt(0).toLowerCase() + m.slice(1)).replace(/\.$/, "");

/** Contrôles du formulaire sur les valeurs fusionnées : la même validation que la saisie à la main. */
function controlerFormulaire(v: FormulaireVendeur): string[] {
  const erreurs: string[] = [];
  if (v.delaiRetourJours.trim() && !v.departDelai) {
    erreurs.push(`${libellesChampsVendeur.departDelai} : obligatoire quand le délai de retour est indiqué`);
  }
  const r = schemaVendeur.safeParse(v);
  if (!r.success) {
    for (const i of r.error.issues) {
      const champ = i.path[0] as keyof FormulaireVendeur;
      if (champ === "departDelai") continue;
      erreurs.push(`${libellesChampsVendeur[champ]} : ${minuscule(i.message)}`);
    }
  }
  return erreurs;
}

export function analyserReponse<V extends VendeurConnu, T extends TransporteurConnu>(
  texte: string,
  typeAttendu: Extract<TypeImport, "vendeur">,
  contexte: ContexteImportVendeur<V, T>,
): AnalyseVendeur<V, T> {
  const extrait = extraireObjetJson(texte);
  if (!extrait.ok) return { ok: false, erreurs: [extrait.erreur] };
  const enTete = verifierEnTete(extrait.objet, typeAttendu);
  if (enTete.length) return { ok: false, erreurs: enTete };
  const nettoye = retirerExemples(extrait.objet, gabaritVendeur);
  const lu = lireVendeurImporte(nettoye.objet);
  if (!lu.ok) return { ok: false, erreurs: lu.erreurs };

  const importe: Partial<FormulaireVendeur> = { ...lu.valeurs };
  if (
    importe.nature &&
    importe.droitRetractationLegal === undefined &&
    importe.nature !== contexte.actuel.nature
  ) {
    importe.droitRetractationLegal = droitLegalParDefaut(importe.nature);
  }
  const actifs = contexte.transporteurs.filter((t) => !t.archiveLe);
  const transporteur = rapprocherTransporteur(lu.transporteurHabituel, null, actifs);
  if ("trouve" in transporteur) importe.transporteurHabituelId = transporteur.trouve.id;

  const valeurs: FormulaireVendeur = { ...contexte.actuel, ...importe };
  const erreurs = controlerFormulaire(valeurs);
  if (erreurs.length) return { ok: false, erreurs };

  const avertissements: string[] = [];
  const laisses = nettoye.chemins.flatMap((c) => {
    const champ = cheminsJsonVendeur[c];
    return champ ? [libellesChampsVendeur[champ]] : [];
  });
  if (laisses.length) {
    avertissements.push(
      `L'IA a laissé le texte d'exemple du gabarit pour : ${laisses.join(", ")}. Ces champs restent à remplir.`,
    );
  }
  const autres = contexte.vendeurs.filter((v) => v.id !== contexte.vendeurId);
  const rapproche = rapprocherVendeur(valeurs.nom, valeurs.domaine || valeurs.siteWeb || null, autres);
  const doublon = "trouve" in rapproche ? rapproche.trouve : null;
  if ("trouve" in rapproche) {
    avertissements.push(
      `« ${rapproche.trouve.nom} » est déjà enregistré (reconnu par son ${rapproche.par}) : pour mettre sa fiche à jour, ouvrez-la puis « Modifier ».`,
    );
  }
  const champsDePolitique: (keyof FormulaireVendeur)[] = [
    "delaiRetourJours",
    "departDelai",
    "droitRetractationLegal",
    "retourGratuit",
    "coutRetour",
    "modesRetour",
    "delaiEnvoiJours",
    "delaiRemboursementJours",
    "lienPortailRetour",
  ];
  if (!champsDePolitique.some((c) => c in lu.valeurs)) {
    avertissements.push(
      "La réponse ne contient aucune information sur la politique de retour : l'IA n'a sans doute pas pu lire la page. Donnez-lui le texte des conditions de retour ou une capture d'écran, puis recommencez.",
    );
  }
  if (!importe.politiqueSourceUrl) {
    avertissements.push(
      "L'IA n'indique pas la page de politique consultée : vérifiez la politique sur le site du vendeur.",
    );
  }

  return {
    ok: true,
    valeurs,
    champsPreRemplis: Object.keys(importe) as (keyof FormulaireVendeur)[],
    changements: apercuDesChangements(contexte.actuel, importe).map((c) => ({
      ...c,
      libelle: libellesChampsVendeur[c.champ],
    })),
    transporteur,
    doublon,
    avertissements,
    remarques: lu.remarques,
  };
}
