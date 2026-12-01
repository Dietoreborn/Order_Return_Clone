import type { ReactNode } from "react";

/** data-composant « en-tete-grand-titre » : titre d'un écran principal (À traiter, Commandes, Retours, Plus). */
export function EnTeteGrandTitre({
  titre,
  surtitre,
  action,
}: {
  titre: string;
  surtitre?: string;
  action?: ReactNode;
}) {
  return (
    <header
      className="px-4 pt-3 pb-3 bg-background flex items-end justify-between gap-2"
      data-composant="en-tete-grand-titre"
      data-variante="principal"
    >
      <div className="min-w-0">
        {surtitre && <p className="text-footnote text-muted-foreground">{surtitre}</p>}
        <h1 className="text-large-title font-bold tracking-tight text-foreground">{titre}</h1>
      </div>
      {action}
    </header>
  );
}
