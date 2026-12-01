// Prompts de l'import par IA (plan, section 6.2), sur le modèle du prompt de TrailRaceAtlas : une consigne, une
// méthode courte, puis un gabarit dont chaque valeur dit quoi écrire. « vendeur » part de l'adresse du site ;
// « commande » et « retour » (lot 4, D1) lisent le document collé après « Document fourni : ». Seuls la date,
// l'adresse, la commande concernée et les noms enregistrés sont injectés. Un test d'instantané fige le texte.
import { normaliserNom } from "@/domaine/normalisation";
import type { DateCalendaire } from "@/domaine/types";

export type TypeImport = "vendeur" | "commande" | "retour";

export interface ContextePrompt {
  dateDuJour: DateCalendaire;
  /** Noms des vendeurs non archivés. */
  vendeurs: string[];
  /** Noms des transporteurs non archivés. */
  transporteurs: string[];
  /** Adresse du site du vendeur, donnée par l'utilisateur. */
  document?: string;
  /** Retour créé depuis une commande : « AR-48213 chez Altitude Running ; articles : … » (plan, 6.2). */
  commande?: string;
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

/** Gabarit du JSON « commande », version 1 du schéma (plan, 6.3 et 6.4). */
export const gabaritCommande = {
  type: "commande",
  version_schema: 1,
  site: {
    nom: "Boutique ou place de marché où la commande a été passée, ex. Altitude Running",
    domaine: "Domaine du site, sans www, ex. altitude-running.fr",
  },
  vendeur: {
    nom: "Vendeur qui expédie (« vendu par … ») ; sinon le même nom que le site",
    domaine: "Domaine du vendeur s'il a son propre site, sinon null",
  },
  numero: "Numéro de commande",
  lien: "Adresse de la page de la commande, ou null",
  date_commande: "Date de la commande, AAAA-MM-JJ",
  montant_total: "Nombre : total payé, livraison comprise, ex. 189.90",
  frais_livraison: "Nombre : frais de livraison, 0 si offerts, ou null",
  devise: "Code ISO à trois lettres, ex. EUR",
  date_limite_retour_annoncee:
    "Date limite de retour précise si le document en annonce une (ex. prolongation de fin d'année), AAAA-MM-JJ ; sinon null",
  articles: [
    {
      designation: "Désignation de l'article, telle qu'écrite",
      reference: "Référence ou code de l'article, ou null",
      variante: "Taille, couleur ou modèle, ou null",
      quantite: "Nombre entier : quantité commandée",
      prix_unitaire: "Nombre : prix d'une unité, ex. 24.90",
    },
  ],
  colis: [
    {
      transporteur: "Transporteur de ce colis, ex. Colissimo, ou null",
      numero_suivi: "Numéro de suivi, ou null",
      url_retrait: "Adresse du QR code ou du code de retrait, ou null",
      date_expedition: "Date d'expédition, AAAA-MM-JJ, ou null",
      date_livraison_prevue: "Date de livraison prévue, AAAA-MM-JJ, ou null",
      date_livraison: "Date de livraison si le document dit le colis livré, AAAA-MM-JJ ; sinon null",
      articles: ["Référence, à défaut désignation exacte, d'un article de ce colis : un par élément"],
    },
  ],
  notes: "Information utile absente des autres champs (ex. retour gratuit annoncé dans l'e-mail), ou null",
  remarques: "Une phrase : ce que le document ne donnait pas",
};

/** Gabarit du JSON « retour », version 1 du schéma (plan, 6.3 et 6.4). */
export const gabaritRetour = {
  type: "retour",
  version_schema: 1,
  commande: {
    numero: "Numéro de la commande concernée",
    vendeur: "Nom du vendeur, tel qu'écrit",
  },
  numero_retour: "Numéro ou référence du retour, ou null",
  motif: "Motif du retour, ou null",
  mode_retour: "point_relais, bureau_de_poste, magasin ou enlevement, ou null",
  articles: [
    {
      designation: "Désignation exacte de l'article retourné",
      reference: "Référence de l'article, ou null",
      quantite: "Nombre entier : quantité retournée",
    },
  ],
  etapes: {
    declare_le: "Date de déclaration du retour si le document la confirme, AAAA-MM-JJ ; sinon null",
    envoye_le: "Date de dépôt du colis si le document la prouve, AAAA-MM-JJ ; sinon null",
    email_remboursement_le: "Date de l'e-mail qui annonce le remboursement, AAAA-MM-JJ ; sinon null",
  },
  colis_retour: {
    transporteur: "Transporteur du colis retour, ou null",
    numero_suivi: "Numéro de suivi du colis retour, ou null",
    url_etiquette: "Adresse de l'étiquette ou du QR code de dépôt, ou null",
    date_limite_envoi: "Date limite d'envoi si elle est indiquée, AAAA-MM-JJ ; sinon null",
  },
  montant_annonce: "Nombre : montant du remboursement annoncé, ex. 54.90, ou null",
  devise: "Code ISO à trois lettres, ex. EUR",
  notes: "Information utile absente des autres champs, ou null",
  remarques: "Une phrase : ce que le document ne donnait pas",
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

const REPONSE = `Réponds uniquement avec le JSON ci-dessous, rempli, sans texte autour ni balise de code, avec les adresses web en clair (pas de lien Markdown). Garde "type" et "version_schema" tels quels. Dates au format AAAA-MM-JJ (nous sommes le {{DATE_DU_JOUR}}) ; montants en nombres avec un point, sans symbole ni unité.`;

const COMMANDE = `Tu remplis la fiche d'une commande passée en ligne pour mon suivi d'achats, à partir du document que je colle à la fin de ce message : e-mail de confirmation ou d'expédition, capture d'écran, ou adresse de la page de la commande.

Méthode :
1. Lis tout le document : récapitulatif, lignes d'articles, total, livraison, expédition et suivi.
2. N'écris que ce que tu as lu. Ce qui n'y figure pas reste à null ou []. Ne déduis rien : ni date de livraison, ni numéro de suivi, ni prix.
3. "site" est la boutique ou la place de marché où j'ai commandé. "vendeur" est celui qui expédie et dont la politique de retour s'applique : sur une place de marché, le vendeur tiers (« vendu par … ») ; sinon, reprends le site.
4. Un élément de "articles" par ligne de commande. Un élément de "colis" par expédition annoncée, avec dans "articles" les références, à défaut les désignations exactes, des articles qu'il contient. Si aucun envoi n'est annoncé, "colis" reste [].
5. Si le vendeur ou le transporteur porte l'un des noms que j'ai déjà enregistrés, reprends ce nom exactement : vendeurs : {{VENDEURS}} ; transporteurs : {{TRANSPORTEURS}}.
6. ${REPONSE}

{{GABARIT}}

Document fourni :
`;

const RETOUR = `Tu remplis la fiche d'un retour d'articles (rétractation ou retour commercial) pour mon suivi d'achats, à partir du document que je colle à la fin de ce message : e-mail de confirmation du retour, étiquette, capture d'écran ou page du portail de retour.

Commande concernée : {{COMMANDE}}.

Méthode :
1. Lis tout le document : articles retournés, mode de dépôt, étiquette ou QR code, dates, montant du remboursement.
2. N'écris que ce que tu as lu. Ce qui n'y figure pas reste à null. Une étape n'est datée que si le document la prouve : déclaration confirmée, colis déposé, e-mail de remboursement.
3. Pour chaque article retourné, reprends sa désignation exacte et sa référence si elle figure, avec la quantité retournée.
4. Si le vendeur ou le transporteur porte l'un des noms que j'ai déjà enregistrés, reprends ce nom exactement : vendeurs : {{VENDEURS}} ; transporteurs : {{TRANSPORTEURS}}.
5. ${REPONSE}

{{GABARIT}}

Document fourni :
`;

const GABARITS: Record<TypeImport, object> = {
  vendeur: gabaritVendeur,
  commande: gabaritCommande,
  retour: gabaritRetour,
};

function liste(noms: string[]): string {
  const tries = [...noms].sort((a, b) => normaliserNom(a).localeCompare(normaliserNom(b), "fr"));
  return tries.length ? tries.join("; ") : "aucun";
}

export function genererPrompt(type: TypeImport, contexte: ContextePrompt): string {
  const gabarit = JSON.stringify(GABARITS[type], null, 2);
  if (type !== "vendeur") {
    const commande = contexte.commande?.trim();
    return (type === "commande" ? COMMANDE : RETOUR)
      .replace("{{COMMANDE}}", commande || "aucune indiquée, lis son numéro et son vendeur dans le document")
      .replace("{{VENDEURS}}", liste(contexte.vendeurs))
      .replace("{{TRANSPORTEURS}}", liste(contexte.transporteurs))
      .replace("{{GABARIT}}", gabarit)
      .replace("{{DATE_DU_JOUR}}", contexte.dateDuJour);
  }
  const adresse = contexte.document?.trim();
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
