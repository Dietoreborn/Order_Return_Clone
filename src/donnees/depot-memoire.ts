import { normaliserNom } from "@/domaine/normalisation";
import type { DateCalendaire, StatutArticle } from "@/domaine/types";
import type { CommandeSaisie } from "@/schemas/commande";
import type { RetourSaisi } from "@/schemas/retour";
import type { TransporteurSaisi } from "@/schemas/transporteur";
import type { VendeurSaisi } from "@/schemas/vendeur";
import {
  ErreurIdentifiants,
  ErreurTransporteurUtilise,
  ErreurVendeurUtilise,
  reglagesParDefaut,
  type Commande,
  type EtapeRetour,
  type Retour,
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
  readonly #commandes = new Map<string, CommandeStockee>();
  readonly #retours = new Map<string, Retour & { proprietaire: string; creeLe: number }>();
  #compteur = 0;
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
    if (!this.#lire(this.#vendeurs, id)) return;
    if ([...this.#commandes.values()].some((c) => c.siteId === id || c.vendeurId === id))
      throw new ErreurVendeurUtilise();
    this.#vendeurs.delete(id);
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
    if ([...this.#commandes.values()].some((c) => c.colis.some((k) => k.transporteurId === id)))
      throw new ErreurTransporteurUtilise();
    this.#transporteurs.delete(id);
    for (const v of this.#vendeurs.values())
      if (v.transporteurHabituelId === id) v.transporteurHabituelId = null;
  }

  async listerCommandes(filtre: { archives: boolean }): Promise<Commande[]> {
    return this.#miens(this.#commandes)
      .filter((c) => (c.archiveLe !== null) === filtre.archives)
      .sort((a, b) => b.dateCommande.localeCompare(a.dateCommande) || b.creeLe - a.creeLe)
      .map((c) => this.#versCommande(c));
  }

  async lireCommande(id: string): Promise<Commande | null> {
    const c = this.#miens(this.#commandes).find((x) => x.id === id);
    return c ? this.#versCommande(c) : null;
  }

  async enregistrerCommande(saisie: CommandeSaisie & { id?: string | undefined }): Promise<Commande> {
    const { utilisateurId } = this.#exigerSession();
    if (saisie.articles.length === 0) throw new Error("Une commande a au moins un article.");
    const existante = saisie.id ? this.#miens(this.#commandes).find((x) => x.id === saisie.id) : undefined;
    if (saisie.id && !existante) throw new Error("Commande introuvable.");
    const cles = new Map<string, string>();
    const colis = saisie.colis.map((k) => {
      const id = k.id ?? crypto.randomUUID();
      cles.set(k.cle, id);
      return { ...structuredClone(k), id, cle: id };
    });
    const articles = saisie.articles.map((a) => {
      if (a.colis !== null && !cles.has(a.colis)) throw new Error(`Colis inconnu : ${a.colis}`);
      return {
        ...structuredClone(a),
        id: a.id ?? crypto.randomUUID(),
        colis: a.colis === null ? null : cles.get(a.colis)!,
      };
    });
    const { retours: _retours, ...sansRetours } = saisie as CommandeSaisie & { retours?: unknown };
    const ligne = {
      ...structuredClone(sansRetours),
      id: existante?.id ?? crypto.randomUUID(),
      archiveLe: existante?.archiveLe ?? null,
      colis,
      articles,
      proprietaire: utilisateurId,
      creeLe: existante?.creeLe ?? ++this.#compteur,
    };
    this.#commandes.set(ligne.id, ligne);
    // Comme en base : les articles retirés de la commande quittent ses retours.
    const restants = new Set(articles.map((a) => a.id));
    for (const r of this.#retours.values())
      if (r.commandeId === ligne.id) r.articles = r.articles.filter((a) => restants.has(a.articleId));
    return this.#versCommande(ligne);
  }

  async marquerColisRecu(colisId: string, le: DateCalendaire): Promise<void> {
    const c = this.#miens(this.#commandes).find((x) => x.colis.some((k) => k.id === colisId));
    if (!c) throw new Error("Colis introuvable.");
    c.colis.find((k) => k.id === colisId)!.dateReception = le;
    for (const a of c.articles)
      if (a.colis === colisId && (a.statut === "attendu" || a.statut === "recu")) {
        a.statut = "recu";
        a.dateReception = le;
      }
  }

  async marquerArticle(
    articleId: string,
    statut: StatutArticle,
    dateReception: DateCalendaire | null,
  ): Promise<void> {
    const a = this.#miens(this.#commandes)
      .flatMap((c) => c.articles)
      .find((x) => x.id === articleId);
    if (!a) throw new Error("Article introuvable.");
    a.statut = statut;
    a.dateReception = statut === "recu" || statut === "conserve" ? dateReception : null;
  }

  async garderTout(commandeId: string): Promise<void> {
    const c = this.#miens(this.#commandes).find((x) => x.id === commandeId);
    const enRetour = new Set(
      [...this.#retours.values()]
        .filter((r) => r.commandeId === commandeId && r.archiveLe === null)
        .flatMap((r) => r.articles.map((l) => l.articleId)),
    );
    for (const a of c?.articles ?? []) if (a.statut === "recu" && !enRetour.has(a.id)) a.statut = "conserve";
  }

  async archiverCommande(id: string, archive: boolean): Promise<void> {
    this.#archiver(this.#commandes, id, archive);
  }

  async supprimerCommande(id: string): Promise<void> {
    if (!this.#miens(this.#commandes).some((c) => c.id === id)) return;
    this.#commandes.delete(id);
    for (const r of [...this.#retours.values()]) if (r.commandeId === id) this.#retours.delete(r.id);
  }

  async listerRetours(filtre: { archives: boolean }): Promise<Retour[]> {
    return this.#miens(this.#retours)
      .filter((r) => (r.archiveLe !== null) === filtre.archives)
      .sort((a, b) => a.creeLe - b.creeLe)
      .map(versRetour);
  }

  async lireRetour(id: string): Promise<Retour | null> {
    const r = this.#miens(this.#retours).find((x) => x.id === id);
    return r ? versRetour(r) : null;
  }

  async enregistrerRetour(saisie: RetourSaisi & { id?: string | undefined }): Promise<Retour> {
    const { utilisateurId } = this.#exigerSession();
    const commande = this.#miens(this.#commandes).find((c) => c.id === saisie.commandeId);
    if (!commande) throw new Error("Commande introuvable.");
    if (saisie.articles.length === 0) throw new Error("Un retour a au moins un article.");
    if (saisie.envoyeLe && !saisie.declareLe) throw new Error("« Envoyé » suppose « déclaré ».");
    const existant = saisie.id ? this.#miens(this.#retours).find((x) => x.id === saisie.id) : undefined;
    if (saisie.id && !existant) throw new Error("Retour introuvable.");
    for (const ligne of saisie.articles) {
      const article = commande.articles.find((a) => a.id === ligne.articleId);
      if (!article) throw new Error("Article d'une autre commande.");
      const ailleurs = [...this.#retours.values()]
        .filter((r) => r.id !== existant?.id)
        .flatMap((r) => r.articles)
        .filter((a) => a.articleId === ligne.articleId)
        .reduce((n, a) => n + a.quantite, 0);
      if (ailleurs + ligne.quantite > article.quantite)
        throw new Error("Quantité retournée supérieure à la quantité achetée.");
    }
    const ligne = {
      ...structuredClone(saisie),
      id: existant?.id ?? crypto.randomUUID(),
      archiveLe: existant?.archiveLe ?? null,
      proprietaire: utilisateurId,
      creeLe: existant?.creeLe ?? ++this.#compteur,
    };
    this.#retours.set(ligne.id, ligne);
    return versRetour(ligne);
  }

  async marquerEtape(retourId: string, etape: EtapeRetour, le: DateCalendaire | null): Promise<void> {
    const r = this.#miens(this.#retours).find((x) => x.id === retourId);
    if (!r) throw new Error("Retour introuvable.");
    r[etape] = le;
    if (etape === "envoyeLe" && le && !r.declareLe) r.declareLe = le;
    if (etape === "declareLe" && !le) r.envoyeLe = null;
  }

  async archiverRetour(id: string, archive: boolean): Promise<void> {
    this.#archiver(this.#retours, id, archive);
  }

  async supprimerRetour(id: string): Promise<void> {
    if (this.#miens(this.#retours).some((r) => r.id === id)) this.#retours.delete(id);
  }

  #versCommande(c: CommandeStockee): Commande {
    const { proprietaire: _proprietaire, creeLe: _creeLe, ...commande } = structuredClone(c);
    const retours = [...this.#retours.values()]
      .filter((r) => r.commandeId === c.id)
      .sort((a, b) => a.creeLe - b.creeLe)
      .map(versRetour);
    return { ...commande, retours };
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

type CommandeStockee = Omit<Commande, "retours"> & { proprietaire: string; creeLe: number };

function versRetour(r: Retour & { proprietaire: string; creeLe: number }): Retour {
  const { proprietaire: _proprietaire, creeLe: _creeLe, ...retour } = structuredClone(r);
  return retour;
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
