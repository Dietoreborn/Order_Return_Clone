// Les faits, tels que les donne le dépôt de données (plan, section 4.1). Statuts et échéances se calculent à partir
// d'eux et ne sont jamais stockés (H11).

/** Date civile au format « AAAA-MM-JJ », sans heure ni fuseau. Obtenue par `lireDate` ou les fonctions de dates.ts. */
export type DateCalendaire = string & { readonly __marque: "DateCalendaire" };
/** Montant en centimes entiers. */
export type Centimes = number;
export type StatutArticle = "attendu" | "recu" | "annule" | "conserve";
export type DepartDelai = "commande" | "expedition" | "reception_article" | "reception_complete";

export interface Politique {
  delaiRetourJours: number | null;
  /** Obligatoire quand delaiRetourJours est renseigné. */
  departDelai: DepartDelai | null;
  droitLegal: boolean;
  delaiEnvoiJours: number | null;
  delaiRemboursementJours: number | null;
  /** Seuils propres au vendeur, sinon ceux des réglages. */
  delaisRappelJours: number[] | null;
}

export interface ArticleFaits {
  id: string;
  quantite: number;
  prixUnitaire: Centimes | null;
  statut: StatutArticle;
  dateReception: DateCalendaire | null;
  excluRetractation: boolean;
  /** Date d'expédition de son colis. */
  dateExpedition: DateCalendaire | null;
}

export interface RetourFaits {
  id: string;
  articles: { articleId: string; quantite: number }[];
  declareLe: DateCalendaire | null;
  envoyeLe: DateCalendaire | null;
  emailRemboursementLe: DateCalendaire | null;
  remboursementVerifieLe: DateCalendaire | null;
  dateLimiteEnvoiSaisie: DateCalendaire | null;
  montantAttenduSaisi: Centimes | null;
  montantAnnonce: Centimes | null;
  montantConstate: Centimes | null;
  archiveLe: string | null;
}

export interface ColisFaits {
  id: string;
  dateReception: DateCalendaire | null;
  dateLivraisonPrevue: DateCalendaire | null;
  articleIds: string[];
}

export interface CommandeFaits {
  id: string;
  dateCommande: DateCalendaire;
  dateLimiteAnnoncee: DateCalendaire | null;
  archiveLe: string | null;
  politique: Politique;
  articles: ArticleFaits[];
  colis: ColisFaits[];
  retours: RetourFaits[];
}

export interface ReglagesFaits {
  delaisRappelJours: number[];
  margeRemboursementJours: number;
  delaiVerificationJours: number;
}
