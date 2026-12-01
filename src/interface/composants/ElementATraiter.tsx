import { ChevronRight, ExternalLink } from "lucide-react";
import type { Urgence } from "@/domaine/echeances";
import { Bouton } from "./Bouton";
import { Icone } from "./Icone";
import { JalonSegmente } from "./JalonSegmente";
import { Lien } from "./Lien";
import { PuceEcheance } from "./PuceEcheance";

export type LienSecondaire =
  | { libelle: string; href: string }
  | { libelle: string; vers: string }
  | { libelle: string; surClic: () => void };

const classeSecondaire =
  "w-full min-h-11 px-4 rounded-full text-primary text-subhead font-semibold inline-flex items-center justify-center gap-1.5";

/**
 * data-composant « element-a-traiter » : ce qu'il faut faire, pour quel achat, avant quand ; une action principale et
 * un lien secondaire.
 */
export function ElementATraiter({
  urgence,
  date,
  puce,
  titre,
  sousTitre,
  detail,
  jalon,
  vers,
  action,
  secondaire,
}: {
  urgence: Urgence;
  /** Échéance affichée (« mar. 08/12/2026 »), ou null. */
  date: string | null;
  puce: string;
  titre: string;
  sousTitre: string;
  detail: string | null;
  jalon?: { progression: number; report: boolean; texte: string | null };
  /** Fiche de l'objet. */
  vers: string;
  action?: { libelle: string; surClic: () => void; enCours?: boolean };
  secondaire?: LienSecondaire;
}) {
  return (
    <article
      className="rounded-lg bg-card p-4 space-y-3"
      data-composant="element-a-traiter"
      data-variante={urgence}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-footnote font-semibold text-muted-foreground tabular-nums">{date}</span>
        <PuceEcheance urgence={urgence} texte={puce} />
      </div>
      <Lien vers={vers} className="block space-y-1">
        <h3 className="text-headline font-bold text-foreground flex items-center justify-between gap-2">
          <span>{titre}</span>
          <Icone icone={ChevronRight} className="w-4 h-4 text-muted-foreground shrink-0" />
        </h3>
        <p className="text-subhead text-muted-foreground line-clamp-2">{sousTitre}</p>
        {detail && <p className="text-footnote text-muted-foreground tabular-nums">{detail}</p>}
      </Lien>
      {jalon && (
        <JalonSegmente
          urgence={urgence}
          progression={jalon.progression}
          report={jalon.report}
          texte={jalon.texte}
        />
      )}
      {(action || secondaire) && (
        <div className="pt-3 border-t border-border space-y-1.5">
          {action && (
            <Bouton variante="principal" chargement={action.enCours ?? false} onClick={action.surClic}>
              {action.libelle}
            </Bouton>
          )}
          {secondaire && "href" in secondaire && (
            <a href={secondaire.href} target="_blank" rel="noopener noreferrer" className={classeSecondaire}>
              <span>{secondaire.libelle}</span>
              <Icone icone={ExternalLink} className="w-3.5 h-3.5" />
            </a>
          )}
          {secondaire && "vers" in secondaire && (
            <Lien vers={secondaire.vers} className={classeSecondaire}>
              {secondaire.libelle}
            </Lien>
          )}
          {secondaire && "surClic" in secondaire && (
            <button type="button" onClick={secondaire.surClic} className={classeSecondaire}>
              {secondaire.libelle}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
