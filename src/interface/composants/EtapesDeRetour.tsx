import { Check } from "lucide-react";
import { formaterDate, lireDate } from "@/domaine/dates";
import type { EtapeRetour } from "@/donnees/depot";
import { Icone } from "./Icone";

export interface Etape {
  etape: EtapeRetour;
  libelle: string;
  /** « 01/12/2026 », « À faire », « En retard », « À vérifier » ou « — ». */
  valeur: string;
  fait: boolean;
  /** Date enregistrée (« AAAA-MM-JJ »), pour la corriger. */
  date: string | null;
}

/**
 * data-composant « etapes-de-retour » : étapes datées, dans l'ordre. L'étape en cours se coche à la date du jour ;
 * la date d'une étape faite se corrige, et l'effacer décoche l'étape.
 */
export function EtapesDeRetour({
  titre,
  etapes,
  libelleAction,
  aujourdhui,
  lectureSeule = false,
  surMarquer,
}: {
  titre: string;
  etapes: Etape[];
  /** Libellé du bouton de l'étape en cours (« Marquer envoyé »). */
  libelleAction?: string | undefined;
  aujourdhui: string;
  lectureSeule?: boolean;
  surMarquer: (etape: EtapeRetour, le: string | null) => void;
}) {
  const courante = etapes.findIndex((e) => !e.fait);
  return (
    <section
      aria-label={titre}
      className="rounded-lg bg-card p-4 space-y-3"
      data-composant="etapes-de-retour"
      data-variante={courante === -1 ? "termine" : "en-cours"}
    >
      <h2 className="text-footnote font-semibold text-foreground">{titre}</h2>
      <ol className="space-y-1">
        {etapes.map((e, i) => {
          const enCours = i === courante && !lectureSeule;
          return (
            <li
              key={e.etape}
              className="min-h-11 flex flex-wrap items-center justify-between gap-x-2 text-subhead"
            >
              <span
                className={`inline-flex items-center gap-2.5 ${
                  e.fait
                    ? "text-foreground font-medium"
                    : enCours
                      ? "text-primary font-semibold"
                      : "text-muted-foreground"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0 ${
                    e.fait
                      ? "bg-success text-success-foreground"
                      : enCours
                        ? "border-2 border-primary"
                        : "border border-input"
                  }`}
                >
                  {e.fait && <Icone icone={Check} className="w-3.5 h-3.5" />}
                </span>
                {e.libelle}
              </span>
              {e.fait && e.date && !lectureSeule ? (
                <span className="relative inline-flex items-center min-h-11 text-footnote text-muted-foreground tabular-nums">
                  <span aria-hidden="true">{formaterDate(lireDate(e.date), "court")}</span>
                  <input
                    type="date"
                    aria-label={`Date : ${e.libelle}`}
                    value={e.date}
                    max={aujourdhui}
                    onChange={(ev) => surMarquer(e.etape, ev.target.value || null)}
                    className="absolute inset-0 w-full opacity-0 cursor-pointer text-body"
                  />
                </span>
              ) : enCours && libelleAction ? (
                <button
                  type="button"
                  onClick={() => surMarquer(e.etape, aujourdhui)}
                  className="min-h-11 px-3 ml-auto rounded-full bg-primary text-primary-foreground text-caption font-semibold shrink-0"
                >
                  {libelleAction}
                </button>
              ) : (
                <span className="text-footnote text-muted-foreground tabular-nums">{e.valeur}</span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
