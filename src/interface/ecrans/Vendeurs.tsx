import { useQuery } from "@tanstack/react-query";
import { Plus, Store } from "lucide-react";
import { useState } from "react";
import { cles, useDepot } from "@/app/depot-contexte";
import { normaliserNom } from "@/domaine/normalisation";
import { ChampRecherche } from "@/interface/composants/ChampRecherche";
import { EnTeteCompact } from "@/interface/composants/EnTeteCompact";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { EtatVide } from "@/interface/composants/EtatVide";
import { Icone } from "@/interface/composants/Icone";
import { Lien } from "@/interface/composants/Lien";
import { LigneDeVendeur } from "@/interface/composants/Lignes";
import { ListeGroupee } from "@/interface/composants/ListeGroupee";
import { Squelette } from "@/interface/composants/Squelette";
import { libelleNature, resumeVendeur } from "./libelles-vendeur";

/** Écran « Vendeurs » (vendeurs.html) : recherche, actifs ou archivés. */
export function Vendeurs() {
  const depot = useDepot();
  const [archives, setArchives] = useState(false);
  const [recherche, setRecherche] = useState("");
  const vendeurs = useQuery({
    queryKey: [...cles.vendeurs, archives],
    queryFn: () => depot.listerVendeurs({ archives }),
  });
  const filtre = normaliserNom(recherche);
  const visibles = (vendeurs.data ?? []).filter((v) => normaliserNom(v.nom).includes(filtre));

  return (
    <>
      <EnTeteCompact
        retour={{ libelle: "Plus", vers: "/plus" }}
        titre="Vendeurs"
        action={
          <Lien
            vers="/vendeurs/nouveau"
            aria-label="Ajouter un vendeur"
            className="min-h-11 min-w-11 inline-flex items-center justify-center text-primary"
          >
            <Icone icone={Plus} className="w-5 h-5" />
          </Lien>
        }
      />
      <div className="px-4 py-3 space-y-3">
        <div className="flex items-center gap-2">
          <ChampRecherche
            libelle="Rechercher un vendeur"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
          <button
            type="button"
            aria-pressed={archives}
            onClick={() => setArchives((a) => !a)}
            className={`min-h-11 px-3.5 rounded-full text-footnote font-semibold shrink-0 ${
              archives ? "bg-primary text-primary-foreground" : "bg-card text-foreground"
            }`}
          >
            Archivés
          </button>
        </div>
        {vendeurs.isPending && <Squelette />}
        {vendeurs.isError && (
          <ErreurDeChargement
            titre="Impossible de charger les vendeurs"
            surReessayer={() => void vendeurs.refetch()}
          />
        )}
        {vendeurs.isSuccess && vendeurs.data.length === 0 && (
          <EtatVide
            icone={Store}
            titre={archives ? "Aucun vendeur archivé" : "Aucun vendeur"}
            {...(archives
              ? {}
              : {
                  texte: "Ajoutez les boutiques où vous achetez, avec leur politique de retour.",
                  action: { libelle: "Ajouter un vendeur", vers: "/vendeurs/nouveau" },
                })}
          />
        )}
        {vendeurs.isSuccess && vendeurs.data.length > 0 && visibles.length === 0 && (
          <p className="text-subhead text-muted-foreground text-center py-4">
            Aucun résultat pour «&nbsp;{recherche.trim()}&nbsp;»
          </p>
        )}
        {visibles.length > 0 && (
          <ListeGroupee>
            {visibles.map((v) => (
              <LigneDeVendeur
                key={v.id}
                nom={v.nom}
                etiquette={libelleNature(v.nature)}
                resume={resumeVendeur(v)}
                vers={`/vendeurs/${v.id}`}
              />
            ))}
          </ListeGroupee>
        )}
      </div>
    </>
  );
}
