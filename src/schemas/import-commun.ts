// Champs d'un JSON d'import par IA (plan, 6.3 et 6.5). Chaque champ porte son libellé, celui du formulaire, pour que
// le message dise où est l'erreur. Une valeur nulle ou absente donne `undefined` : elle ne remplit ni n'efface rien.
import { z } from "zod";
import { lireDate } from "@/domaine/dates";
import { versCentimes } from "@/domaine/montants";
import { versEuros } from "./commun";

const absent = (v: unknown): v is null | undefined => v === null || v === undefined;

const erreur = Symbol("erreur");
type Lu<T> = T | { [erreur]: string };
const estValeur = <T>(r: Lu<T>): r is T => !(typeof r === "object" && r !== null && erreur in r);

function lecture<T>(libelle: string, lire: (v: unknown) => Lu<T>) {
  return z
    .unknown()
    .transform((v, ctx): T | undefined => {
      if (absent(v)) return undefined;
      const r = lire(v);
      if (!estValeur(r)) {
        ctx.addIssue({ code: "custom", message: `${libelle} : ${r[erreur]}` });
        return z.NEVER;
      }
      return r;
    })
    .optional();
}
const echec = (message: string) => ({ [erreur]: message });

/**
 * Une valeur faite d'un seul lien Markdown (« [https://a.fr](https://a.fr) ») ou d'une adresse entre chevrons
 * (« <https://a.fr> ») se réduit à l'adresse : c'est ce que donnent certaines interfaces d'IA quand on copie leur réponse.
 */
function sansLienMarkdown(t: string): string {
  return /^\[[^\]]*\]\((\S+)\)$/.exec(t)?.[1] ?? /^<(\S+)>$/.exec(t)?.[1] ?? t;
}

/** Texte ; vide → absent, ou « obligatoire ». */
export function texteImport(libelle: string, options: { obligatoire?: boolean } = {}) {
  return z
    .unknown()
    .transform((v, ctx): string | undefined => {
      const t = typeof v === "string" ? sansLienMarkdown(v.trim()) : v;
      if (absent(t) || t === "") {
        if (!options.obligatoire) return undefined;
        ctx.addIssue({ code: "custom", message: `${libelle} : obligatoire` });
        return z.NEVER;
      }
      if (typeof t !== "string") {
        ctx.addIssue({ code: "custom", message: `${libelle} : texte attendu` });
        return z.NEVER;
      }
      return t;
    })
    .optional();
}

/** Adresse web, https:// ou http:// (liens Markdown réduits). */
export const adresseImport = (libelle: string) =>
  lecture(libelle, (v) => {
    const t = typeof v === "string" ? sansLienMarkdown(v.trim()) : "";
    return /^https?:\/\/\S+$/i.test(t) ? t : echec("adresse attendue, commençant par https:// ou http://");
  });

/** Code de devise ISO à trois lettres (« eur » accepté, mis en majuscules). */
export const deviseImport = (libelle: string) =>
  lecture(libelle, (v) => {
    const t = typeof v === "string" ? v.trim().toUpperCase() : "";
    return /^[A-Z]{3}$/.test(t) ? t : echec("code à trois lettres attendu, par exemple EUR");
  });

/** Quantité entière > 0 → texte du champ (« 2 »). */
export const quantiteImport = (libelle: string) =>
  lecture(libelle, (v) => {
    const t = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim() : "";
    return /^\d+$/.test(t) && Number(t) > 0 ? t : echec("nombre entier supérieur à 0 attendu");
  });

/**
 * Liste d'éléments lus un à un, chacun avec son schéma (libellés numérotés : « Article 2 — … »). Nulle ou absente :
 * liste vide. Les erreurs de tous les éléments sont remontées.
 */
