import {
  createClient,
  type PostgrestError,
  type SupabaseClient,
  type Session as SessionSupabase,
} from "@supabase/supabase-js";
import { normaliserNom } from "@/domaine/normalisation";
import type { DateCalendaire, StatutArticle } from "@/domaine/types";
import type { CommandeSaisie } from "@/schemas/commande";
import type { RetourSaisi } from "@/schemas/retour";
import type { TransporteurSaisi } from "@/schemas/transporteur";
import type { Nature, VendeurSaisi } from "@/schemas/vendeur";
import {
  ErreurIdentifiants,
  ErreurTransporteurUtilise,
  ErreurVendeurUtilise,
  reglagesParDefaut,
  type Commande,
  type DepotDonnees,
  type EtapeRetour,
  type Retour,
  type DerniereSauvegarde,
  type Reglages,
  type Session,
  type Transporteur,
  type Vendeur,
} from "./depot";

export interface OptionsDepotSupabase {
  url: string;
  clePublique: string;
  /** Faux dans les tests sous Node : la session reste en mémoire. Vrai dans le navigateur (localStorage). */
  persisterSession?: boolean;
}

interface LigneReglages {
  delais_rappel_jours: number[];
  marge_remboursement_jours: number;
  delai_verification_jours: number;
  code_postal: string | null;
}

const colonnesReglages =
  "delais_rappel_jours, marge_remboursement_jours, delai_verification_jours, code_postal";

/** Adaptateur Supabase : compte, interface REST et règles d'accès par ligne. Conversion snake_case ↔ camelCase ici. */
export class DepotSupabase implements DepotDonnees {
  readonly #client: SupabaseClient;

