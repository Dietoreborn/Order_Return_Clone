import { TriangleAlert } from "lucide-react";
import { Icone } from "./Icone";

export interface ErreurDeChamp {
  /** Identifiant du champ concerné. */
  champ: string;
  libelle: string;
  message: string;
}

/** data-composant « liste-erreurs-validation » : toutes les erreurs du formulaire, chacune mène à son champ. */
export function ListeErreursValidation({ erreurs }: { erreurs: ErreurDeChamp[] }) {
  if (erreurs.length === 0) return null;
  return (
    <div
      role="alert"
      className="rounded-lg bg-card border border-destructive p-3.5 space-y-2"
      data-composant="liste-erreurs-validation"
      data-variante="formulaire"
    >
      <p className="text-footnote font-bold text-destructive flex items-center gap-1.5">
        <Icone icone={TriangleAlert} className="w-4 h-4" />
        <span>
          {erreurs.length} {erreurs.length > 1 ? "erreurs" : "erreur"} à corriger
        </span>
      </p>
      <ul className="space-y-1 text-footnote">
        {erreurs.map((e) => (
          <li key={e.champ}>
            <a
              href={`#${e.champ}`}
              onClick={(evenement) => {
                evenement.preventDefault();
                document.getElementById(e.champ)?.focus();
              }}
              className="text-primary underline"
            >
              {e.libelle}
            </a>
            &nbsp;: {e.message}
          </li>
        ))}
      </ul>
    </div>
  );
}
