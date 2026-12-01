import { Search } from "lucide-react";
import type { InputHTMLAttributes } from "react";
import { Icone } from "./Icone";

/** data-composant « champ », variante « recherche » : libellé porté par aria-label. */
export function ChampRecherche({
  libelle,
  ...attributs
}: { libelle: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative flex-1" data-composant="champ" data-variante="recherche">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
        <Icone icone={Search} className="w-4 h-4" />
      </span>
      <input
        type="search"
        aria-label={libelle}
        placeholder={libelle}
        className="w-full min-h-11 pl-9 pr-3 rounded-md bg-card border border-input text-body text-foreground placeholder:text-muted-foreground"
        {...attributs}
      />
    </div>
  );
}
