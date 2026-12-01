// Rapprochement des noms d'un JSON d'import avec les fiches enregistrées (plan, section 6.6).
import { numeroReconnu } from "@/domaine/liens";
import { normaliserDomaine, normaliserNom } from "@/domaine/normalisation";
import type { FormulaireArticle, FormulaireColis, FormulaireCommande } from "@/schemas/commande";

interface VendeurConnu {
  nom: string;
  domaine: string | null;
  archiveLe: string | null;
}
interface TransporteurConnu {
  nom: string;
  motifNumero: string | null;
}

export type RapprochementVendeur<V> =
  | { trouve: V; par: "domaine" | "nom"; archive: boolean }
  | { inconnu: { nom: string; domaine: string | null } };

export type RapprochementTransporteur<T> =
  { trouve: T; par: "nom" | "motif" } | { inconnu: { nom: string } } | { aucun: true };

/** Domaine d'abord, puis nom ; les vendeurs actifs avant les archivés. */
export function rapprocherVendeur<V extends VendeurConnu>(
  nom: string | null,
  domaine: string | null,
  vendeurs: readonly V[],
): RapprochementVendeur<V> {
  const ordre = [...vendeurs.filter((v) => !v.archiveLe), ...vendeurs.filter((v) => v.archiveLe)];
  const d = domaine ? normaliserDomaine(domaine) : "";
  const n = nom ? normaliserNom(nom) : "";
  const parDomaine = d ? ordre.find((v) => v.domaine && normaliserDomaine(v.domaine) === d) : undefined;
  if (parDomaine) return { trouve: parDomaine, par: "domaine", archive: Boolean(parDomaine.archiveLe) };
  const parNom = n ? ordre.find((v) => normaliserNom(v.nom) === n) : undefined;
  if (parNom) return { trouve: parNom, par: "nom", archive: Boolean(parNom.archiveLe) };
  return { inconnu: { nom: nom ?? "", domaine: d || null } };
}

/** Nom d'abord, puis premier motif qui reconnaît le numéro de suivi. */
export function rapprocherTransporteur<T extends TransporteurConnu>(
  nom: string | null,
  numeroSuivi: string | null,
  transporteurs: readonly T[],
): RapprochementTransporteur<T> {
  const n = nom ? normaliserNom(nom) : "";
  const parNom = n ? transporteurs.find((t) => normaliserNom(t.nom) === n) : undefined;
  if (parNom) return { trouve: parNom, par: "nom" };
  const parMotif = numeroSuivi
    ? transporteurs.find((t) => numeroReconnu(t.motifNumero, numeroSuivi))
    : undefined;
  if (parMotif) return { trouve: parMotif, par: "motif" };
  return nom ? { inconnu: { nom } } : { aucun: true };
}

const vide = (v: unknown) => v === null || v === undefined || v === "";
const egal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Champs indiqués par l'import qui diffèrent de la valeur actuelle ; un champ vide ne propose jamais d'effacer. */
export function apercuDesChangements<T extends object>(
  actuel: T,
  importe: Partial<T>,
): { champ: keyof T & string; avant: unknown; apres: unknown }[] {
  return (Object.keys(importe) as (keyof T & string)[])
    .filter((c) => !vide(importe[c]) && !egal(importe[c], actuel[c]))
    .map((c) => ({ champ: c, avant: actuel[c], apres: importe[c] }));
}

// --- Lot 4 : articles d'un retour, commande d'un retour, colis d'une commande, fusion en modification (D5). ---

const norme = (t: string | null | undefined) => (t ? normaliserNom(t) : "");

interface ArticleConnu {
  id: string;
  designation: string;
  reference: string | null;
}

export interface RapprochementArticle<A> {
  article: A | null;
  par: "reference" | "designation" | "inclusion" | null;
}

/**
 * Articles d'un retour : référence normalisée, puis désignation normalisée, puis inclusion d'une désignation dans
 * l'autre si un seul article correspond. Un article de la commande ne sert qu'une fois.
 */
export function rapprocherArticles<A extends ArticleConnu>(
  importes: readonly { designation?: string | undefined; reference?: string | undefined }[],
  articles: readonly A[],
): RapprochementArticle<A>[] {
  const pris = new Set<string>();
  return importes.map((i) => {
    const libres = articles.filter((a) => !pris.has(a.id));
    const ref = norme(i.reference);
    const des = norme(i.designation);
    let trouve: RapprochementArticle<A> = { article: null, par: null };
    const parRef = ref ? libres.find((a) => norme(a.reference) === ref) : undefined;
    const parDes = des ? libres.find((a) => norme(a.designation) === des) : undefined;
    const inclus = des
      ? libres.filter((a) => {
          const d = norme(a.designation);
          return d.includes(des) || des.includes(d);
        })
      : [];
    if (parRef) trouve = { article: parRef, par: "reference" };
    else if (parDes) trouve = { article: parDes, par: "designation" };
    else if (inclus.length === 1) trouve = { article: inclus[0]!, par: "inclusion" };
    if (trouve.article) pris.add(trouve.article.id);
    return trouve;
  });
}

