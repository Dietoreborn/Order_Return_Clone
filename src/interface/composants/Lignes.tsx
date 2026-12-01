import { ChevronRight } from "lucide-react";
import { Icone } from "./Icone";
import { Lien } from "./Lien";
import { Monogramme } from "./Monogramme";

interface ProprietesLigne {
  nom: string;
  resume: string;
  vers: string;
  /** Précision à droite du nom, par exemple la nature du vendeur. */
  etiquette?: string | undefined;
}

function Ligne({ nom, resume, vers, etiquette, composant }: ProprietesLigne & { composant: string }) {
  return (
    <Lien
      vers={vers}
      className="min-h-11 p-3.5 flex items-center gap-3"
      data-composant={composant}
      data-variante="standard"
    >
      <Monogramme nom={nom} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-body font-semibold text-foreground truncate">{nom}</p>
          {etiquette && <span className="text-caption text-muted-foreground shrink-0">{etiquette}</span>}
        </div>
        <p className="text-caption text-muted-foreground line-clamp-2">{resume}</p>
      </div>
      <Icone icone={ChevronRight} className="w-4 h-4 text-muted-foreground shrink-0" />
    </Lien>
  );
}

/** data-composant « ligne-de-vendeur ». */
export function LigneDeVendeur(p: ProprietesLigne) {
  return <Ligne {...p} composant="ligne-de-vendeur" />;
}

/** data-composant « ligne-de-transporteur ». */
export function LigneDeTransporteur(p: ProprietesLigne) {
  return <Ligne {...p} composant="ligne-de-transporteur" />;
}
