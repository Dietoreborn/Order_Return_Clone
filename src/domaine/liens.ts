// Lien de suivi d'un colis à partir du modèle du transporteur (plan, 4.2 ; exigence E6).

export type ResultatLien =
  { url: string } | { erreur: "modele_absent" | "numero_absent" | "code_postal_manquant" };

/**
 * Remplace {numero} et {code_postal} dans le modèle. Le code postal est celui du colis, sinon celui des réglages :
 * l'appelant passe le premier connu. Les valeurs sont encodées pour une adresse.
 */
export function lienDeSuivi(
  modele: string | null,
  numero: string | null,
  codePostal: string | null,
): ResultatLien {
  const gabarit = modele?.trim();
  if (!gabarit) return { erreur: "modele_absent" };
  const n = numero?.trim();
  if (!n) return { erreur: "numero_absent" };
  const cp = codePostal?.trim();
  if (gabarit.includes("{code_postal}") && !cp) return { erreur: "code_postal_manquant" };
  return {
    url: gabarit
      .replaceAll("{numero}", encodeURIComponent(n))
      .replaceAll("{code_postal}", encodeURIComponent(cp ?? "")),
  };
}

/** Essai de reconnaissance : le numéro correspond-il au motif du transporteur ? null sans motif ou motif invalide. */
export function numeroReconnu(motif: string | null, numero: string): boolean | null {
  if (!motif) return null;
  try {
    return new RegExp(motif).test(numero.trim());
  } catch {
    return null;
  }
}
