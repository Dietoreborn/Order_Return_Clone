import { ChevronRight } from "lucide-react";
import type { Urgence } from "@/domaine/echeances";
import { Icone } from "./Icone";
import { Lien } from "./Lien";
import { Monogramme } from "./Monogramme";
import { PuceEcheance } from "./PuceEcheance";

/** data-composant « carte-de-commande » : vendeur, montant, articles, date, colis et statut, puce d'échéance. */
export function CarteDeCommande({
  vers,
  nom,
  titre,
  montant,
  articles,
  detail,
  urgence,
  echeance,
}: {
  vers: string;
  /** Nom du site, pour le monogramme. */
  nom: string;
  titre: string;
  montant: string | null;
  articles: string;
  detail: string;
  urgence: Urgence;
  echeance: string;
}) {
  return (
    <Lien
      vers={vers}
      className="block rounded-lg bg-card p-4 space-y-2.5"
      data-composant="carte-de-commande"
      data-variante={urgence}
    >
      <div className="flex items-start gap-3">
        <Monogramme nom={nom} taille="fiche" />
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-body font-semibold text-foreground truncate">{titre}</h3>
            {montant && (
              <span className="text-body font-semibold text-foreground tabular-nums shrink-0">{montant}</span>
            )}
          </div>
          <p className="text-subhead text-muted-foreground line-clamp-2">{articles}</p>
          <p className="text-caption text-muted-foreground tabular-nums">{detail}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
        <PuceEcheance urgence={urgence} texte={echeance} />
        <Icone icone={ChevronRight} className="w-4 h-4 text-muted-foreground shrink-0" />
      </div>
    </Lien>
  );
}
