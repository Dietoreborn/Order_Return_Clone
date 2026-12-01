import { ArrowRight } from "lucide-react";
import { Icone } from "./Icone";

/** data-composant « apercu-des-changements » : en modification, ce que l'import par IA remplace. */
export function ApercuDesChangements({
  changements,
}: {
  changements: { champ: string; libelle: string; avant: string; apres: string }[];
}) {
  return (
    <div
      className="rounded-lg bg-card p-3.5 space-y-1.5"
      data-composant="apercu-des-changements"
      data-variante="import-ia"
    >
      <p className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">
        Ce que l'IA change
      </p>
      {changements.length === 0 ? (
        <p className="text-footnote text-muted-foreground">Rien : la fiche correspond déjà au JSON.</p>
      ) : (
        <ul className="space-y-1.5">
          {changements.map((c) => (
            <li
              key={c.champ}
              className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-footnote tabular-nums"
            >
              <span className="text-muted-foreground">{c.libelle}&nbsp;:</span>
              <span className="line-through text-muted-foreground">{c.avant || "vide"}</span>
              <Icone icone={ArrowRight} className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="font-semibold text-foreground">{c.apres}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
