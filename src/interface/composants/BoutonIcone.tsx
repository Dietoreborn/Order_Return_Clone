import type { LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
import { Icone } from "./Icone";

/** data-composant « bouton-icone » : cible ronde de 44 px, libellé accessible obligatoire. */
export function BoutonIcone({
  libelle,
  icone,
  type = "button",
  className = "",
  ...attributs
}: { libelle: string; icone: LucideIcon } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      aria-label={libelle}
      title={libelle}
      className={`min-h-11 min-w-11 rounded-full bg-secondary text-secondary-foreground inline-flex items-center justify-center ${className}`}
      data-composant="bouton-icone"
      {...attributs}
    >
      <Icone icone={icone} className="w-4 h-4" />
    </button>
  );
}