  constructor(options: OptionsDepotSupabase) {
    const persister = options.persisterSession ?? true;
    this.#client = createClient(options.url, options.clePublique, {
      auth: { persistSession: persister, autoRefreshToken: persister, storageKey: "butoir-session" },
    });
  }

  async sessionCourante(): Promise<Session | null> {
    const { data, error } = await this.#client.auth.getSession();
    if (error) throw error;
    return versSession(data.session);
  }

  async seConnecter(email: string, motDePasse: string): Promise<Session> {
    const { data, error } = await this.#client.auth.signInWithPassword({
      email: email.trim(),
      password: motDePasse,
    });
    if (error) {
      if (error.code === "invalid_credentials" || error.status === 400) throw new ErreurIdentifiants();
      throw error;
    }
    const session = versSession(data.session);
    if (!session) throw new Error("Connexion sans session");
    return session;
  }

  async seDeconnecter(): Promise<void> {
    const { error } = await this.#client.auth.signOut({ scope: "local" });
    if (error) throw error;
  }

  async lireReglages(): Promise<Reglages> {
    const { data, error } = await this.#client
      .from("reglages")
      .select(colonnesReglages)
      .maybeSingle<LigneReglages>();
    if (error) throw error;
    return data
      ? versReglages(data)
      : { ...reglagesParDefaut, delaisRappelJours: [...reglagesParDefaut.delaisRappelJours] };
  }

  async enregistrerReglages(modif: Partial<Reglages>): Promise<Reglages> {
    const session = await this.sessionCourante();
    if (!session) throw new Error("Session requise");
    const { data, error } = await this.#client
      .from("reglages")
      .upsert({ proprietaire: session.utilisateurId, ...versLigne(modif) }, { onConflict: "proprietaire" })
      .select(colonnesReglages)
      .single<LigneReglages>();
    if (error) throw error;
    return versReglages(data);
  }

  async derniereSauvegarde(): Promise<DerniereSauvegarde | null> {
    const { data, error } = await this.#client
      .from("journal_sauvegardes")
      .select("fait_le, statut")
      .eq("nature", "sauvegarde")
      .order("fait_le", { ascending: false })
      .limit(1)
      .maybeSingle<{ fait_le: string; statut: DerniereSauvegarde["statut"] }>();
    if (error) throw error;
    return data ? { faitLe: data.fait_le, statut: data.statut } : null;
  }

  async listerVendeurs(filtre: { archives: boolean }): Promise<Vendeur[]> {
    const requete = this.#client.from("vendeurs").select(colonnesVendeur);
    const { data, error } = await (filtre.archives
      ? requete.not("archive_le", "is", null)
      : requete.is("archive_le", null));
    if (error) throw error;
    return trierParNom((data as unknown as LigneVendeur[]).map(versVendeur));
  }

  async lireVendeur(id: string): Promise<Vendeur | null> {
    const { data, error } = await this.#client
      .from("vendeurs")
      .select(colonnesVendeur)
      .eq("id", id)
      .maybeSingle<LigneVendeur>();
    if (error) throw error;
    return data ? versVendeur(data) : null;
  }

  async enregistrerVendeur(v: VendeurSaisi & { id?: string }): Promise<Vendeur> {
    const { id, ...saisie } = v;
    const ligne = versLigneVendeur(saisie);
    const requete = id
      ? this.#client.from("vendeurs").update(ligne).eq("id", id)
      : this.#client.from("vendeurs").insert(ligne);
    const { data, error } = await requete.select(colonnesVendeur).single<LigneVendeur>();
    if (error) throw error;
    return versVendeur(data);
  }

  async archiverVendeur(id: string, archive: boolean): Promise<void> {
    await this.#archiver("vendeurs", id, archive);
  }

  async supprimerVendeur(id: string): Promise<void> {
    const { error } = await this.#client.from("vendeurs").delete().eq("id", id);
    if (error) throw estCleEtrangere(error) ? new ErreurVendeurUtilise() : error;
  }

  async listerTransporteurs(filtre: { archives: boolean }): Promise<Transporteur[]> {
    const requete = this.#client.from("transporteurs").select(colonnesTransporteur);
    const { data, error } = await (filtre.archives
      ? requete.not("archive_le", "is", null)
      : requete.is("archive_le", null));
    if (error) throw error;
    return trierParNom((data as unknown as LigneTransporteur[]).map(versTransporteur));
  }

  async lireTransporteur(id: string): Promise<Transporteur | null> {
    const { data, error } = await this.#client
      .from("transporteurs")
      .select(colonnesTransporteur)
      .eq("id", id)
      .maybeSingle<LigneTransporteur>();
    if (error) throw error;
    return data ? versTransporteur(data) : null;
  }

  async enregistrerTransporteur(t: TransporteurSaisi & { id?: string }): Promise<Transporteur> {
    const { id, ...saisie } = t;
    const ligne = {
      nom: saisie.nom,
      modele_url_suivi: saisie.modeleUrlSuivi,
      motif_numero: saisie.motifNumero,
      service_client: saisie.serviceClient,
      notes: saisie.notes,
    };
    const requete = id
      ? this.#client.from("transporteurs").update(ligne).eq("id", id)
      : this.#client.from("transporteurs").insert(ligne);
    const { data, error } = await requete.select(colonnesTransporteur).single<LigneTransporteur>();
    if (error) throw error;
    return versTransporteur(data);
  }

  async archiverTransporteur(id: string, archive: boolean): Promise<void> {
    await this.#archiver("transporteurs", id, archive);
  }

  async supprimerTransporteur(id: string): Promise<void> {
    const { error } = await this.#client.from("transporteurs").delete().eq("id", id);
    if (error) throw estCleEtrangere(error) ? new ErreurTransporteurUtilise() : error;
  }

  async listerCommandes(filtre: { archives: boolean }): Promise<Commande[]> {
    const requete = this.#requeteCommandes();
    const { data, error } = await (filtre.archives
      ? requete.not("archive_le", "is", null)
      : requete.is("archive_le", null));
    if (error) throw error;
    return (data as unknown as LigneCommande[]).map(versCommande);
  }

  async lireCommande(id: string): Promise<Commande | null> {
    const { data, error } = await this.#requeteCommandes().eq("id", id).maybeSingle<LigneCommande>();
    if (error) throw error;
    return data ? versCommande(data) : null;
  }

  async enregistrerCommande(c: CommandeSaisie & { id?: string | undefined }): Promise<Commande> {
    const { data, error } = await this.#client.rpc("enregistrer_commande", {
      donnees: versDonneesCommande(c),
    });
    if (error) throw error;
    const relue = await this.lireCommande(data as string);
    if (!relue) throw new Error("Commande enregistrée introuvable");
    return relue;
  }

  async marquerColisRecu(colisId: string, le: DateCalendaire): Promise<void> {
    const { error } = await this.#client.rpc("marquer_colis_recu", { colis_id: colisId, le });
    if (error) throw error;
  }

  async marquerArticle(
    articleId: string,
    statut: StatutArticle,
    dateReception: DateCalendaire | null,
  ): Promise<void> {
    const garde = statut === "recu" || statut === "conserve";
    const { error } = await this.#client
      .from("articles")
      .update({ statut, date_reception: garde ? dateReception : null })
      .eq("id", articleId);
    if (error) throw error;
  }

  async garderTout(commandeId: string): Promise<void> {
    // Les articles d'un retour non archivé restent « reçus » : ils sont déjà en cours de retour.
    const enRetour = await this.#client
      .from("retour_articles")
      .select("article_id, retours!inner(archive_le)")
      .eq("commande_id", commandeId)
      .is("retours.archive_le", null);
    if (enRetour.error) throw enRetour.error;
    let requete = this.#client
      .from("articles")
      .update({ statut: "conserve" })
      .eq("commande_id", commandeId)
      .eq("statut", "recu");
    const ids = enRetour.data.map((l) => l.article_id);
    if (ids.length > 0) requete = requete.not("id", "in", `(${ids.join(",")})`);
    const { error } = await requete;
    if (error) throw error;
  }

  async archiverCommande(id: string, archive: boolean): Promise<void> {
    await this.#archiver("commandes", id, archive);
  }

  async supprimerCommande(id: string): Promise<void> {
    const { error } = await this.#client.from("commandes").delete().eq("id", id);
    if (error) throw error;
  }

  #requeteCommandes() {
    return this.#client
      .from("commandes")
      .select(colonnesCommande)
      .order("date_commande", { ascending: false })
      .order("cree_le", { ascending: false })
      .order("position", { referencedTable: "colis" })
      .order("position", { referencedTable: "articles" })
      .order("cree_le", { referencedTable: "retours" });
  }

  async listerRetours(filtre: { archives: boolean }): Promise<Retour[]> {
    const requete = this.#client.from("retours").select(colonnesRetour).order("cree_le");
    const { data, error } = await (filtre.archives
      ? requete.not("archive_le", "is", null)
      : requete.is("archive_le", null));
    if (error) throw error;
    return (data as unknown as LigneRetour[]).map(versRetour);
  }

  async lireRetour(id: string): Promise<Retour | null> {
    const { data, error } = await this.#client
      .from("retours")
      .select(colonnesRetour)
      .eq("id", id)
      .maybeSingle<LigneRetour>();
    if (error) throw error;
    return data ? versRetour(data) : null;
  }

  async enregistrerRetour(r: RetourSaisi & { id?: string | undefined }): Promise<Retour> {
    const { data, error } = await this.#client.rpc("enregistrer_retour", { donnees: versDonneesRetour(r) });
    if (error) throw error;
    const relu = await this.lireRetour(data as string);
    if (!relu) throw new Error("Retour enregistré introuvable");
    return relu;
  }

  async marquerEtape(retourId: string, etape: EtapeRetour, le: DateCalendaire | null): Promise<void> {
    const modif: Record<string, string | null> = { [colonnesEtapes[etape]]: le };
    if (etape === "declareLe" && le === null) modif.envoye_le = null;
    if (etape === "envoyeLe" && le !== null) {
      const actuel = await this.lireRetour(retourId);
      if (actuel && actuel.declareLe === null) modif.declare_le = le;
    }
    const { error } = await this.#client.from("retours").update(modif).eq("id", retourId);
    if (error) throw error;
  }

  async archiverRetour(id: string, archive: boolean): Promise<void> {
    await this.#archiver("retours", id, archive);
  }

  async supprimerRetour(id: string): Promise<void> {
    const { error } = await this.#client.from("retours").delete().eq("id", id);
    if (error) throw error;
  }

  async #archiver(
    table: "vendeurs" | "transporteurs" | "commandes" | "retours",
    id: string,
    archive: boolean,
  ): Promise<void> {
    const { error } = await this.#client
      .from(table)
      .update({ archive_le: archive ? new Date().toISOString() : null })
      .eq("id", id);
    if (error) throw error;
  }
}

