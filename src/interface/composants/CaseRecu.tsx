import { Check } from "lucide-react";
import { useId } from "react";
import { formaterDate, lireDate } from "@/domaine/dates";
import { Icone } from "./Icone";

/**
 * data-composant « case-recu » : cocher un article ou un colis reçu ; la date du jour est proposée et reste
 * modifiable. Cible tactile de 44 px, espace ou clic.
 */
export function CaseRecu({
  coche,
  date,
  aujourdhui,
  libelle,
  surChangement,
}: {
  coche: boolean;
  /** « AAAA-MM-JJ ». */
  date: string | null;
  aujourdhui: string;
  /** Ce qui est reçu, pour les lecteurs d'écran (« Veste coupe-vent »). */
  libelle: string;
  surChangement: (etat: { coche: boolean; date: string | null }) => void;
}) {
  const idDate = useId();
  return (
    <div
      className="min-h-11 flex items-center justify-between gap-3 border-t border-border pt-2"
      data-composant="case-recu"
      data-variante={coche ? "cochee" : "vide"}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={coche}
        aria-label={`Reçu : ${libelle}`}
        onClick={() =>
          surChangement(coche ? { coche: false, date: null } : { coche: true, date: aujourdhui })
        }
        className="min-h-11 inline-flex items-center gap-3 text-body font-medium text-foreground"
      >
        <span
          className={`w-6 h-6 rounded-sm inline-flex items-center justify-center ${
            coche ? "bg-primary text-primary-foreground" : "border-2 border-input bg-background"
          }`}
        >
          {coche && <Icone icone={Check} className="w-4 h-4" />}
        </span>
        <span aria-hidden="true">Reçu</span>
      </button>
      {coche && (
        // Le texte suit le format français du design ; le champ date natif, transparent par-dessus, ouvre le
        // sélecteur du système au toucher et reste lu par les lecteurs d'écran.
        <span className="relative inline-flex items-center min-h-11 text-subhead font-medium text-primary tabular-nums">
          <span aria-hidden="true">le {date ? formaterDate(lireDate(date), "court") : "…"}</span>
          <input
            id={idDate}
            type="date"
            aria-label={`Date de réception : ${libelle}`}
            value={date ?? ""}
            max={aujourdhui}
            onChange={(e) => e.target.value && surChangement({ coche: true, date: e.target.value })}
            className="absolute inset-0 w-full opacity-0 cursor-pointer text-body"
          />
        </span>
      )}
    </div>
  );
}
