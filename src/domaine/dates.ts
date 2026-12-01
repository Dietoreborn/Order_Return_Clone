// Dates civiles « AAAA-MM-JJ » en arithmétique entière (plan, section 4.2). Seul aujourdhuiAParis lit un instant ;
// ESLint interdit new Date( et Date.parse( partout ailleurs dans src/domaine.
import type { DateCalendaire } from "./types";

export class ErreurDate extends Error {
  constructor(texte: string) {
    super(`Date invalide : « ${texte} » (format attendu AAAA-MM-JJ)`);
    this.name = "ErreurDate";
  }
}

const formatDate = /^(\d{4})-(\d{2})-(\d{2})$/;

function estBissextile(annee: number): boolean {
  return (annee % 4 === 0 && annee % 100 !== 0) || annee % 400 === 0;
}

function joursDansLeMois(annee: number, mois: number): number {
  return [31, estBissextile(annee) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mois - 1] ?? 0;
}

function composer(annee: number, mois: number, jour: number): DateCalendaire {
  const deux = (n: number) => String(n).padStart(2, "0");
  return `${String(annee).padStart(4, "0")}-${deux(mois)}-${deux(jour)}` as DateCalendaire;
}

function decomposer(d: DateCalendaire): [number, number, number] {
  return [Number(d.slice(0, 4)), Number(d.slice(5, 7)), Number(d.slice(8, 10))];
}

/** Lit une date « AAAA-MM-JJ » existante au calendrier grégorien ; lève ErreurDate sinon. */
export function lireDate(texte: string): DateCalendaire {
  const morceaux = formatDate.exec(texte);
  if (!morceaux) throw new ErreurDate(texte);
  const [annee, mois, jour] = [Number(morceaux[1]), Number(morceaux[2]), Number(morceaux[3])];
  if (mois < 1 || mois > 12 || jour < 1 || jour > joursDansLeMois(annee, mois)) throw new ErreurDate(texte);
  return composer(annee, mois, jour);
}

// « days from civil » et « civil from days » de Howard Hinnant : numéro de jour depuis le 1970-01-01.
function versNumeroDeJour(d: DateCalendaire): number {
  const [a, m, j] = decomposer(d);
  const annee = m <= 2 ? a - 1 : a;
  const ere = Math.floor(annee / 400);
  const anneeDeLEre = annee - ere * 400;
  const jourDeLAnnee = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + j - 1;
  const jourDeLEre =
    anneeDeLEre * 365 + Math.floor(anneeDeLEre / 4) - Math.floor(anneeDeLEre / 100) + jourDeLAnnee;
  return ere * 146097 + jourDeLEre - 719468;
}

function versDate(numero: number): DateCalendaire {
  const z = numero + 719468;
  const ere = Math.floor(z / 146097);
  const jourDeLEre = z - ere * 146097;
  const anneeDeLEre = Math.floor(
    (jourDeLEre -
      Math.floor(jourDeLEre / 1460) +
      Math.floor(jourDeLEre / 36524) -
      Math.floor(jourDeLEre / 146096)) /
      365,
  );
  const jourDeLAnnee =
    jourDeLEre - (365 * anneeDeLEre + Math.floor(anneeDeLEre / 4) - Math.floor(anneeDeLEre / 100));
  const mp = Math.floor((5 * jourDeLAnnee + 2) / 153);
  const jour = jourDeLAnnee - Math.floor((153 * mp + 2) / 5) + 1;
  const mois = mp < 10 ? mp + 3 : mp - 9;
  return composer(anneeDeLEre + ere * 400 + (mois <= 2 ? 1 : 0), mois, jour);
}

export function ajouterJours(d: DateCalendaire, n: number): DateCalendaire {
  return versDate(versNumeroDeJour(d) + n);
}

/** Nombre de jours de `de` à `a` (a − de), négatif si `a` est avant `de`. */
export function ecartEnJours(de: DateCalendaire, a: DateCalendaire): number {
  return versNumeroDeJour(a) - versNumeroDeJour(de);
}

/** 1 = lundi … 7 = dimanche. Le 1970-01-01 était un jeudi. */
export function jourDeLaSemaine(d: DateCalendaire): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  return (((((versNumeroDeJour(d) + 3) % 7) + 7) % 7) + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
}

// Le format « AAAA-MM-JJ » se compare dans l'ordre alphabétique comme dans l'ordre chronologique.
export function plusTardive(...dates: (DateCalendaire | null)[]): DateCalendaire | null {
  return dates.reduce<DateCalendaire | null>(
    (max, x) => (x !== null && (max === null || x > max) ? x : max),
    null,
  );
}

export function plusProche(...dates: (DateCalendaire | null)[]): DateCalendaire | null {
  return dates.reduce<DateCalendaire | null>(
    (min, x) => (x !== null && (min === null || x < min) ? x : min),
    null,
  );
}

const formatParis = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Date civile à Paris d'un instant. Seule fonction du module qui lit un instant. */
export function aujourdhuiAParis(instant: Date): DateCalendaire {
  const p = Object.fromEntries(formatParis.formatToParts(instant).map((x) => [x.type, x.value]));
  return lireDate(`${p.year}-${p.month}-${p.day}`);
}

const joursAbreges = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];
const joursLongs = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const moisLongs = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

/** « 08/12/2026 » | « mar. 08/12/2026 » | « mardi 8 décembre 2026 » (« 1er » le premier du mois). */
export function formaterDate(d: DateCalendaire, style: "court" | "avecJour" | "long"): string {
  const [annee, mois, jour] = decomposer(d);
  const court = `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
  const rang = jourDeLaSemaine(d) - 1;
  if (style === "court") return court;
  if (style === "avecJour") return `${joursAbreges[rang]} ${court}`;
  return `${joursLongs[rang]} ${jour === 1 ? "1er" : jour} ${moisLongs[mois - 1]} ${annee}`;
}
