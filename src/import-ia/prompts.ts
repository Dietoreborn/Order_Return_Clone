// Prompts de l'import par IA (plan, section 6.2). Le prompt « vendeur » suit le modèle du prompt de TrailRaceAtlas :
// l'adresse en tête, une méthode qui fait chercher les bonnes pages par l'IA, puis un gabarit dont chaque valeur dit
// quoi écrire. Seules la date, l'adresse et les noms enregistrés sont injectés. Un test d'instantané fige le texte.
import { normaliserNom } from "@/domaine/normalisation";
import type { DateCalendaire } from "@/domaine/types";

export type TypeImport = "vendeur";

export interface ContextePrompt {
  dateDuJour: DateCalendaire;
  /** Noms des vendeurs non archivés. */
  vendeurs: string[];
  /** Noms des transporteurs non archivés. */
  transporteurs: string[];
  /** Adresse du site du vendeur, donnée par l'utilisateur. */
  document?: string;
}

/**
 * Gabarit du JSON « vendeur », version 1 du schéma (plan, 6.3). Chaque valeur décrit ce qu'il faut écrire ; une
 * valeur recopiée telle quelle par l'IA est traitée comme absente à la lecture (`retirerExemples`).
 */
export const gabaritVendeur = {
  type: "vendeur",
  version_schema: 1,
  nom: "Nom commercial du vendeur, ex. Altitude Running",
  site_web: "Adresse de la page d'accueil du site",
  domaine: "Domaine du site, sans www, ex. altitude-running.fr",
  nature:
    "boutique (vend ses propres produits), place_de_marche (accueille aussi des vendeurs tiers), vendeur_tiers (professionnel qui vend sur une place de marché) ou particulier",
  politique: {
    delai_retour_jours: "Nombre : délai de retour en jours, ou null",
    depart_delai:
      "commande, expedition, reception_article ou reception_complete : point de départ de ce délai, ou null",
    droit_retractation_legal: "true pour un professionnel, false pour un particulier",
    retour_gratuit: "true ou false, ou null si ce n'est pas écrit",
    cout_retour: "Nombre en euros avec un point, ex. 4.90, si le retour est payant ; sinon null",
    modes_retour: ["point_relais, bureau_de_poste, magasin ou enlevement : un mode par élément"],
    delai_envoi_jours:
      "Nombre : jours accordés pour expédier le colis après la déclaration du retour, ou null",
    delai_remboursement_jours: "Nombre : délai de remboursement annoncé, en jours, ou null",
  },
  liens: {
    portail_retour: "Adresse de la page ou du formulaire pour déclarer un retour, ou null",
    service_client_email: "E-mail du service client, ou null",
    service_client_telephone: "Téléphone du service client, ou null",
    service_client_page: "Adresse de la page de contact, ou null",
  },
  transporteur_habituel: "Transporteur des retours, s'il est nommé, ou null",
  notes: "Exceptions utiles : articles non retournables, délais différents selon les produits, ou null",
  source_politique: {
    url: "Adresse de la page la plus complète que tu as lue sur les retours (souvent les CGV)",
    consultee_le: "Date de ta lecture, AAAA-MM-JJ (nous sommes le {{DATE_DU_JOUR}})",
  },
  remarques: "Une ou deux phrases : ce que tu n'as pas trouvé",
};

const AVEC_ADRESSE = `1. Pars de cette adresse et trouve toi-même, sur le même site, les pages qui parlent des retours : conditions générales de vente (CGV), politique ou conditions de retour, droit de rétractation, aide ou FAQ « retours et remboursements », livraison, contact. Leurs liens sont souvent en bas de page. Les CGV sont la source la plus complète : ouvre-les, même en PDF.
2. Si tu ne les trouves pas en naviguant, fais une recherche web « nom du vendeur conditions de retour » et ne retiens que les pages du site du vendeur.`;

const SANS_ADRESSE = `1. Lis le document joint.
2. S'il donne l'adresse du site et que tu peux naviguer, complète avec les pages du site qui parlent des retours : conditions générales de vente (CGV), politique de retour, droit de rétractation, aide, contact.`;

const VENDEUR = `Tu remplis la fiche d'un vendeur en ligne pour mon suivi d'achats : sa politique de retour et son service client.

Vendeur : {{VENDEUR}}

Méthode :
{{RECHERCHE}}
3. N'écris que ce que tu as lu. Ce que tu n'as pas trouvé reste à null ou []. Ne déduis rien : un retour n'est gratuit que si c'est écrit.
4. Si les règles varient (produits vendus par le site ou par des vendeurs tiers, catégories d'articles, abonnement…), remplis la fiche pour les produits vendus et expédiés par le site lui-même, et résume les exceptions dans "notes".
5. Si le vendeur ou le transporteur porte l'un des noms que j'ai déjà enregistrés, reprends ce nom exactement : vendeurs : {{VENDEURS}} ; transporteurs : {{TRANSPORTEURS}}.
6. Réponds uniquement avec le JSON ci-dessous, rempli, sans texte autour ni balise de code, avec les adresses web en clair (pas de lien Markdown). Garde "type" et "version_schema" tels quels.

{{GABARIT}}`;

const GABARITS: Record<TypeImport, object> = { vendeur: gabaritVendeur };

function liste(noms: string[]): string {
  const tries = [...noms].sort((a, b) => normaliserNom(a).localeCompare(normaliserNom(b), "fr"));
  return tries.length ? tries.join("; ") : "aucun";
}

export function genererPrompt(type: TypeImport, contexte: ContextePrompt): string {
  const adresse = contexte.document?.trim();
  const gabarit = JSON.stringify(GABARITS[type], null, 2);
  return VENDEUR.replace(
    "{{VENDEUR}}",
    adresse || "voir le document joint à ce message (conditions de retour, CGV ou capture d'écran)",
  )
    .replace("{{RECHERCHE}}", adresse ? AVEC_ADRESSE : SANS_ADRESSE)
    .replace("{{VENDEURS}}", liste(contexte.vendeurs))
    .replace("{{TRANSPORTEURS}}", liste(contexte.transporteurs))
    .replace("{{GABARIT}}", gabarit)
    .replace("{{DATE_DU_JOUR}}", contexte.dateDuJour);
}
