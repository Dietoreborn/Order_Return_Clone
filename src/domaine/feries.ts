// Les onze jours fériés nationaux de France métropolitaine (H5) et le report au premier jour ouvrable (plan, 4.2).
import { ajouterJours, jourDeLaSemaine, lireDate } from "./dates";
import type { DateCalendaire } from "./types";

/** Dimanche de Pâques grégorien : algorithme anonyme (Meeus, Jones et Butcher). */
export function dimancheDePaques(annee: number): DateCalendaire {
  const a = annee % 19;
  const b = Math.floor(annee / 100);
  const c = annee % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31);
  const jour = ((h + l - 7 * m + 114) % 31) + 1;
  return lireDate(`${annee}-${String(mois).padStart(2, "0")}-${String(jour).padStart(2, "0")}`);
}

const cache = new Map<number, ReadonlyMap<DateCalendaire, string>>();

/** Jours fériés de l'année, dans l'ordre du calendrier, avec leur nom. */
export function joursFeries(annee: number): ReadonlyMap<DateCalendaire, string> {
  const connu = cache.get(annee);
  if (connu) return connu;
  const paques = dimancheDePaques(annee);
  const fixe = (mmjj: string) => lireDate(`${annee}-${mmjj}`);
  const feries = new Map<DateCalendaire, string>([
    [fixe("01-01"), "jour de l'an"],
    [ajouterJours(paques, 1), "lundi de Pâques"],
    [fixe("05-01"), "fête du Travail"],
    [fixe("05-08"), "Victoire 1945"],
    [ajouterJours(paques, 39), "Ascension"],
    [ajouterJours(paques, 50), "lundi de Pentecôte"],
    [fixe("07-14"), "fête nationale"],
    [fixe("08-15"), "Assomption"],
    [fixe("11-01"), "Toussaint"],
    [fixe("11-11"), "Armistice"],
    [fixe("12-25"), "Noël"],
  ]);
  const triee = new Map([...feries].sort(([x], [y]) => (x < y ? -1 : 1)));
  cache.set(annee, triee);
  return triee;
}

function ferie(d: DateCalendaire): string | undefined {
  return joursFeries(Number(d.slice(0, 4))).get(d);
}

export function estJourOuvrable(d: DateCalendaire): boolean {
  return jourDeLaSemaine(d) <= 5 && ferie(d) === undefined;
}

/**
 * Premier jour qui n'est ni samedi, ni dimanche, ni férié, à partir de `d` inclus. Le motif dit pourquoi :
 * null sans report, « week-end », « jour férié (Noël) », « jour férié (Noël) puis week-end »…
 */
export function reporterAuJourOuvrable(d: DateCalendaire): { date: DateCalendaire; motif: string | null } {
  const raisons: string[] = [];
  let date = d;
  while (!estJourOuvrable(date)) {
    const nom = ferie(date);
    const raison = nom ? `jour férié (${nom})` : "week-end";
    if (raisons.at(-1) !== raison) raisons.push(raison);
    date = ajouterJours(date, 1);
  }
  return { date, motif: raisons.length ? raisons.join(" puis ") : null };
}
