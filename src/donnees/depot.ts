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
}
