import { TriangleAlert } from "lucide-react";
import type { Urgence } from "@/domaine/echeances";
import { Icone } from "./Icone";
import { Lien } from "./Lien";
import { PuceEcheance } from "./PuceEcheance";

/** data-composant « carte-de-retour » : vendeur, articles, montant, étapes (faites, en cours, à venir), puce. */
export function CarteDeRetour({
  vers,
  titre,
  articles,
  montant,
  etapes,
  urgence,
  puce,
  ecart,
}: {
  vers: string;
  titre: string;
  articles: string;
  montant: string;
  etapes: { libelle: string; fait: boolean }[];
  urgence: Urgence;
  puce: string;
  ecart: string | null;
}) {
  const courante = etapes.findIndex((e) => !e.fait);
  return (
    <Lien
      vers={vers}
      className="block rounded-lg bg-card p-4 space-y-2.5"
      data-composant="carte-de-retour"
      data-variante={urgence}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-body font-semibold text-foreground truncate">{titre}</h3>
          <p className="text-subhead text-muted-foreground line-clamp-2">{articles}</p>
        </div>
        <span className="text-body font-semibold text-foreground tabular-nums shrink-0">{montant}</span>
      </div>
      <ol aria-label="Étapes" className="flex flex-wrap gap-1.5">
        {etapes.map((e, i) => (
          <li
            key={e.libelle}
            aria-current={i === courante ? "step" : undefined}
            className={`px-2 py-0.5 rounded-full text-caption font-semibold ${
              e.fait
                ? "bg-success text-success-foreground"
                : i === courante
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {e.libelle}
            <span className="sr-only">
              {e.fait ? " : fait" : i === courante ? " : en cours" : " : à venir"}
            </span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
        <PuceEcheance urgence={urgence} texte={puce} />
        {ecart && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning text-warning-foreground text-caption font-semibold tabular-nums">
            <Icone icone={TriangleAlert} className="w-3.5 h-3.5" />
            <span>{ecart}</span>
          </span>
        )}
      </div>
    </Lien>
  );
}
