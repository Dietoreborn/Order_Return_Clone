/** Résumé d'une ligne de transporteur : le modèle d'adresse, ou « Exige le code postal · chemin ». */
export function resumeTransporteur(modele: string | null): string {
  if (!modele) return "Pas de lien de suivi";
  if (!modele.includes("{code_postal}")) return modele;
  const chemin = modele.replace(/^https?:\/\/[^/]+\//i, "");
  return `Exige le code postal · ${chemin}`;
}