interface CommandeConnue {
  id: string;
  numero: string | null;
  siteId: string;
  vendeurId: string;
  archiveLe: string | null;
}

/** Commande d'un retour créé depuis « Ajouter » : numéro normalisé égal, du même vendeur s'il est nommé ; une seule. */
export function rapprocherCommande<C extends CommandeConnue, V extends VendeurConnu & { id: string }>(
  numero: string | null,
  vendeur: string | null,
  commandes: readonly C[],
  vendeurs: readonly V[],
): C | null {
  const n = norme(numero);
  if (!n) return null;
  let candidates = commandes.filter((c) => !c.archiveLe && norme(c.numero) === n);
  if (vendeur) {
    const v = rapprocherVendeur(vendeur, null, vendeurs);
    candidates = "trouve" in v ? candidates.filter((c) => [c.siteId, c.vendeurId].includes(v.trouve.id)) : [];
  }
  return candidates.length === 1 ? candidates[0]! : null;
}

/** Articles d'un colis importé : chaque entrée désigne un article par sa référence, à défaut par sa désignation exacte. */
export function articlesDuColis(
  entrees: readonly string[],
  articles: readonly { designation: string; reference?: string | undefined }[],
): { indices: number[]; inconnus: string[] } {
  const indices: number[] = [];
  const inconnus: string[] = [];
  for (const e of entrees) {
    const n = norme(e);
    let i = articles.findIndex((a) => n && norme(a.reference) === n);
    if (i < 0) i = articles.findIndex((a) => norme(a.designation) === n);
    if (i < 0) inconnus.push(e);
    else if (!indices.includes(i)) indices.push(i);
  }
  return { indices, inconnus };
}

type Entete = Pick<
  FormulaireCommande,
  | "siteId"
  | "vendeurId"
  | "numero"
  | "lien"
  | "dateCommande"
  | "montantTotal"
  | "fraisLivraison"
  | "devise"
  | "dateLimiteAnnoncee"
  | "notes"
>;

/** Ce que l'import propose, déjà rapproché (identifiants de vendeurs et de transporteurs ; colis désignés par clé). */
export interface CommandeProposee {
  entete: Partial<Entete>;
  colis: FormulaireColis[];
  articles: FormulaireArticle[];
}

export interface ChangementCommande {
  libelle: string;
  avant: string;
  apres: string;
}

const libellesEntete: Record<keyof Entete, string> = {
  siteId: "Site",
  vendeurId: "Vendeur",
  numero: "Numéro de commande",
  lien: "Lien de la commande",
  dateCommande: "Date de commande",
  montantTotal: "Total",
  fraisLivraison: "Frais de livraison",
  devise: "Devise",
  dateLimiteAnnoncee: "Date limite annoncée",
  notes: "Notes",
};
const champsColis = {
  transporteurId: "Transporteur",
  urlRetrait: "Code de retrait",
  dateExpedition: "Expédié le",
  dateLivraisonPrevue: "Livraison prévue",
  dateReception: "Reçu le",
} as const;
const champsArticle = {
  reference: "Référence",
  variante: "Variante",
  prixUnitaire: "Prix unitaire",
} as const;

/**
 * Fusion d'une commande importée dans le formulaire (D5 du lot 4) : l'en-tête prend les valeurs non vides ; un article
 * reconnu (référence, puis désignation exacte) et un colis reconnu (numéro de suivi) ne sont que complétés ; les autres
 * s'ajoutent. Rien n'est supprimé ni remplacé. La ligne d'article vide d'un formulaire neuf disparaît. `nom` traduit
 * un identifiant de vendeur ou de transporteur pour l'aperçu.
 */
