// Rapprochement des noms d'un JSON d'import avec les fiches enregistrées (plan, section 6.6).
import { numeroReconnu } from "@/domaine/liens";
import { normaliserDomaine, normaliserNom } from "@/domaine/normalisation";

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
