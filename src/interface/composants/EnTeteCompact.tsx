import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Icone } from "./Icone";
import { Lien } from "./Lien";

/** data-composant « en-tete-compact » : écran secondaire, avec retour et action. */
export function EnTeteCompact({
  retour,
  titre,
  action,
}: {
  retour?: { libelle: string; vers: string };
  titre: string;
  action?: ReactNode;
}) {
  return (
    <header
      className="px-2 pt-2 pb-2 bg-background border-b border-border flex items-center justify-between gap-2"
      data-composant="en-tete-compact"
      data-variante="secondaire"
    >
      {retour ? (
        <Lien
          vers={retour.vers}
          className="min-h-11 px-2 inline-flex items-center gap-1 text-body font-medium text-primary shrink-0"
        >
          <Icone icone={ChevronLeft} className="w-5 h-5 shrink-0" />
          <span>{retour.libelle}</span>
        </Lien>
      ) : (
        <span className="min-w-11" />
      )}
      <h1 className="text-body font-semibold text-foreground truncate">{titre}</h1>
      <div className="min-w-11 flex justify-end shrink-0">{action}</div>
    </header>
  );
}
