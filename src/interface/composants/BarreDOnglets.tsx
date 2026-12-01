import type { LucideIcon } from "lucide-react";
import { Icone } from "./Icone";
import { Lien } from "./Lien";

export interface Onglet {
  libelle: string;
  icone: LucideIcon;
  vers: string;
  courant?: boolean;
  /** Onglet d'un lot à venir : visible mais inactif (décision D1 du lot 1). */
  inactif?: boolean;
  pastille?: number;
  /** Onglet qui ouvre une feuille (« Ajouter ») au lieu d'une page. */
  surClic?: () => void;
}

/** data-composant « barre-d-onglets » : À traiter, Commandes, Ajouter, Retours, Plus. */
export function BarreDOnglets({ onglets }: { onglets: Onglet[] }) {
  return (
    <nav
      aria-label="Navigation principale"
      className="tabbar-surface border-t border-border px-1 pt-1.5 pb-[env(safe-area-inset-bottom)] grid grid-cols-5"
      data-composant="barre-d-onglets"
      data-variante="standard"
    >
      {onglets.map((o) => {
        const contenu = (
          <>
            <span className="relative">
              <Icone icone={o.icone} className="w-5 h-5" />
              {o.pastille ? (
                <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-urgency-overdue text-urgency-overdue-foreground text-caption font-bold inline-flex items-center justify-center tabular-nums">
                  {o.pastille}
                </span>
              ) : null}
            </span>
            {/* Tient en entier avec la police de l'iPhone ; coupé par « … » avec une police plus large (PC, CI). */}
            <span
              className={`max-w-full truncate text-caption ${o.courant ? "font-semibold" : "font-medium"}`}
            >
              {o.libelle}
            </span>
          </>
        );
        const classes = "relative min-w-0 min-h-11 flex flex-col items-center justify-center gap-0.5";
        if (o.inactif) {
          return (
            <span
              key={o.vers}
              aria-disabled="true"
              title="Bientôt"
              className={`${classes} text-muted-foreground opacity-50`}
            >
              {contenu}
            </span>
          );
        }
        if (o.surClic) {
          return (
            <button
              key={o.vers}
              type="button"
              aria-haspopup="dialog"
              onClick={o.surClic}
              className={`${classes} ${o.courant ? "text-primary" : "text-muted-foreground"}`}
            >
              {contenu}
            </button>
          );
        }
        return (
          <Lien
            key={o.vers}
            vers={o.vers}
            aria-current={o.courant ? "page" : undefined}
            className={`${classes} ${o.courant ? "text-primary" : "text-muted-foreground"}`}
          >
            {contenu}
          </Lien>
        );
      })}
    </nav>
  );
}
