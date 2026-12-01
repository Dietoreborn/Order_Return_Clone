import { Check, Plus } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { normaliserNom } from "@/domaine/normalisation";
import { Icone } from "./Icone";

interface Option {
  id: string;
  nom: string;
}

/** data-composant « selecteur-recherche » : choisir dans une liste en tapant, ou créer à la volée (E8). */
export function SelecteurRecherche({
  libelle,
  options,
  valeur,
  surChoix,
  surCreer,
}: {
  libelle: string;
  options: Option[];
  valeur: string | null;
  surChoix: (id: string | null) => void;
  surCreer?: (texte: string) => void;
}) {
  const id = useId();
  const choisie = options.find((o) => o.id === valeur);
  const [texte, setTexte] = useState(choisie?.nom ?? "");
  const [ouvert, setOuvert] = useState(false);
  const [actif, setActif] = useState(-1);
  const recherche = normaliserNom(texte);
  const trouvees = options.filter((o) => normaliserNom(o.nom).includes(recherche));
  const proposerAucun = texte.trim() === "";
  const choix: (Option | null)[] = proposerAucun ? [null, ...trouvees] : trouvees;

  function choisir(o: Option | null) {
    surChoix(o?.id ?? null);
    setTexte(o?.nom ?? "");
    setOuvert(false);
    setActif(-1);
  }
  function touche(evenement: KeyboardEvent) {
    if (evenement.key === "ArrowDown") {
      setOuvert(true);
      setActif((a) => Math.min(a + 1, choix.length - 1));
    } else if (evenement.key === "ArrowUp") {
      setActif((a) => Math.max(a - 1, 0));
    } else if (evenement.key === "Enter" && ouvert && actif >= 0) {
      choisir(choix[actif] ?? null);
    } else if (evenement.key === "Escape") {
      setOuvert(false);
    } else return;
    evenement.preventDefault();
  }
  const idOption = (i: number) => `${id}-option-${i}`;
  const classeOption = (selectionnee: boolean, i: number) =>
    `min-h-11 px-3.5 flex items-center justify-between text-body cursor-pointer ${
      selectionnee || i === actif ? "bg-accent text-accent-foreground font-medium" : "text-foreground"
    }`;

  return (
    <div
      className="rounded-lg bg-card p-3.5 space-y-2.5"
      data-composant="selecteur-recherche"
      data-variante="standard"
    >
      <label htmlFor={id} className="block text-footnote font-semibold text-foreground">
        {libelle}
      </label>
      <input
        id={id}
        role="combobox"
        aria-expanded={ouvert}
        aria-controls={`${id}-liste`}
        aria-autocomplete="list"
        aria-activedescendant={ouvert && actif >= 0 ? idOption(actif) : undefined}
        autoComplete="off"
        value={texte}
        onChange={(e) => {
          setTexte(e.target.value);
          setOuvert(true);
          setActif(-1);
        }}
        onFocus={() => setOuvert(true)}
        onBlur={() => setOuvert(false)}
        onKeyDown={touche}
        className="w-full min-h-11 px-3.5 rounded-md bg-background border border-input text-body text-foreground"
      />
      {ouvert && (
        <div
          className="rounded-md bg-background border border-input divide-y divide-border"
          onMouseDown={(e) => e.preventDefault()}
        >
          <ul id={`${id}-liste`} role="listbox" aria-label={libelle} className="divide-y divide-border">
            {choix.map((o, i) => (
              <li
                key={o?.id ?? "aucun"}
                id={idOption(i)}
                role="option"
                aria-selected={(o?.id ?? null) === valeur}
                onClick={() => choisir(o)}
                className={classeOption((o?.id ?? null) === valeur, i)}
              >
                <span>{o ? o.nom : "Aucun"}</span>
                {(o?.id ?? null) === valeur && <Icone icone={Check} className="w-4 h-4 text-primary" />}
              </li>
            ))}
          </ul>
          {!proposerAucun && trouvees.length === 0 && (
            <p className="min-h-11 px-3.5 flex items-center text-muted-foreground text-subhead">
              Aucun résultat pour «&nbsp;{texte.trim()}&nbsp;»
            </p>
          )}
          {surCreer && !proposerAucun && trouvees.length === 0 && (
            <button
              type="button"
              onClick={() => surCreer(texte.trim())}
              className="w-full min-h-11 px-3.5 flex items-center gap-2 text-primary text-subhead font-semibold"
            >
              <Icone icone={Plus} className="w-4 h-4" />
              <span>Créer «&nbsp;{texte.trim()}&nbsp;»</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