export function listeImport<T>(
  libelle: string,
  element: (n: number) => z.ZodType<T>,
  options: { auMoinsUn?: string } = {},
) {
  return z.unknown().transform((v, ctx): T[] => {
    if (absent(v)) v = [];
    if (!Array.isArray(v)) {
      ctx.addIssue({ code: "custom", message: `${libelle} : liste attendue` });
      return z.NEVER;
    }
    if (v.length === 0 && options.auMoinsUn) {
      ctx.addIssue({ code: "custom", message: `${libelle} : ${options.auMoinsUn}` });
      return z.NEVER;
    }
    const lus: T[] = [];
    let enErreur = false;
    v.forEach((x, i) => {
      const r = element(i + 1).safeParse(x);
      if (r.success) lus.push(r.data);
      else {
        enErreur = true;
        for (const m of messages(r.error)) ctx.addIssue({ code: "custom", message: m });
      }
    });
    return enErreur ? z.NEVER : lus;
  });
}

/** Champ obligatoire : nul, absent ou vide → « {libelle} : obligatoire », puis la lecture du champ. */
export const obligatoireImport = <T>(libelle: string, champ: z.ZodType<T>) =>
  z
    .unknown()
    .superRefine((v, ctx) => {
      if (absent(v) || (typeof v === "string" && v.trim() === ""))
        ctx.addIssue({ code: "custom", message: `${libelle} : obligatoire` });
    })
    .pipe(champ);

/** Nombre de jours entier ≥ 0 → texte du champ (« 14 »). */
export const joursImport = (libelle: string) =>
  lecture(libelle, (v) => {
    const t = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim() : "";
    return /^\d+$/.test(t) ? t : echec("nombre entier de jours attendu, par exemple 14");
  });

/** Montant en euros, avec un point → texte du champ (« 4,90 »). */
export const montantImport = (libelle: string) =>
  lecture(libelle, (v) => {
    const t = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim() : "";
    if (/^\d+,\d+$/.test(t)) return echec("nombre attendu avec un point, par exemple 24.90");
    if (!/^\d+(\.\d+)?$/.test(t)) return echec("nombre attendu, par exemple 24.90");
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return echec("deux décimales au plus, par exemple 24.90");
    return versEuros(versCentimes(Number(t)));
  });

/** Date AAAA-MM-JJ valide. */
export const dateImport = (libelle: string) =>
  lecture(libelle, (v) => {
    try {
      if (typeof v === "string") return lireDate(v.trim()) as string;
    } catch {
      // message ci-dessous
    }
    return echec("date attendue au format AAAA-MM-JJ, par exemple 2026-12-17");
  });

export const booleenImport = (libelle: string) =>
  lecture(libelle, (v) => (typeof v === "boolean" ? v : echec("true ou false attendu")));

const inconnue = (v: unknown, valeurs: readonly string[]) =>
  echec(
    `valeur inconnue « ${typeof v === "string" ? v : JSON.stringify(v)} » ; valeurs possibles : ${valeurs.join(", ")}`,
  );

export const choixImport = <T extends string>(libelle: string, valeurs: readonly T[]) =>
  lecture(libelle, (v) => ((valeurs as readonly unknown[]).includes(v) ? (v as T) : inconnue(v, valeurs)));

/** Liste de valeurs ; une liste vide vaut « rien d'indiqué ». */
export const choixMultiplesImport = <T extends string>(libelle: string, valeurs: readonly T[]) =>
  lecture(libelle, (v): Lu<T[] | undefined> => {
    if (!Array.isArray(v)) return echec("liste attendue");
    const hors = v.find((x) => !(valeurs as readonly unknown[]).includes(x));
    if (hors !== undefined) return inconnue(hors, valeurs);
    return v.length ? [...new Set(v as T[])] : undefined;
  });

/** Bloc imbriqué (« politique », « liens ») ; nul ou absent → bloc vide. */
export const blocImport = <S extends z.ZodRawShape>(libelle: string, forme: S) =>
  z
    .unknown()
    .transform((v) => (absent(v) ? {} : v))
    .pipe(z.object(forme, { error: `${libelle} : objet attendu` }))
    .prefault(null);

/** Messages des erreurs d'un safeParse, dans l'ordre, sans doublon. */
export const messages = (e: z.ZodError): string[] => [...new Set(e.issues.map((i) => i.message))];