// --- Conversion entre les lignes de la base (snake_case) et les objets de l'application (camelCase).

interface LigneVendeur {
  id: string;
  nom: string;
  site_web: string | null;
  domaine: string | null;
  nature: Nature;
  delai_retour_jours: number | null;
  depart_delai: VendeurSaisi["departDelai"];
  droit_retractation_legal: boolean;
  retour_gratuit: boolean | null;
  cout_retour_centimes: number | null;
  modes_retour: VendeurSaisi["modesRetour"];
  delai_envoi_jours: number | null;
  delai_remboursement_jours: number | null;
  lien_portail_retour: string | null;
  service_client_email: string | null;
  service_client_telephone: string | null;
  service_client_page: string | null;
  transporteur_habituel_id: string | null;
  delais_rappel_jours: number[] | null;
  notes: string | null;
  politique_source_url: string | null;
  politique_verifiee_le: string | null;
  archive_le: string | null;
}

const colonnesVendeur =
  "id, nom, site_web, domaine, nature, delai_retour_jours, depart_delai, droit_retractation_legal, retour_gratuit, " +
  "cout_retour_centimes, modes_retour, delai_envoi_jours, delai_remboursement_jours, lien_portail_retour, " +
  "service_client_email, service_client_telephone, service_client_page, transporteur_habituel_id, " +
  "delais_rappel_jours, notes, politique_source_url, politique_verifiee_le, archive_le";

