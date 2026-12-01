import { ChevronRight, Package, RotateCcw, Store, Truck, type LucideIcon } from "lucide-react";
import { FeuilleBasDEcran } from "@/interface/composants/FeuilleBasDEcran";
import { Icone } from "@/interface/composants/Icone";
import { Lien } from "@/interface/composants/Lien";

const classes = "min-h-11 py-3 flex items-center justify-between gap-3";

function Entree({
  libelle,
  icone,
  vers,
  principal = false,
  surChoix,
}: {
  libelle: string;
  icone: LucideIcon;
  vers: string;
  principal?: boolean;
  surChoix: () => void;
}) {
  return (
    <Lien vers={vers} onClick={surChoix} className={classes}>
      <span
        className={`inline-flex items-center gap-3 text-body ${
          principal ? "font-semibold text-primary" : "font-medium text-popover-foreground"
        }`}
      >
        <Icone icone={icone} className="w-5 h-5" />
        <span>{libelle}</span>
      </span>
      <Icone icone={ChevronRight} className="w-4 h-4 text-muted-foreground" />
    </Lien>
  );
}

/** Feuille « Ajouter » (ajouter.html), ouverte par l'onglet du même nom. « Retour » arrive au lot 3. */
export function FeuilleAjouter({ ouverte, surFermer }: { ouverte: boolean; surFermer: () => void }) {
  return (
    <FeuilleBasDEcran ouverte={ouverte} titre="Ajouter" surFermer={surFermer}>
      <nav aria-label="Ajouter" className="divide-y divide-border">
        <Entree
          libelle="Commande"
          icone={Package}
          vers="/commandes/nouvelle"
          principal
          surChoix={surFermer}
        />
        <span aria-disabled="true" className={`${classes} text-muted-foreground opacity-50`}>
          <span className="inline-flex items-center gap-3 text-body font-medium">
            <Icone icone={RotateCcw} className="w-5 h-5" />
            <span>Retour</span>
          </span>
          <span className="text-caption">Bientôt</span>
        </span>
        <Entree libelle="Vendeur" icone={Store} vers="/vendeurs/nouveau" surChoix={surFermer} />
        <Entree libelle="Transporteur" icone={Truck} vers="/transporteurs/nouveau" surChoix={surFermer} />
      </nav>
    </FeuilleBasDEcran>
  );
}
