import { Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Icone } from "./Icone";

type VarianteBandeau = "information" | "attention" | "erreur";

const styles: Record<VarianteBandeau, { classes: string; icone: LucideIcon }> = {
  information: { classes: "bg-info text-info-foreground", icone: Info },
  attention: { classes: "bg-warning text-warning-foreground", icone: TriangleAlert },
  erreur: { classes: "bg-destructive text-destructive-foreground", icone: TriangleAlert },
};

/** data-composant « bandeau » : couleur, libellé et icône toujours ensemble. */
export function Bandeau({
  variante,
  titre,
  icone,
  action,
  children,
}: {
  variante: VarianteBandeau;
  titre: string;
  icone?: LucideIcon;
  action?: ReactNode;
  children?: ReactNode;
}) {
  const style = styles[variante];
  return (
    <div
      role={variante === "erreur" ? "alert" : "status"}
      className={`rounded-md ${style.classes} p-3.5 flex items-start justify-between gap-2`}
      data-composant="bandeau"
      data-variante={variante}
    >
      <div className="flex items-start gap-2.5 text-footnote">
        <Icone icone={icone ?? style.icone} className="w-4 h-4 mt-0.5 shrink-0" />
        <div className="space-y-1">
          <p className="font-semibold">{titre}</p>
          {children}
        </div>
      </div>
      {action && <div className="text-footnote font-bold underline shrink-0">{action}</div>}
    </div>
  );
}
