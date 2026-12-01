import { useRef, type KeyboardEvent } from "react";

const colonnes: Record<number, string> = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" };

/** data-composant « controle-segmente » : un choix parmi deux à quatre, à la souris ou aux flèches. */
export function ControleSegmente({
  id,
  libelle,
  options,
  valeur,
  surChangement,
  colonnes: nombreDeColonnes = options.length,
}: {
  /** Permet à la liste des erreurs de mener au groupe. */
  id?: string;
  libelle: string;
  options: { valeur: string; libelle: string }[];
  valeur: string;
  surChangement: (valeur: string) => void;
  /** Deux colonnes pour quatre options longues : aucun libellé tronqué à 375 px. */
  colonnes?: number;
}) {
  const boutons = useRef<(HTMLButtonElement | null)[]>([]);
  const courant = Math.max(
    0,
    options.findIndex((o) => o.valeur === valeur),
  );
  function choisir(i: number) {
    const n = (i + options.length) % options.length;
    surChangement(options[n]!.valeur);
    boutons.current[n]?.focus();
  }
  function touche(evenement: KeyboardEvent, i: number) {
    if (evenement.key === "ArrowRight" || evenement.key === "ArrowDown") choisir(i + 1);
    else if (evenement.key === "ArrowLeft" || evenement.key === "ArrowUp") choisir(i - 1);
    else return;
    evenement.preventDefault();
  }
  return (
    <div
      id={id}
      tabIndex={id ? -1 : undefined}
      role="radiogroup"
      aria-label={libelle}
      className={`p-1 ${nombreDeColonnes < options.length ? "rounded-lg" : "rounded-full"} bg-background border border-border grid ${
        colonnes[nombreDeColonnes] ?? "grid-flow-col"
      } gap-1`}
      data-composant="controle-segmente"
      data-variante="formulaire"
    >
      {options.map((o, i) => {
        const coche = o.valeur === valeur;
        return (
          <button
            key={o.valeur}
            ref={(element) => {
              boutons.current[i] = element;
            }}
            type="button"
            role="radio"
            aria-checked={coche}
            tabIndex={i === courant ? 0 : -1}
            onClick={() => surChangement(o.valeur)}
            onKeyDown={(e) => touche(e, i)}
            className={`min-h-11 px-2 rounded-full text-subhead font-semibold ${
              coche ? "bg-card text-foreground border border-border" : "text-muted-foreground"
            }`}
          >
            {o.libelle}
          </button>
        );
      })}
    </div>
  );
}
