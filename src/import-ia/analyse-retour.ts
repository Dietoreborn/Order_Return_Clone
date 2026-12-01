// Analyse d'une réponse « retour » collée dans l'onglet « JSON IA » (plan, 6.5 et 6.6 ; lot 4, D6). Rien n'est
// enregistré : le résultat pré-remplit le formulaire, que l'utilisateur relit avant « Enregistrer ».
import { normaliserNom } from "@/domaine/normalisation";
import { lireRetourImporte } from "@/schemas/import-retour";
import { formulaireRetourVide, libellesChampsRetour, type FormulaireRetour } from "@/schemas/retour";
import { extraireObjetJson, retirerExemples, verifierEnTete } from "./lecture";
import { gabaritRetour } from "./prompts";
import {
  apercuDesChangements,
  champsModifies,
  rapprocherArticles,
  rapprocherCommande,
  rapprocherTransporteur,
  type ChangementCommande,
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
export interface CommandeDuRetour {
  id: string;
  numero: string | null;
  siteId: string;
  vendeurId: string;
  archiveLe: string | null;
  devise: string;
  articles: readonly { id: string; designation: string; reference: string | null }[];
}

export interface ContexteImportRetour<
  C extends CommandeDuRetour = CommandeDuRetour,
  V extends VendeurConnu = VendeurConnu,
  T extends TransporteurConnu = TransporteurConnu,
> {
  /** Valeurs actuelles du formulaire en modification ; null en création. */
  actuel: FormulaireRetour | null;
  /** Commande du retour (créé depuis la commande, ou en modification) ; null depuis « Ajouter ». */
  commande: C | null;
  /** Commandes enregistrées, pour retrouver celle d'un retour créé depuis « Ajouter ». */
  commandes: readonly C[];
  vendeurs: readonly V[];
  transporteurs: readonly T[];
  /** Articles retournables d'une commande et leur plafond (quantité encore concernée). */
  candidats: (c: C) => { id: string; plafond: number }[];
}

export type AnalyseRetour<C, T> =
  | {
      ok: true;
      commande: C;
      valeurs: FormulaireRetour;
      /** Noms des champs du formulaire remplis par l'import (« numeroRetour », « articles.0.selectionne »). */
      champsPreRemplis: string[];
      changements: ChangementCommande[];
      transporteur: RapprochementTransporteur<T>;
      avertissements: string[];
      remarques: string | null;
    }
  | { ok: false; erreurs: string[] };

const libellesJson: Record<string, string> = {
  "commande.numero": "Commande — Numéro",
  "commande.vendeur": "Commande — Vendeur",
  numero_retour: "Numéro de retour",
  motif: "Motif",
  mode_retour: "Mode de retour",
  "etapes.declare_le": "Déclaré au vendeur le",
  "etapes.envoye_le": "Envoyé le",
  "etapes.email_remboursement_le": "E-mail de remboursement le",
  "colis_retour.transporteur": "Transporteur du colis retour",
  "colis_retour.numero_suivi": "Numéro de suivi",
  "colis_retour.url_etiquette": "Étiquette ou QR code",
  "colis_retour.date_limite_envoi": "Date limite d'envoi indiquée",
  montant_annonce: "Montant annoncé",
  devise: "Devise",
  notes: "Notes",
};
const libellesArticle: Record<string, string> = {
  designation: "Désignation",
  reference: "Référence",
  quantite: "Quantité",
};
function libelleChemin(chemin: string): string | null {
  const m = /^articles\.(\d+)\.(.+)$/.exec(chemin);
  if (m) return libellesArticle[m[2]!] ? `Article ${m[1]} — ${libellesArticle[m[2]!]}` : null;
  return libellesJson[chemin] ?? null;
}

/** Champs simples du formulaire, dans son ordre (celui de l'aperçu). */
const champsRetour = [
  "numeroRetour",
  "motif",
  "modeRetour",
  "declareLe",
  "envoyeLe",
  "emailRemboursementLe",
  "transporteurId",
  "numeroSuivi",
  "urlEtiquette",
  "dateLimiteEnvoi",
  "montantAnnonce",
  "notes",
] as const;

export function analyserRetour<
  C extends CommandeDuRetour,
  V extends VendeurConnu,
  T extends TransporteurConnu,
>(texte: string, contexte: ContexteImportRetour<C, V, T>): AnalyseRetour<C, T> {
  const extrait = extraireObjetJson(texte);
  if (!extrait.ok) return { ok: false, erreurs: [extrait.erreur] };
  const enTete = verifierEnTete(extrait.objet, "retour");
  if (enTete.length) return { ok: false, erreurs: enTete };
  const nettoye = retirerExemples(extrait.objet, gabaritRetour);
  const lu = lireRetourImporte(nettoye.objet);
  if (!lu.ok) return { ok: false, erreurs: lu.erreurs };

  const avertissements: string[] = [];
  const laisses = nettoye.chemins.flatMap((c) => libelleChemin(c) ?? []);
  if (laisses.length)
    avertissements.push(
      `L'IA a laissé le texte d'exemple du gabarit pour : ${laisses.join(", ")}. Ces champs restent à remplir.`,
    );

  // Commande : celle d'où l'on vient, sinon celle que désigne le document (D6).
  const { numero, vendeur } = lu.commande;
  const commande =
    contexte.commande ?? rapprocherCommande(numero, vendeur, contexte.commandes, contexte.vendeurs);
  if (!commande) {
    return {
      ok: false,
      erreurs: [
        numero
          ? `Commande ${numero}${vendeur ? ` chez ${vendeur}` : ""} introuvable parmi les commandes en cours : choisissez-la dans l'onglet « Manuel », ou enregistrez-la d'abord.`
          : "Le document ne donne pas le numéro de la commande : choisissez-la dans l'onglet « Manuel ».",
      ],
    };
  }
  if (
    contexte.commande &&
    numero &&
    commande.numero &&
    normaliserNom(numero) !== normaliserNom(commande.numero)
  )
    avertissements.push(
      `Le document parle de la commande ${numero}, pas de ${commande.numero} : vérifiez qu'il s'agit du bon retour.`,
    );

  // Articles : rapprochés parmi les articles retournables, cochés, quantité plafonnée. Rien n'est décoché.
  const candidats = contexte.candidats(commande);
  const plafonds = new Map(candidats.map((c) => [c.id, c.plafond]));
  const base =
    contexte.actuel ??
    formulaireRetourVide(
      commande.id,
      candidats.map((c) => ({ articleId: c.id, selectionne: false, quantite: String(c.plafond) })),
    );
  const valeurs: FormulaireRetour = structuredClone(base);
  const retournables = commande.articles.filter((a) => plafonds.has(a.id));
  const changements: ChangementCommande[] = [];
  const ajouts: ChangementCommande[] = [];
  rapprocherArticles(lu.articles, retournables).forEach((r, i) => {
    const importe = lu.articles[i]!;
    const nom = importe.designation ?? importe.reference ?? "";
    if (!r.article) {
      avertissements.push(
        `« ${nom} » ne correspond à aucun article retournable de la commande : cochez l'article dans la liste.`,
      );
      return;
    }
    const plafond = plafonds.get(r.article.id)!;
    const quantite = Math.min(importe.quantite, plafond);
    if (importe.quantite > plafond)
      avertissements.push(
        `« ${r.article.designation} » : ${importe.quantite} exemplaires indiqués, ${plafond} retournable${plafond > 1 ? "s" : ""} ; la quantité est ramenée à ${plafond}.`,
      );
    const ligne = valeurs.articles.find((l) => l.articleId === r.article!.id);
    if (!ligne) return;
    if (!ligne.selectionne)
      ajouts.push({
        libelle: "Article retourné",
        avant: "",
        apres: `${r.article.designation} × ${quantite}`,
      });
    ligne.selectionne = true;
    ligne.quantite = String(quantite);
  });

  const actifs = contexte.transporteurs.filter((t) => !t.archiveLe);
  const transporteur = rapprocherTransporteur(lu.transporteur, lu.valeurs.numeroSuivi ?? null, actifs);
  // Dans l'ordre du formulaire (celui de l'aperçu) ; une valeur nulle du JSON n'y figure pas.
  const lus: Partial<FormulaireRetour> = {
    ...lu.valeurs,
    ...("trouve" in transporteur ? { transporteurId: transporteur.trouve.id } : {}),
  };
  const importe = Object.fromEntries(
    champsRetour.flatMap((c) => (lus[c] === undefined ? [] : [[c, lus[c]]])),
  ) as Partial<FormulaireRetour>;
  Object.assign(valeurs, importe);

  if (lu.devise && importe.montantAnnonce && lu.devise !== commande.devise)
    avertissements.push(
      `Le montant annoncé est en ${lu.devise}, la commande en ${commande.devise} : vérifiez-le.`,
    );

  if (contexte.actuel) {
    for (const c of apercuDesChangements(base, importe))
      changements.push({
        libelle: libellesChampsRetour[c.champ] ?? c.champ,
        avant: String(c.avant ?? ""),
        apres:
          c.champ === "transporteurId"
            ? (contexte.transporteurs.find((t) => t.id === c.apres)?.nom ?? String(c.apres))
            : String(c.apres),
      });
    changements.push(...ajouts);
  }

  return {
    ok: true,
    commande,
    valeurs,
    champsPreRemplis: champsModifies(base, valeurs, /(^commandeId|\.articleId|\.quantite)$/),
    changements,
    transporteur,
    avertissements,
    remarques: lu.remarques,
  };
}
