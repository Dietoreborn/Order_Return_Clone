import type { ReactNode } from "react";
import type { Urgence } from "@/domaine/echeances";
import { JalonSegmente } from "./JalonSegmente";
import { PuceEcheance } from "./PuceEcheance";

export interface DonneesEcheance {
  titre: string;
  date: string | null;
  urgence: Urgence;
  urgenceTexte: string | null;
  report: string | null;
  lignes: string[];
  prudence: string | null;
  progression: number | null;
}

/** data-composant « bloc-echeance-detaille » : date limite, urgence, jalon, origine, prudence, puis les actions. */
export function BlocEcheanceDetaille({ vue, children }: { vue: DonneesEcheance; children?: ReactNode }) {
  return (
    <section
      aria-label={vue.titre}
      className="rounded-lg bg-card p-4 space-y-3"
      data-composant="bloc-echeance-detaille"
      data-variante={vue.report ? "report-prudence" : vue.urgence}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">
            {vue.titre}
          </p>
          {vue.date && <p className="text-title font-bold text-foreground tabular-nums">{vue.date}</p>}
        </div>
        {vue.urgenceTexte && (
          <span className="shrink-0 whitespace-nowrap">
            <PuceEcheance urgence={vue.urgence} texte={vue.urgenceTexte} />
          </span>
        )}
      </div>
      {vue.progression !== null && (
        <JalonSegmente
          urgence={vue.urgence}
          progression={vue.progression}
          report={vue.report !== null}
          texte={vue.report}
        />
      )}
      {(vue.lignes.length > 0 || vue.prudence) && (
        <div className="space-y-1 text-footnote text-muted-foreground">
          {vue.lignes.map((l) => (
            <p key={l}>{l}</p>
          ))}
          {vue.prudence && <p className="font-medium text-foreground">{vue.prudence}.</p>}
        </div>
      )}
      {children && <div className="pt-3 border-t border-border space-y-2">{children}</div>}
    </section>
  );
}
