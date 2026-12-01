import { useRegisterSW } from "virtual:pwa-register/react";
import { Bandeau } from "@/interface/composants/Bandeau";

/** Enregistre le service worker et annonce une nouvelle version, installée seulement après un appui. */
export function MiseAJour() {
  const {
    needRefresh: [nouvelleVersion],
    updateServiceWorker,
  } = useRegisterSW();

  if (!nouvelleVersion) return null;
  return (
    <div className="px-4 pt-2">
      <Bandeau
        variante="information"
        titre="Nouvelle version disponible"
        action={
          <button type="button" className="min-h-11" onClick={() => void updateServiceWorker(true)}>
            Mettre à jour
          </button>
        }
      />
    </div>
  );
}
