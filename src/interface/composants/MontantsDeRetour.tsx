import { TriangleAlert } from "lucide-react";
import { Icone } from "./Icone";

/** data-composant « montants-de-retour » : attendu, annoncé, constaté, et l'écart s'il y en a un. */
export function MontantsDeRetour({
  lignes,
  ecart,
  note,
}: {
  lignes: { libelle: string; valeur: string }[];
  ecart: string | null;
  note?: string;
}) {
  return (
    <section
      aria-label="Montants"
      className="rounded-lg bg-card p-4 space-y-2"
      data-composant="montants-de-retour"
      data-variante={ecart ? "avec-ecart" : "standard"}
    >
      {lignes.map((l) => (
        <div key={l.libelle} className="flex items-center justify-between gap-2 text-subhead">
          <span className="text-muted-foreground">{l.libelle}</span>
          <span className="font-semibold text-foreground tabular-nums">{l.valeur}</span>
        </div>
      ))}
      {ecart && (
        <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning text-warning-foreground text-caption font-semibold tabular-nums">
            <Icone icone={TriangleAlert} className="w-3.5 h-3.5" />
            <span>{ecart}</span>
          </span>
          {note && <span className="text-caption text-muted-foreground">{note}</span>}
        </div>
      )}
    </section>
  );
}