function versVendeur(l: LigneVendeur): Vendeur {
  return {
    id: l.id,
    nom: l.nom,
    siteWeb: l.site_web,
    domaine: l.domaine,
    nature: l.nature,
    delaiRetourJours: l.delai_retour_jours,
    departDelai: l.depart_delai,
    droitRetractationLegal: l.droit_retractation_legal,
    retourGratuit: l.retour_gratuit,
    coutRetourCentimes: l.cout_retour_centimes,
    modesRetour: l.modes_retour,
    delaiEnvoiJours: l.delai_envoi_jours,
    delaiRemboursementJours: l.delai_remboursement_jours,
    lienPortailRetour: l.lien_portail_retour,
    serviceClientEmail: l.service_client_email,
    serviceClientTelephone: l.service_client_telephone,
    serviceClientPage: l.service_client_page,
    transporteurHabituelId: l.transporteur_habituel_id,
    delaisRappelJours: l.delais_rappel_jours,
    notes: l.notes,
    politiqueSourceUrl: l.politique_source_url,
    // L'interface REST renvoie les colonnes « date » en texte « AAAA-MM-JJ » (H4).
    politiqueVerifieeLe: l.politique_verifiee_le as DateCalendaire | null,
    archiveLe: l.archive_le,
  };
}

function versLigneVendeur(v: VendeurSaisi): Omit<LigneVendeur, "id" | "archive_le"> {
  return {
    nom: v.nom,
    site_web: v.siteWeb,
    domaine: v.domaine,
    nature: v.nature,
    delai_retour_jours: v.delaiRetourJours,
    depart_delai: v.departDelai,
    droit_retractation_legal: v.droitRetractationLegal,
    retour_gratuit: v.retourGratuit,
    cout_retour_centimes: v.coutRetourCentimes,
    modes_retour: v.modesRetour,
    delai_envoi_jours: v.delaiEnvoiJours,
    delai_remboursement_jours: v.delaiRemboursementJours,
    lien_portail_retour: v.lienPortailRetour,
    service_client_email: v.serviceClientEmail,
    service_client_telephone: v.serviceClientTelephone,
    service_client_page: v.serviceClientPage,
    transporteur_habituel_id: v.transporteurHabituelId,
    delais_rappel_jours: v.delaisRappelJours,
    notes: v.notes,
    politique_source_url: v.politiqueSourceUrl,
    politique_verifiee_le: v.politiqueVerifieeLe,
  };
}

interface LigneTransporteur {
  id: string;
  nom: string;
  modele_url_suivi: string | null;
  motif_numero: string | null;
  service_client: string | null;
  notes: string | null;
  archive_le: string | null;
}

const colonnesTransporteur = "id, nom, modele_url_suivi, motif_numero, service_client, notes, archive_le";

function versTransporteur(l: LigneTransporteur): Transporteur {
  return {
    id: l.id,
    nom: l.nom,
    modeleUrlSuivi: l.modele_url_suivi,
    motifNumero: l.motif_numero,
    serviceClient: l.service_client,
    notes: l.notes,
    archiveLe: l.archive_le,
  };
}

interface LigneColis {
  id: string;
  transporteur_id: string | null;
  numero_suivi: string | null;
  code_postal: string | null;
  url_retrait: string | null;
  date_expedition: string | null;
  date_livraison_prevue: string | null;
  date_reception: string | null;
}

interface LigneArticle {
  id: string;
  colis_id: string | null;
  designation: string;
  reference: string | null;
  variante: string | null;
  quantite: number;
  prix_unitaire_centimes: number | null;
  statut: StatutArticle;
  date_reception: string | null;
  exclu_retractation: boolean;
}

