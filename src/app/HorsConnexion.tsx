import { WifiOff } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Bandeau } from "@/interface/composants/Bandeau";

function abonner(rappel: () => void) {
  window.addEventListener("online", rappel);
  window.addEventListener("offline", rappel);
  return () => {
    window.removeEventListener("online", rappel);
    window.removeEventListener("offline", rappel);
  };
}

/** Signale l'absence de réseau : l'enveloppe s'ouvre, mais aucune donnée ne peut être lue ni écrite (plan, H2). */
export function HorsConnexion() {
  const enLigne = useSyncExternalStore(
    abonner,
    () => navigator.onLine,
    () => true,
  );
  if (enLigne) return null;
  return (
    <div className="px-4 pt-2">
      <Bandeau variante="attention" icone={WifiOff} titre="Hors connexion" />
    </div>
  );
}
