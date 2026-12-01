// Analyse d'une réponse « commande » collée dans l'onglet « JSON IA » (plan, 6.5 et 6.6 ; lot 4, D2 à D5). Rien
// n'est enregistré : le résultat pré-remplit le formulaire, que l'utilisateur relit avant « Enregistrer ».
import { normaliserNom } from "@/domaine/normalisation";
import { lireCommandeImportee, type CommandeImportee } from "@/schemas/import-commande";
import {
  articleVide,
  colisVide,
  schemaCommande,
  type FormulaireArticle,
  type FormulaireColis,
  type FormulaireCommande,
} from "@/schemas/commande";
import { extraireObjetJson, retirerExemples, verifierEnTete } from "./lecture";
import { gabaritCommande } from "./prompts";
import {
  articlesDuColis,
  champsModifies,
  fusionnerCommande,
  rapprocherTransporteur,
  rapprocherVendeur,
  type ChangementCommande,
  type CommandeProposee,
  type RapprochementTransporteur,
  type RapprochementVendeur,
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
interface CommandeConnue {
  id: string;
  numero: string | null;
  siteId: string;
  vendeurId: string;
  archiveLe: string | null;
}

export interface ContexteImportCommande<
  V extends VendeurConnu = VendeurConnu,
  T extends TransporteurConnu = TransporteurConnu,
> {
  /** Valeurs actuelles du formulaire : vides en création, celles de la commande en modification. */
  actuel: FormulaireCommande;
  /** Commande en cours de modification, null en création. */
  commandeId: string | null;
  vendeurs: readonly V[];
  transporteurs: readonly T[];
  /** Commandes enregistrées, pour signaler un doublon. */
  commandes: readonly CommandeConnue[];
}

export type AnalyseCommande<V, T> =
  | {
      ok: true;
      valeurs: FormulaireCommande;
      /** Noms des champs du formulaire remplis par l'import (« numero », « articles.0.prixUnitaire »). */
      champsPreRemplis: string[];
      changements: ChangementCommande[];
      site: RapprochementVendeur<V>;
      /** Vendeur tiers distinct du site ; null quand c'est le site. */
      vendeur: RapprochementVendeur<V> | null;
      /** Transporteur de chaque colis importé, par clé de colis. */
      transporteurs: { cle: string; rapprochement: RapprochementTransporteur<T> }[];
      avertissements: string[];
      remarques: string | null;
    }
  | { ok: false; erreurs: string[] };

const listes = { articles: "Article", colis: "Colis" } as const;
const libellesJson: Record<string, string> = {
  "site.nom": "Site — Nom",
  "site.domaine": "Site — Domaine",
  "vendeur.nom": "Vendeur — Nom",
  "vendeur.domaine": "Vendeur — Domaine",
  numero: "Numéro de commande",
  lien: "Lien de la commande",
  date_commande: "Date de commande",
  montant_total: "Total",
  frais_livraison: "Frais de livraison",
  devise: "Devise",
  date_limite_retour_annoncee: "Date limite annoncée",
  notes: "Notes",
  designation: "Désignation",
  reference: "Référence",
  variante: "Variante",
  quantite: "Quantité",
  prix_unitaire: "Prix unitaire",
  transporteur: "Transporteur",
  numero_suivi: "Numéro de suivi",
  url_retrait: "Code de retrait",
  date_expedition: "Expédié le",
  date_livraison_prevue: "Livraison prévue",
  date_livraison: "Livré le",
};

/** « articles.2.prix_unitaire » → « Article 2 — Prix unitaire ». */
function libelleChemin(chemin: string): string | null {
  const m = /^(articles|colis)\.(\d+)\.(.+)$/.exec(chemin);
  if (m) {
    const champ = m[3] === "articles" ? "Articles" : libellesJson[m[3]!];
    return champ ? `${listes[m[1] as keyof typeof listes]} ${m[2]} — ${champ}` : null;
  }
  return libellesJson[chemin] ?? null;
}

const minuscule = (m: string) => (m.charAt(0).toLowerCase() + m.slice(1)).replace(/\.$/, "");
const libellesFormulaire: Record<string, string> = {
  numero: "Numéro de commande",
  lien: "Lien de la commande",
  dateCommande: "Date de commande",
  montantTotal: "Total",
  fraisLivraison: "Frais de livraison",
  devise: "Devise",
  dateLimiteAnnoncee: "Date limite annoncée",
  designation: "Désignation",
  quantite: "Quantité",
  prixUnitaire: "Prix unitaire",
  urlRetrait: "Code de retrait",
};

/** Contrôles du formulaire sur les valeurs fusionnées, hors site (à choisir ou à créer dans le formulaire). */
function controlerFormulaire(v: FormulaireCommande): string[] {
  const r = schemaCommande.safeParse({ ...v, siteId: v.siteId || "à-choisir" });
  if (r.success) return [];
  return r.error.issues.map((i) => {
    const [tete, index, champ] = i.path as (string | number)[];
    const libelle =
      typeof index === "number"
        ? `${tete === "articles" ? "Article" : "Colis"} ${index + 1} — ${libellesFormulaire[String(champ)] ?? String(champ)}`
        : (libellesFormulaire[String(tete)] ?? String(tete));
    return `${libelle} : ${minuscule(i.message)}`;
  });
}

/** Commande lue → colis et articles du formulaire (colis désignés par « ia-1 », « ia-2 »…). */
function proposer<T extends TransporteurConnu>(
  lu: Extract<CommandeImportee, { ok: true }>,
  transporteurs: readonly T[],
  avertissements: string[],
) {
  const actifs = transporteurs.filter((t) => !t.archiveLe);
  const rattachements = new Map<number, string>();
  const transporteursColis: { cle: string; rapprochement: RapprochementTransporteur<T> }[] = [];
  const colis: FormulaireColis[] = lu.colis.map((k, i) => {
    const cle = `ia-${i + 1}`;
    const rapprochement = rapprocherTransporteur(k.transporteur ?? null, k.numeroSuivi ?? null, actifs);
    transporteursColis.push({ cle, rapprochement });
    const { indices, inconnus } = articlesDuColis(k.articles, lu.articles);
    for (const n of indices) if (!rattachements.has(n)) rattachements.set(n, cle);
    for (const e of inconnus)
      avertissements.push(`Colis ${i + 1} : « ${e} » ne correspond à aucun article de la commande.`);
    return {
      ...colisVide(cle),
      transporteurId: "trouve" in rapprochement ? rapprochement.trouve.id : "",
      numeroSuivi: k.numeroSuivi ?? "",
      urlRetrait: k.urlRetrait ?? "",
      dateExpedition: k.dateExpedition ?? "",
      dateLivraisonPrevue: k.dateLivraisonPrevue ?? "",
      dateReception: k.dateLivraison ?? "",
    };
  });
  const articles: FormulaireArticle[] = lu.articles.map((a, i) => ({
    ...articleVide(),
    colis: rattachements.get(i) ?? "",
    designation: a.designation,
    reference: a.reference ?? "",
    variante: a.variante ?? "",
    quantite: a.quantite,
    prixUnitaire: a.prixUnitaire ?? "",
  }));
  return { colis, articles, transporteurs: transporteursColis };
}

export function analyserCommande<V extends VendeurConnu, T extends TransporteurConnu>(
  texte: string,
  contexte: ContexteImportCommande<V, T>,
): AnalyseCommande<V, T> {
  const extrait = extraireObjetJson(texte);
  if (!extrait.ok) return { ok: false, erreurs: [extrait.erreur] };
  const enTete = verifierEnTete(extrait.objet, "commande");
  if (enTete.length) return { ok: false, erreurs: enTete };
  const nettoye = retirerExemples(extrait.objet, gabaritCommande);
  const lu = lireCommandeImportee(nettoye.objet);
  if (!lu.ok) return { ok: false, erreurs: lu.erreurs };

  const avertissements: string[] = [];
  const laisses = nettoye.chemins.flatMap((c) => libelleChemin(c) ?? []);
  if (laisses.length)
    avertissements.push(
      `L'IA a laissé le texte d'exemple du gabarit pour : ${laisses.join(", ")}. Ces champs restent à remplir.`,
    );

  // Site et vendeur (D2) : le vendeur tiers n'est rapproché à part que s'il diffère du site.
  const site = rapprocherVendeur(lu.site.nom, lu.site.domaine, contexte.vendeurs);
  const memeVendeur =
    normaliserNom(lu.vendeur.nom) === normaliserNom(lu.site.nom) &&
    (lu.vendeur.domaine ?? lu.site.domaine) === lu.site.domaine;
  const vendeur = memeVendeur
    ? null
    : rapprocherVendeur(lu.vendeur.nom, lu.vendeur.domaine, contexte.vendeurs);
  for (const r of [site, vendeur])
    if (r && "trouve" in r && r.archive)
      avertissements.push(
        `« ${r.trouve.nom} » est archivé : désarchivez-le pour l'utiliser dans une commande.`,
      );
  const entete: CommandeProposee["entete"] = { ...lu.entete };
  if ("trouve" in site && !site.archive) entete.siteId = site.trouve.id;
  if (vendeur && "trouve" in vendeur && !vendeur.archive) entete.vendeurId = vendeur.trouve.id;

  const proposee = proposer(lu, contexte.transporteurs, avertissements);
  const nom = (id: string) =>
    contexte.vendeurs.find((v) => v.id === id)?.nom ??
    contexte.transporteurs.find((t) => t.id === id)?.nom ??
    id;
  const { valeurs, changements } = fusionnerCommande(
    contexte.actuel,
    {
      entete,
      colis: proposee.colis,
      articles: proposee.articles,
    },
    nom,
  );
  const erreurs = controlerFormulaire(valeurs);
  if (erreurs.length) return { ok: false, erreurs };

  const numero = valeurs.numero.trim();
  const doublon =
    numero &&
    contexte.commandes.find(
      (c) =>
        c.id !== contexte.commandeId &&
        c.numero &&
        normaliserNom(c.numero) === normaliserNom(numero) &&
        (!valeurs.siteId || c.siteId === valeurs.siteId),
    );
  if (doublon)
    avertissements.push(
      `La commande ${numero} est déjà enregistrée : pour la compléter, ouvrez-la puis « Modifier ».`,
    );

  const champsPreRemplis = champsModifies(contexte.actuel, valeurs, /\.(cle|id|statut|colis)$/);
  return {
    ok: true,
    valeurs,
    champsPreRemplis,
    changements,
    site,
    vendeur,
    transporteurs: proposee.transporteurs.filter((t) => valeurs.colis.some((k) => k.cle === t.cle)),
    avertissements,
    remarques: lu.remarques,
  };
}
