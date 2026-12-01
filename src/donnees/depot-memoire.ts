import { normaliserNom } from "@/domaine/normalisation";
import type { TransporteurSaisi } from "@/schemas/transporteur";
import type { VendeurSaisi } from "@/schemas/vendeur";
import {
  ErreurIdentifiants,
  reglagesParDefaut,
  type DepotDonnees,
  type DerniereSauvegarde,
  type Reglages,
  type Session,
  type Transporteur,
  type Vendeur,
} from "./depot";

interface Compte {
  email: string;
  motDePasse: string;
}

export interface OptionsDepotMemoire {
  comptes: Compte[];
  derniereSauvegarde?: DerniereSauvegarde | null;
}

/** Adaptateur en mémoire : tests unitaires, tests de bout en bout et développement sans Supabase. */
export class DepotMemoire implements DepotDonnees {
  readonly #comptes: Compte[];
  readonly #reglages = new Map<string, Reglages>();
  readonly #derniereSauvegarde: DerniereSauvegarde | null;
  readonly #vendeurs = new Map<string, Vendeur & { proprietaire: string }>();
  readonly #transporteurs = new Map<string, Transporteur & { proprietaire: string }>();
  #session: Session | null = null;

  constructor(options: OptionsDepotMemoire) {
    this.#comptes = options.comptes.map((c) => ({ ...c }));
    this.#derniereSauvegarde = options.derniereSauvegarde ?? null;
  }

  async sessionCourante(): Promise<Session | null> {
    return this.#session ? { ...this.#session } : null;
  }

  async seConnecter(email: string, motDePasse: string): Promise<Session> {
    const compte = this.#comptes.find(
      (c) => c.email === email.trim().toLowerCase() && c.motDePasse === motDePasse,
    );
    if (!compte) throw new ErreurIdentifiants();
    this.#session = { utilisateurId: `memoire:${compte.email}`, email: compte.email };
    return { ...this.#session };
  }

  async seDeconnecter(): Promise<void> {
    this.#session = null;
  }

  async lireReglages(): Promise<Reglages> {
    return copier(this.#reglages.get(this.#exigerSession().utilisateurId) ?? reglagesParDefaut);
  }

  async enregistrerReglages(modif: Partial<Reglages>): Promise<Reglages> {
    const { utilisateurId } = this.#exigerSession();
    const suivants = copier({ ...(this.#reglages.get(utilisateurId) ?? reglagesParDefaut), ...modif });
    this.#reglages.set(utilisateurId, suivants);
    return copier(suivants);
  }

  async derniereSauvegarde(): Promise<DerniereSauvegarde | null> {
    this.#exigerSession();
    return this.#derniereSauvegarde ? { ...this.#derniereSauvegarde } : null;
  }

  async listerVendeurs(filtre: { archives: boolean }): Promise<Vendeur[]> {
    return trier(this.#miens(this.#vendeurs).filter((v) => (v.archiveLe !== null) === filtre.archives));
  }

  async lireVendeur(id: string): Promise<Vendeur | null> {
    return this.#lire(this.#vendeurs, id);
  }

  async enregistrerVendeur(v: VendeurSaisi & { id?: string }): Promise<Vendeur> {
    return this.#enregistrer(this.#vendeurs, v);
  }

  async archiverVendeur(id: string, archive: boolean): Promise<void> {
    this.#archiver(this.#vendeurs, id, archive);
  }

  async supprimerVendeur(id: string): Promise<void> {
    if (this.#lire(this.#vendeurs, id)) this.#vendeurs.delete(id);
  }

  async listerTransporteurs(filtre: { archives: boolean }): Promise<Transporteur[]> {
    return trier(this.#miens(this.#transporteurs).filter((t) => (t.archiveLe !== null) === filtre.archives));
  }

  async lireTransporteur(id: string): Promise<Transporteur | null> {
    return this.#lire(this.#transporteurs, id);
  }

  async enregistrerTransporteur(t: TransporteurSaisi & { id?: string }): Promise<Transporteur> {
    return this.#enregistrer(this.#transporteurs, t);
  }

  async archiverTransporteur(id: string, archive: boolean): Promise<void> {
    this.#archiver(this.#transporteurs, id, archive);
  }

  async supprimerTransporteur(id: string): Promise<void> {
    if (!this.#lire(this.#transporteurs, id)) return;
    this.#transporteurs.delete(id);
    for (const v of this.#vendeurs.values())
      if (v.transporteurHabituelId === id) v.transporteurHabituelId = null;
  }

  #miens<T extends { proprietaire: string }>(table: Map<string, T>): T[] {
    const { utilisateurId } = this.#exigerSession();
    return [...table.values()].filter((x) => x.proprietaire === utilisateurId);
  }

  #lire<T extends { id: string; proprietaire: string }>(
    table: Map<string, T>,
    id: string,
  ): Omit<T, "proprietaire"> | null {
    const ligne = this.#miens(table).find((x) => x.id === id);
    return ligne ? sansProprietaire(ligne) : null;
  }

  #enregistrer<
    S extends object,
    T extends S & { id: string; archiveLe: string | null; proprietaire: string },
  >(table: Map<string, T>, saisie: S & { id?: string }): Omit<T, "proprietaire"> {
    const { utilisateurId } = this.#exigerSession();
    const existant = saisie.id ? this.#miens(table).find((x) => x.id === saisie.id) : undefined;
    if (saisie.id && !existant) throw new Error("Introuvable");
    const ligne = {
      ...structuredClone(saisie),
      id: existant?.id ?? crypto.randomUUID(),
      archiveLe: existant?.archiveLe ?? null,
      proprietaire: utilisateurId,
    } as unknown as T;
    table.set(ligne.id, ligne);
    return sansProprietaire(ligne);
  }

  #archiver<T extends { id: string; archiveLe: string | null; proprietaire: string }>(
    table: Map<string, T>,
    id: string,
    archive: boolean,
  ): void {
    const ligne = this.#miens(table).find((x) => x.id === id);
    if (ligne) ligne.archiveLe = archive ? new Date().toISOString() : null;
  }

  #exigerSession(): Session {
    if (!this.#session) throw new Error("Session requise");
    return this.#session;
  }
}

function copier(r: Reglages): Reglages {
  return { ...r, delaisRappelJours: [...r.delaisRappelJours] };
}

function sansProprietaire<T extends { proprietaire: string }>(ligne: T): Omit<T, "proprietaire"> {
  const { proprietaire: _proprietaire, ...reste } = structuredClone(ligne);
  return reste;
}

function trier<T extends { nom: string }>(liste: T[]): T[] {
  return liste
    .map((x) => sansProprietaire(x as T & { proprietaire: string }) as unknown as T)
    .sort((a, b) => normaliserNom(a.nom).localeCompare(normaliserNom(b.nom), "fr"));
}
