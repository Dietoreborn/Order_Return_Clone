import type { ReactNode } from "react";

/** data-composant « ligne-d-article » : désignation et variante, référence, quantité, statut, prix. */
export function LigneDArticle({
  variante,
  titre,
  detail,
  prix,
  badge,
  children,
}: {
  variante: string;
  titre: string;
  detail: string;
  prix: string | null;
  badge?: ReactNode;
  /** Case « reçu » et actions de la ligne. */
  children?: ReactNode;
}) {
  return (
    <div className="p-3.5 space-y-2" data-composant="ligne-d-article" data-variante={variante}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-subhead font-semibold text-foreground line-clamp-2">{titre}</p>
          <p className="text-caption text-muted-foreground tabular-nums">{detail}</p>
          {badge && <div className="pt-1">{badge}</div>}
        </div>
        {prix && (
          <span className="text-subhead font-semibold text-foreground tabular-nums shrink-0">{prix}</span>
        )}
      </div>
      {children}
    </div>
  );
}
