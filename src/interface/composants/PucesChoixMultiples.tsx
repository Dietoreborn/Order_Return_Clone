import { Check } from "lucide-react";
import { useId } from "react";
import { Icone } from "./Icone";

/** data-composant « puces-choix-multiples » : plusieurs choix, chacun coché ou non. */
export function PucesChoixMultiples({
  libelle,
  options,
  valeurs,
  surChangement,
}: {
  libelle: string;
  options: { valeur: string; libelle: string }[];
  valeurs: string[];
  surChangement: (valeurs: string[]) => void;
}) {
  const id = useId();
  const basculer = (v: string) =>
    surChangement(
      valeurs.includes(v)
        ? valeurs.filter((x) => x !== v)
        : options.map((o) => o.valeur).filter((x) => x === v || valeurs.includes(x)),
    );
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="space-y-1.5"
      data-composant="puces-choix-multiples"
      data-variante="standard"
    >
      <span id={id} className="block text-footnote font-semibold text-foreground">
        {libelle}
      </span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const coche = valeurs.includes(o.valeur);
          return (
            <button
              key={o.valeur}
              type="button"
              aria-pressed={coche}
              onClick={() => basculer(o.valeur)}
              className={`min-h-11 px-3.5 rounded-full text-footnote inline-flex items-center gap-1.5 ${
                coche
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "bg-card border border-input text-foreground font-medium"
              }`}
            >
              {coche && <Icone icone={Check} className="w-3.5 h-3.5" />}
              <span>{o.libelle}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