interface LigneCommande {
  id: string;
  site_id: string;
  vendeur_id: string;
  numero: string | null;
  lien: string | null;
  date_commande: string;
  montant_total_centimes: number | null;
  frais_livraison_centimes: number | null;
  devise: string;
  date_limite_annoncee: string | null;
  notes: string | null;
  archive_le: string | null;
  colis: LigneColis[];
  articles: LigneArticle[];
  retours: LigneRetour[];
}

interface LigneRetour {
  id: string;
  commande_id: string;
  numero_retour: string | null;
  motif: string | null;
  mode_retour: RetourSaisi["modeRetour"];
  declare_le: string | null;
  envoye_le: string | null;
  email_remboursement_le: string | null;
  remboursement_verifie_le: string | null;
  transporteur_id: string | null;
  numero_suivi: string | null;
  url_etiquette: string | null;
  date_limite_envoi: string | null;
  montant_attendu_saisi_centimes: number | null;
  montant_annonce_centimes: number | null;
  montant_constate_centimes: number | null;
  notes: string | null;
  archive_le: string | null;
  retour_articles: { article_id: string; quantite: number }[];
}

const colonnesRetour =
  "id, commande_id, numero_retour, motif, mode_retour, declare_le, envoye_le, email_remboursement_le, " +
  "remboursement_verifie_le, transporteur_id, numero_suivi, url_etiquette, date_limite_envoi, " +
  "montant_attendu_saisi_centimes, montant_annonce_centimes, montant_constate_centimes, notes, archive_le, " +
  "retour_articles (article_id, quantite)";

const colonnesEtapes: Record<EtapeRetour, string> = {
  declareLe: "declare_le",
  envoyeLe: "envoye_le",
  emailRemboursementLe: "email_remboursement_le",
  remboursementVerifieLe: "remboursement_verifie_le",
};

const colonnesCommande =
  "id, site_id, vendeur_id, numero, lien, date_commande, montant_total_centimes, frais_livraison_centimes, devise, " +
  "date_limite_annoncee, notes, archive_le, " +
  "colis (id, transporteur_id, numero_suivi, code_postal, url_retrait, date_expedition, date_livraison_prevue, " +
  "date_reception), " +
  "articles (id, colis_id, designation, reference, variante, quantite, prix_unitaire_centimes, statut, " +
  "date_reception, exclu_retractation), " +
  `retours (${colonnesRetour})`;

// Les colonnes « date » arrivent en texte « AAAA-MM-JJ » (H4).
const jour = (d: string | null) => d as DateCalendaire | null;

function versCommande(l: LigneCommande): Commande {
  return {
    id: l.id,
    siteId: l.site_id,
    vendeurId: l.vendeur_id,
    numero: l.numero,
    lien: l.lien,
    dateCommande: l.date_commande as DateCalendaire,
    montantTotalCentimes: l.montant_total_centimes,
    fraisLivraisonCentimes: l.frais_livraison_centimes,
    devise: l.devise,
    dateLimiteAnnoncee: jour(l.date_limite_annoncee),
    notes: l.notes,
    archiveLe: l.archive_le,
    retours: l.retours.map(versRetour),
    colis: l.colis.map((k) => ({
      id: k.id,
      cle: k.id,
      transporteurId: k.transporteur_id,
      numeroSuivi: k.numero_suivi,
      codePostal: k.code_postal,
      urlRetrait: k.url_retrait,
      dateExpedition: jour(k.date_expedition),
      dateLivraisonPrevue: jour(k.date_livraison_prevue),
      dateReception: jour(k.date_reception),
    })),
    articles: l.articles.map((a) => ({
      id: a.id,
      colis: a.colis_id,
      designation: a.designation,
      reference: a.reference,
      variante: a.variante,
      quantite: a.quantite,
      prixUnitaireCentimes: a.prix_unitaire_centimes,
      statut: a.statut,
      dateReception: jour(a.date_reception),
      excluRetractation: a.exclu_retractation,
    })),
  };
}

function versRetour(l: LigneRetour): Retour {
  return {
    id: l.id,
    commandeId: l.commande_id,
    articles: l.retour_articles.map((a) => ({ articleId: a.article_id, quantite: a.quantite })),
    numeroRetour: l.numero_retour,
    motif: l.motif,
    modeRetour: l.mode_retour,
    declareLe: jour(l.declare_le),
    envoyeLe: jour(l.envoye_le),
    emailRemboursementLe: jour(l.email_remboursement_le),
    remboursementVerifieLe: jour(l.remboursement_verifie_le),
    transporteurId: l.transporteur_id,
    numeroSuivi: l.numero_suivi,
    urlEtiquette: l.url_etiquette,
    dateLimiteEnvoi: jour(l.date_limite_envoi),
    montantAttenduSaisiCentimes: l.montant_attendu_saisi_centimes,
    montantAnnonceCentimes: l.montant_annonce_centimes,
    montantConstateCentimes: l.montant_constate_centimes,
    notes: l.notes,
    archiveLe: l.archive_le,
  };
}

