import { ChevronRight, CircleCheck, type LucideIcon } from "lucide-react";
import { Icone } from "./Icone";
import { Lien } from "./Lien";

/** data-composant « etat-vide » : liste vide, avec une suite proposée. */
export function EtatVide({
  titre,
  texte,
  icone = CircleCheck,
  action,
}: {
  titre: string;
  texte?: string;
  icone?: LucideIcon;
  action?: { libelle: string; vers: string };
}) {
  return (
    <div
      className="rounded-lg bg-card p-5 text-center space-y-2.5"
      data-composant="etat-vide"
      data-variante="standard"
    >
      <span className="w-12 h-12 rounded-full bg-muted text-success inline-flex items-center justify-center mx-auto">
        <Icone icone={icone} className="w-6 h-6" />
      </span>
      <h2 className="text-headline font-bold text-foreground">{titre}</h2>
      {texte && <p className="text-footnote text-muted-foreground">{texte}</p>}
      {action && (
        <Lien
          vers={action.vers}
          className="min-h-11 px-4 rounded-full text-primary text-subhead font-semibold inline-flex items-center justify-center gap-1"
        >
          <span>{action.libelle}</span>
          <Icone icone={ChevronRight} className="w-4 h-4" />
        </Lien>
      )}
    </div>
  );
}
