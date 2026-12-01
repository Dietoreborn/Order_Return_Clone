import type { DerniereSauvegarde } from "@/donnees/depot";

const quaranteHuitHeures = 48 * 60 * 60 * 1000;

const formatParis = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function partiesParis(instant: number) {
  const p = Object.fromEntries(formatParis.formatToParts(instant).map((x) => [x.type, x.value]));
  return {
    jour: `${p.year}-${p.month}-${p.day}`,
    date: `${p.day}/${p.month}/${p.year}`,
    heure: `${p.hour}:${p.minute}`,
  };
}

function veille(jour: string): string {
  const [annee, mois, quantieme] = jour.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(annee, mois - 1, quantieme - 1)).toISOString().slice(0, 10);
}

/**
 * Résumé de la dernière sauvegarde, à l'heure de Paris : « aujourd'hui à 04:17 », « hier à 04:17 »,
 * « le 14/12/2026 à 04:17 ». En retard sans copie, après un échec, ou au-delà de 48 heures.
 */
export function resumerSauvegarde(
  derniere: DerniereSauvegarde | null,
  maintenant: number,
): { texte: string; enRetard: boolean } {
  if (!derniere) return { texte: "Dernière sauvegarde : aucune pour l'instant", enRetard: true };

  const faitLe = Date.parse(derniere.faitLe);
  const copie = partiesParis(faitLe);
  const aujourdhui = partiesParis(maintenant).jour;
  const quand =
    copie.jour === aujourdhui
      ? `aujourd'hui à ${copie.heure}`
      : copie.jour === veille(aujourdhui)
        ? `hier à ${copie.heure}`
        : `le ${copie.date} à ${copie.heure}`;

  if (derniere.statut === "echouee")
    return { texte: `Dernière sauvegarde échouée : ${quand}`, enRetard: true };
  return { texte: `Dernière sauvegarde : ${quand}`, enRetard: maintenant - faitLe > quaranteHuitHeures };
}
