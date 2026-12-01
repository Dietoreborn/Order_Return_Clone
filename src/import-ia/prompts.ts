// Prompts de l'import par IA : textes constants de la section 6.2 du plan, recopiés mot pour mot. Seules les valeurs
// entre doubles accolades sont injectées. Un test d'instantané fige le texte produit.
import { normaliserNom } from "@/domaine/normalisation";
import type { DateCalendaire } from "@/domaine/types";

export type TypeImport = "vendeur";

export interface ContextePrompt {
  dateDuJour: DateCalendaire;
  /** Noms des vendeurs non archivés. */
  vendeurs: string[];
  /** Noms des transporteurs non archivés. */
  transporteurs: string[];
  /** Ce que l'utilisateur fournit déjà (adresse du site, par exemple), ajouté après « Document fourni : ». */
  document?: string;
}

const BLOC_COMMUN = `Règles de réponse, à respecter strictement :
1. Réponds uniquement par un objet JSON, sans texte avant ni après et sans balise de bloc de code.
2. Le champ "type" vaut "{{TYPE}}" et le champ "version_schema" vaut 1.
3. Dates au format AAAA-MM-JJ. Montants en nombres décimaux avec un point, sans symbole ni unité (exemple : 24.90). Devise en code ISO à trois lettres (EUR pour l'euro).
4. Écris null pour toute information absente des documents fournis. N'invente rien et ne déduis aucune valeur qui n'est pas écrite.
5. Si un vendeur ou un transporteur cité correspond à l'un des noms enregistrés ci-dessous, reprends ce nom exactement ; sinon, écris le nom tel qu'il apparaît.

Contexte :
- Date du jour : {{DATE_DU_JOUR}}.
- Vendeurs enregistrés : {{VENDEURS}}.
- Transporteurs enregistrés : {{TRANSPORTEURS}}.`;

const PROMPTS: Record<TypeImport, string> = {
  vendeur: `Tu établis la fiche d'un vendeur en ligne et de sa politique de retour à partir de ce que je te fournis à la fin de ce message : l'adresse du site, la page des conditions de retour, les conditions générales de vente ou une capture d'écran. Si tu peux consulter le site, lis sa page de politique de retour et indique son adresse et la date de consultation.

[BLOC COMMUN]

Précisions :
- "nature" vaut "boutique" (vend ses propres produits), "place_de_marche" (plateforme qui accueille des vendeurs tiers), "vendeur_tiers" (professionnel qui vend sur une place de marché) ou "particulier" (vendeur non professionnel).
- "politique.delai_retour_jours" est le délai commercial de retour, en jours. "politique.depart_delai" vaut "commande", "expedition", "reception_article" ou "reception_complete", selon le point de départ que donne la politique.
- "politique.droit_retractation_legal" vaut true pour un professionnel et false pour un particulier.
- "politique.retour_gratuit" vaut true, false ou null ; "politique.cout_retour" est le coût d'un retour payant.
- "politique.modes_retour" est une liste parmi "point_relais", "bureau_de_poste", "magasin" et "enlevement".
- "politique.delai_envoi_jours" est le délai accordé pour envoyer le colis après la déclaration du retour.
- "politique.delai_remboursement_jours" est le délai de remboursement annoncé.
- "liens.portail_retour" est la page ou le formulaire de retour, ou la fonctionnalité « renoncer au contrat ici ».
- "source_politique" donne l'adresse de la page de politique de retour consultée et la date de consultation ; null si tu n'as consulté aucune page.

Gabarit à remplir :
{
  "type": "vendeur",
  "version_schema": 1,
  "nom": null,
  "site_web": null,
  "domaine": null,
  "nature": null,
  "politique": {
    "delai_retour_jours": null,
    "depart_delai": null,
    "droit_retractation_legal": null,
    "retour_gratuit": null,
    "cout_retour": null,
    "modes_retour": [],
    "delai_envoi_jours": null,
    "delai_remboursement_jours": null
  },
  "liens": { "portail_retour": null, "service_client_email": null, "service_client_telephone": null, "service_client_page": null },
  "transporteur_habituel": null,
  "notes": null,
  "source_politique": { "url": null, "consultee_le": null }
}

Document fourni :`,
};

function liste(noms: string[]): string {
  const tries = [...noms].sort((a, b) => normaliserNom(a).localeCompare(normaliserNom(b), "fr"));
  return tries.length ? tries.join("; ") : "aucun";
}

export function genererPrompt(type: TypeImport, contexte: ContextePrompt): string {
  const texte = PROMPTS[type]
    .replace("[BLOC COMMUN]", BLOC_COMMUN)
    .replaceAll("{{TYPE}}", type)
    .replaceAll("{{DATE_DU_JOUR}}", contexte.dateDuJour)
    .replaceAll("{{VENDEURS}}", liste(contexte.vendeurs))
    .replaceAll("{{TRANSPORTEURS}}", liste(contexte.transporteurs));
  const document = contexte.document?.trim();
  return document ? `${texte}\n${document}` : texte;
}