export function fusionnerCommande(
  actuel: FormulaireCommande,
  proposee: CommandeProposee,
  nom: (id: string) => string = (id) => id,
): { valeurs: FormulaireCommande; changements: ChangementCommande[] } {
  const changements: ChangementCommande[] = [];
  const valeurs: FormulaireCommande = structuredClone(actuel);
  valeurs.articles = valeurs.articles.filter((a) => a.id || a.designation.trim());

  for (const champ of Object.keys(libellesEntete) as (keyof Entete)[]) {
    const v = proposee.entete[champ];
    if (v === undefined || v === "" || v === valeurs[champ]) continue;
    const id = champ === "siteId" || champ === "vendeurId";
    changements.push({
      libelle: libellesEntete[champ],
      avant: id && valeurs[champ] ? nom(valeurs[champ]) : valeurs[champ],
      apres: id ? nom(v) : v,
    });
    valeurs[champ] = v;
  }

  // Colis : reconnu par son numéro de suivi, sinon ajouté (clé rendue unique).
  const cles = new Map<string, string>();
  const nomColis = (k: FormulaireColis) => k.numeroSuivi || nom(k.transporteurId) || "sans numéro";
  for (const k of proposee.colis) {
    const existant = k.numeroSuivi
      ? valeurs.colis.find((x) => x.numeroSuivi && norme(x.numeroSuivi) === norme(k.numeroSuivi))
      : undefined;
    if (existant) {
      cles.set(k.cle, existant.cle);
      for (const [champ, libelle] of Object.entries(champsColis) as [keyof typeof champsColis, string][]) {
        if (!k[champ] || existant[champ]) continue;
        existant[champ] = k[champ];
        changements.push({
          libelle: `Colis ${nomColis(existant)} — ${libelle}`,
          avant: "",
          apres: champ === "transporteurId" ? nom(k[champ]) : k[champ],
        });
      }
    } else {
      let cle = k.cle;
      while (valeurs.colis.some((x) => x.cle === cle)) cle = `${cle}-b`;
      cles.set(k.cle, cle);
      valeurs.colis.push({ ...k, id: "", cle });
      changements.push({ libelle: "Colis ajouté", avant: "", apres: nomColis(k) });
    }
  }
  const colisDe = (cle: string) => valeurs.colis.find((x) => x.cle === cle);

  // Articles : complétés s'ils sont reconnus, sinon ajoutés.
  const reconnus = rapprocherArticles(
    proposee.articles.map((a) => ({ designation: a.designation, reference: a.reference || undefined })),
    valeurs.articles
      .filter((a) => a.id || a.designation)
      .map((a, i) => ({
        id: a.id || `nouveau-${i}`,
        designation: a.designation,
        reference: a.reference || null,
        a,
      })),
  );
  proposee.articles.forEach((p, i) => {
    const cleColis = p.colis ? (cles.get(p.colis) ?? "") : "";
    const r = reconnus[i]!;
    const existant = r.par === "reference" || r.par === "designation" ? r.article!.a : null;
    if (!existant) {
      valeurs.articles.push({ ...p, id: "", colis: cleColis });
      changements.push({ libelle: "Article ajouté", avant: "", apres: `${p.designation} × ${p.quantite}` });
      return;
    }
    for (const [champ, libelle] of Object.entries(champsArticle) as [keyof typeof champsArticle, string][]) {
      if (!p[champ] || existant[champ]) continue;
      existant[champ] = p[champ];
      changements.push({ libelle: `${existant.designation} — ${libelle}`, avant: "", apres: p[champ] });
    }
    if (cleColis && !existant.colis) {
      existant.colis = cleColis;
      changements.push({
        libelle: `${existant.designation} — Colis`,
        avant: "",
        apres: nomColis(colisDe(cleColis)!),
      });
    }
  });

  // Un colis livré (D4) rend reçus ses articles encore attendus, à sa date.
  for (const a of valeurs.articles) {
    const k = a.colis ? colisDe(a.colis) : undefined;
    if (k?.dateReception && a.statut === "attendu") {
      a.statut = "recu";
      a.dateReception = k.dateReception;
      if (a.id)
        changements.push({ libelle: `${a.designation} — Reçu le`, avant: "", apres: k.dateReception });
    }
  }
  return { valeurs, changements };
}

/** Valeurs à plat d'un formulaire (« articles.0.designation »). */
function aPlat(o: unknown, prefixe = ""): Map<string, unknown> {
  const m = new Map<string, unknown>();
  if (Array.isArray(o)) o.forEach((v, i) => aPlat(v, `${prefixe}${i}.`).forEach((x, k) => m.set(k, x)));
  else if (o && typeof o === "object")
    for (const [k, v] of Object.entries(o)) aPlat(v, `${prefixe}${k}.`).forEach((x, c) => m.set(c, x));
  else m.set(prefixe.slice(0, -1), o);
  return m;
}

/**
 * Noms des champs du formulaire remplis ou changés par l'import (« numero », « articles.0.prixUnitaire ») : ceux qui
 * portent la mention « Pré-rempli par l'IA ». Les champs techniques (`ignores`) ne sont pas marqués.
 */
export function champsModifies(avant: object, apres: object, ignores: RegExp = /\.(cle|id)$/): string[] {
  const a = aPlat(avant);
  return [...aPlat(apres)]
    .filter(([k, v]) => v !== "" && v !== false && a.get(k) !== v && !ignores.test(k))
    .map(([k]) => k);
}
