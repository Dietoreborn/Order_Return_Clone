import { createContext, useContext, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from "react";

type Naviguer = (vers: string) => void;

const NavigationContexte = createContext<Naviguer>((vers) => window.location.assign(vers));

/** Fournit la navigation de l'application (le routeur) aux liens internes ; les composants restent neutres. */
export function FournisseurNavigation({ naviguer, children }: { naviguer: Naviguer; children: ReactNode }) {
  return <NavigationContexte.Provider value={naviguer}>{children}</NavigationContexte.Provider>;
}

/** Navigation programmée (après un enregistrement, par exemple). */
export function useNaviguer(): Naviguer {
  return useContext(NavigationContexte);
}

/** Lien interne : une vraie adresse (ouvrable dans un onglet), suivie sans rechargement. */
export function Lien({
  vers,
  onClick,
  ...attributs
}: { vers: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const naviguer = useContext(NavigationContexte);
  function cliquer(evenement: MouseEvent<HTMLAnchorElement>) {
    onClick?.(evenement);
    if (
      evenement.defaultPrevented ||
      evenement.metaKey ||
      evenement.ctrlKey ||
      evenement.shiftKey ||
      evenement.button !== 0
    ) {
      return;
    }
    evenement.preventDefault();
    naviguer(vers);
  }
  return <a href={vers} onClick={cliquer} {...attributs} />;
}
