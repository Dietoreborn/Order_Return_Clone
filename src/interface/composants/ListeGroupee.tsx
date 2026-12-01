import type { ReactNode } from "react";

/** data-composant « liste-groupee » : tuile de lignes séparées par un filet, avec un titre de section facultatif. */
export function ListeGroupee({ titre, children }: { titre?: string; children: ReactNode }) {
  return (
    <section className="space-y-1.5">
      {titre && <h2 className="px-1 text-footnote font-semibold text-muted-foreground">{titre}</h2>}
      <div
        className="rounded-lg bg-card divide-y divide-border overflow-hidden"
        data-composant="liste-groupee"
        data-variante="mixte"
      >
        {children}
      </div>
    </section>
  );
}
