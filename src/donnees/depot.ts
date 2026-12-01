import type { DateCalendaire, StatutArticle } from "@/domaine/types";
import type { CommandeSaisie } from "@/schemas/commande";
import type { TransporteurSaisi } from "@/schemas/transporteur";
import type { VendeurSaisi } from "@/schemas/vendeur";

/** Port d'accès aux données : un adaptateur Supabase (production) et un adaptateur mémoire (tests, développement). */

export interface Session {
  utilisateurId: string;
  email: string;
}

export interface Reglages {
  delaisRappelJours: number[];
  margeRemboursementJours: number;
  delaiVerificationJours: number;
  codePostal: string | null;
}

export interface DerniereSauvegarde {
  faitLe: string;
  statut: "reussie" | "echouee";
}

export class ErreurIdentifiants extends Error {
  constructor() {
    super("Identifiants refusés");
    this.name = "ErreurIdentifiants";
  }
}

export type Vendeur = VendeurSaisi & { id: string; archiveLe: string | null };
export type Transporteur = TransporteurSaisi & { id: string; archiveLe: string | null };

/**
 * Commande enregistrée : chaque colis a son identifiant, qui lui sert aussi de clé ; chaque article désigne son colis
 * par cet identifiant. Colis et articles dans l'ordre de saisie.
 */
export type Commande = Omit<CommandeSaisie, "colis" | "articles"> & {
  id: string;
  archiveLe: string | null;
  colis: (CommandeSaisie["colis"][number] & { id: string })[];
  articles: (CommandeSaisie["articles"][number] & { id: string })[];
};

/** Un vendeur déjà utilisé par une commande ne se supprime pas : il s'archive (H12, lot 2). */
export class ErreurVendeurUtilise extends Error {
  constructor() {
    super("Ce vendeur est utilisé par une commande : archivez-le plutôt que de le supprimer.");
    this.name = "ErreurVendeurUtilise";
  }
}

/** Un transporteur déjà utilisé par un colis ne se supprime pas : il s'archive (H12, lot 2). */
export class ErreurTransporteurUtilise extends Error {
  constructor() {
    super("Ce transporteur est utilisé par un colis : archivez-le plutôt que de le supprimer.");
    this.name = "ErreurTransporteurUtilise";
  }
}

export const reglagesParDefaut: Readonly<Reglages> = Object.freeze({
  delaisRappelJours: [7, 2],
  margeRemboursementJours: 3,
  delaiVerificationJours: 5,
  codePostal: null,
});

export interface DepotDonnees {
  sessionCourante(): Promise<Session | null>;
  /** Rejette ErreurIdentifiants si l'e-mail ou le mot de passe est refusé. */
  seConnecter(email: string, motDePasse: string): Promise<Session>;
  seDeconnecter(): Promise<void>;
  /** Valeurs par défaut tant qu'aucune ligne n'existe en base. */
  lireReglages(): Promise<Reglages>;
  enregistrerReglages(modif: Partial<Reglages>): Promise<Reglages>;
  derniereSauvegarde(): Promise<DerniereSauvegarde | null>;

  /** Triés par nom normalisé ; `archives` choisit les archivés ou les actifs. */
  listerVendeurs(filtre: { archives: boolean }): Promise<Vendeur[]>;
  lireVendeur(id: string): Promise<Vendeur | null>;
  /** Crée sans `id`, modifie avec. */
  enregistrerVendeur(v: VendeurSaisi & { id?: string }): Promise<Vendeur>;
  /** `archive` faux : réactiver. */
  archiverVendeur(id: string, archive: boolean): Promise<void>;
  /** Rejette ErreurVendeurUtilise. */
  supprimerVendeur(id: string): Promise<void>;

  listerTransporteurs(filtre: { archives: boolean }): Promise<Transporteur[]>;
  lireTransporteur(id: string): Promise<Transporteur | null>;
  enregistrerTransporteur(t: TransporteurSaisi & { id?: string }): Promise<Transporteur>;
  archiverTransporteur(id: string, archive: boolean): Promise<void>;
  /** Rejette ErreurTransporteurUtilise ; les vendeurs qui l'avaient pour habituel n'en ont plus. */
  supprimerTransporteur(id: string): Promise<void>;

  /** Les plus récentes d'abord ; `archives` choisit les archivées ou les autres. */
  listerCommandes(filtre: { archives: boolean }): Promise<Commande[]>;
  lireCommande(id: string): Promise<Commande | null>;
  /** Crée sans `id`, remplace avec : colis et articles absents supprimés. Une seule écriture (H20). */
  enregistrerCommande(c: CommandeSaisie & { id?: string | undefined }): Promise<Commande>;
  /** Colis reçu à cette date, avec ses articles attendus ou déjà reçus (correction comprise). */
  marquerColisRecu(colisId: string, le: DateCalendaire): Promise<void>;
  /** Statut d'un article ; la date n'est gardée que pour « reçu » et « conservé ». */
  marquerArticle(
    articleId: string,
    statut: StatutArticle,
    dateReception: DateCalendaire | null,
  ): Promise<void>;
  /** « Je garde tout » : les articles reçus deviennent conservés (H10). */
  garderTout(commandeId: string): Promise<void>;
  archiverCommande(id: string, archive: boolean): Promise<void>;
  /** Supprime aussi ses colis et articles (H12). */
  supprimerCommande(id: string): Promise<void>;
}
