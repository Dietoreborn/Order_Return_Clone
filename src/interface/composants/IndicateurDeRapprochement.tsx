import { CircleCheck, TriangleAlert } from "lucide-react";
import { Icone } from "./Icone";

export type LigneDeRapprochement =
  | { statut: "reconnu"; libelle: string; nom: string; detail?: string }
  | {
      statut: "inconnu";
      libelle: string;
      nom: string;
      action?: { libelle: string; surClic: () => void; enCours?: boolean };
    };

/** data-composant « indicateur-de-rapprochement » : ce que l'import a reconnu, et ce qu'il faut créer. */
export function IndicateurDeRapprochement({ lignes }: { lignes: LigneDeRapprochement[] }) {
  if (lignes.length === 0) return null;
  return (
    <div
      className="rounded-lg bg-card p-3.5 space-y-2"
      data-composant="indicateur-de-rapprochement"
      data-variante="tous"
    >
      {lignes.map((l) =>
        l.statut === "reconnu" ? (
          <p key={l.libelle} className="text-footnote text-foreground flex items-center gap-2">
            <Icone icone={CircleCheck} className="w-4 h-4 shrink-0 text-success" />
            <span>
              {l.libelle} reconnu&nbsp;: <strong>{l.nom}</strong>
              {l.detail && ` (${l.detail})`}
            </span>
          </p>
        ) : (
          <div key={l.libelle} className="flex items-center justify-between gap-2 text-footnote">
            <span className="text-foreground flex items-center gap-2">
              <Icone icone={TriangleAlert} className="w-4 h-4 shrink-0 text-urgency-urgent" />
              <span>
                {l.libelle} inconnu&nbsp;: <strong>{l.nom}</strong>
              </span>
            </span>
            {l.action && (
              <button
                type="button"
                onClick={l.action.surClic}
                disabled={l.action.enCours}
                aria-busy={l.action.enCours || undefined}
                className="min-h-11 px-2 text-primary font-semibold shrink-0 disabled:text-muted-foreground"
              >
                {l.action.libelle}
              </button>
            )}
          </div>
        ),
      )}
    </div>
  );
}
