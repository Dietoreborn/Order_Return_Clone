import { RefreshCw } from "lucide-react";
import { Icone } from "./Icone";

/** data-composant « erreur-de-chargement » : lecture impossible, avec « Réessayer ». */
export function ErreurDeChargement({
  titre,
  texte = "Vérifiez votre connexion puis réessayez.",
  surReessayer,
}: {
  titre: string;
  texte?: string;
  surReessayer: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-lg bg-card p-4 flex items-center justify-between gap-3"
      data-composant="erreur-de-chargement"
      data-variante="reseau"
    >
      <div className="space-y-0.5">
        <p className="text-subhead font-semibold text-foreground">{titre}</p>
        <p className="text-caption text-muted-foreground">{texte}</p>
      </div>
      <button
        type="button"
        onClick={surReessayer}
        className="min-h-11 px-4 rounded-full bg-primary text-primary-foreground text-footnote font-semibold inline-flex items-center gap-1.5 shrink-0"
      >
        <Icone icone={RefreshCw} className="w-3.5 h-3.5" />
        <span>Réessayer</span>
      </button>
    </div>
  );
}