/** Données de enregistrer_retour (format décrit dans la migration 20261204000000_retours.sql). */
function versDonneesRetour(r: RetourSaisi & { id?: string | undefined }) {
  return {
    id: r.id ?? null,
    commande_id: r.commandeId,
    numero_retour: r.numeroRetour,
    motif: r.motif,
    mode_retour: r.modeRetour,
    declare_le: r.declareLe,
    envoye_le: r.envoyeLe,
    email_remboursement_le: r.emailRemboursementLe,
    remboursement_verifie_le: r.remboursementVerifieLe,
    transporteur_id: r.transporteurId,
    numero_suivi: r.numeroSuivi,
    url_etiquette: r.urlEtiquette,
    date_limite_envoi: r.dateLimiteEnvoi,
    montant_attendu_saisi_centimes: r.montantAttenduSaisiCentimes,
    montant_annonce_centimes: r.montantAnnonceCentimes,
    montant_constate_centimes: r.montantConstateCentimes,
    notes: r.notes,
    articles: r.articles.map((a) => ({ article_id: a.articleId, quantite: a.quantite })),
  };
}

/** Données de enregistrer_commande (format décrit dans la migration 20261203000000_commandes.sql). */
function versDonneesCommande(c: CommandeSaisie & { id?: string | undefined }) {
  return {
    id: c.id ?? null,
    site_id: c.siteId,
    vendeur_id: c.vendeurId,
    numero: c.numero,
    lien: c.lien,
    date_commande: c.dateCommande,
    montant_total_centimes: c.montantTotalCentimes,
    frais_livraison_centimes: c.fraisLivraisonCentimes,
    devise: c.devise,
    date_limite_annoncee: c.dateLimiteAnnoncee,
    notes: c.notes,
    colis: c.colis.map((k) => ({
      id: k.id,
      cle: k.cle,
      transporteur_id: k.transporteurId,
      numero_suivi: k.numeroSuivi,
      code_postal: k.codePostal,
      url_retrait: k.urlRetrait,
      date_expedition: k.dateExpedition,
      date_livraison_prevue: k.dateLivraisonPrevue,
      date_reception: k.dateReception,
    })),
    articles: c.articles.map((a) => ({
      id: a.id,
      colis: a.colis,
      designation: a.designation,
      reference: a.reference,
      variante: a.variante,
      quantite: a.quantite,
      prix_unitaire_centimes: a.prixUnitaireCentimes,
      statut: a.statut,
      date_reception: a.dateReception,
      exclu_retractation: a.excluRetractation,
    })),
  };
}

function trierParNom<T extends { nom: string }>(liste: T[]): T[] {
  return liste.sort((a, b) => normaliserNom(a.nom).localeCompare(normaliserNom(b.nom), "fr"));
}

/** Violation de clé étrangère : la ligne est encore utilisée ailleurs. */
function estCleEtrangere(erreur: PostgrestError): boolean {
  return erreur.code === "23503";
}

function versSession(session: SessionSupabase | null): Session | null {
  if (!session) return null;
  return { utilisateurId: session.user.id, email: session.user.email ?? "" };
}

function versReglages(ligne: LigneReglages): Reglages {
  return {
    delaisRappelJours: ligne.delais_rappel_jours,
    margeRemboursementJours: ligne.marge_remboursement_jours,
    delaiVerificationJours: ligne.delai_verification_jours,
    codePostal: ligne.code_postal,
  };
}

function versLigne(modif: Partial<Reglages>): Partial<LigneReglages> {
  const ligne: Partial<LigneReglages> = {};
  if (modif.delaisRappelJours !== undefined) ligne.delais_rappel_jours = modif.delaisRappelJours;
  if (modif.margeRemboursementJours !== undefined)
    ligne.marge_remboursement_jours = modif.margeRemboursementJours;
  if (modif.delaiVerificationJours !== undefined)
    ligne.delai_verification_jours = modif.delaiVerificationJours;
  if (modif.codePostal !== undefined) ligne.code_postal = modif.codePostal;
  return ligne;
}
