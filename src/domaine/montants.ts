// Montants en centimes entiers (H3), affichés « 12,90 € » avec une espace insécable.
import type { Centimes } from "./types";

/** Euros (nombre décimal à point) → centimes, arrondis au centime le plus proche. */
export function versCentimes(nombre: number): Centimes {
  if (!Number.isFinite(nombre)) throw new Error(`Montant invalide : ${nombre}`);
  // toFixed(6) absorbe l'erreur binaire (1.005 × 100 = 100.4999…) avant l'arrondi.
  return Math.round(Number((nombre * 100).toFixed(6)));
}

const espaceInsecable = " ";
const espaceFineInsecable = " ";

/** « 154,90 € », « 1 234,56 € », « -0,10 € », « 12,00 USD » (code ISO pour une autre devise, H18). */
export function formaterMontant(c: Centimes, devise: string): string {
  const absolu = Math.abs(c);
  const unites = String(Math.floor(absolu / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, espaceFineInsecable);
  const centimes = String(absolu % 100).padStart(2, "0");
  const symbole = devise === "EUR" ? "€" : devise;
  return `${c < 0 ? "-" : ""}${unites},${centimes}${espaceInsecable}${symbole}`;
}
