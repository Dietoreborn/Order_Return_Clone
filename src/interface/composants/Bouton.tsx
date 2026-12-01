import { LoaderCircle, type LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
import { Icone } from "./Icone";

export type VarianteBouton =
  "principal" | "secondaire" | "discret" | "destructif" | "compact-principal" | "compact-secondaire";

const classes: Record<VarianteBouton, string> = {
  principal: "w-full px-5 bg-primary text-primary-foreground text-body font-semibold gap-2",
  secondaire: "w-full px-5 bg-secondary text-secondary-foreground text-body font-semibold gap-2",
  discret: "w-full px-4 text-primary text-subhead font-semibold gap-1",
  destructif: "w-full px-5 bg-destructive text-destructive-foreground text-body font-semibold gap-2",
  "compact-principal": "px-4 bg-primary text-primary-foreground text-subhead font-semibold gap-1.5",
  "compact-secondaire": "px-4 bg-secondary text-secondary-foreground text-subhead font-semibold gap-1.5",
};

const desactive = "px-5 bg-muted text-muted-foreground text-body font-semibold gap-2 opacity-60";

/** data-composant « bouton » : pilule d'au moins 44 px ; une seule action principale par carte (G4-J). */
export function Bouton({
  variante,
  chargement = false,
  icone,
  disabled,
  className = "",
  type = "button",
  children,
  ...attributs
}: {
  variante: VarianteBouton;
  chargement?: boolean;
  icone?: LucideIcon;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const inactif = disabled && !chargement;
  return (
    <button
      type={type}
      disabled={disabled || chargement}
      aria-busy={chargement || undefined}
      className={`min-h-11 rounded-full inline-flex items-center justify-center ${
        inactif ? `${variante.startsWith("compact") ? "" : "w-full "}${desactive}` : classes[variante]
      } ${className}`}
      data-composant="bouton"
      data-variante={variante}
      {...attributs}
    >
      {chargement ? (
        <Icone icone={LoaderCircle} className="w-4 h-4 animate-spin" />
      ) : (
        icone && <Icone icone={icone} className="w-4 h-4" />
      )}
      {children}
    </button>
  );
}
