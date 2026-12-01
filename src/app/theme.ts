// Thème sombre : la classe theme-dark sur <html> suit prefers-color-scheme, au démarrage et à chaque changement (7.4).

interface Racine {
  classList: { toggle(classe: string, actif: boolean): unknown };
}
interface Media {
  matches: boolean;
  addEventListener(type: "change", rappel: () => void): void;
  removeEventListener(type: "change", rappel: () => void): void;
}

/** Applique le thème du système et le suit ; renvoie de quoi arrêter le suivi. */
export function suivreThemeSysteme(racine: Racine, media: Media): () => void {
  const appliquer = () => racine.classList.toggle("theme-dark", media.matches);
  appliquer();
  media.addEventListener("change", appliquer);
  return () => media.removeEventListener("change", appliquer);
}
