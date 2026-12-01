import { useQuery } from "@tanstack/react-query";
import { Plus, Truck } from "lucide-react";
import { useState } from "react";
import { cles, useDepot } from "@/app/depot-contexte";
import { EnTeteCompact } from "@/interface/composants/EnTeteCompact";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { EtatVide } from "@/interface/composants/EtatVide";
import { Icone } from "@/interface/composants/Icone";
import { Lien } from "@/interface/composants/Lien";
import { LigneDeTransporteur } from "@/interface/composants/Lignes";
import { ListeGroupee } from "@/interface/composants/ListeGroupee";
import { Squelette } from "@/interface/composants/Squelette";
import { resumeTransporteur } from "./libelles-transporteur";

/** Écran « Transporteurs » (transporteurs.html) : actifs ou archivés ; une ligne mène au formulaire. */
export function Transporteurs() {
  const depot = useDepot();
  const [archives, setArchives] = useState(false);
  const transporteurs = useQuery({
    queryKey: [...cles.transporteurs, archives],
    queryFn: () => depot.listerTransporteurs({ archives }),
  });
  return (
    <>
      <EnTeteCompact
        retour={{ libelle: "Plus", vers: "/plus" }}
        titre="Transporteurs"
        action={
          <Lien
            vers="/transporteurs/nouveau"
            aria-label="Ajouter un transporteur"
            className="min-h-11 min-w-11 inline-flex items-center justify-center text-primary"
          >
            <Icone icone={Plus} className="w-5 h-5" />
          </Lien>
        }
      />
      <div className="px-4 py-3 space-y-3">
        <div className="flex justify-end">
          <button
            type="button"
            aria-pressed={archives}
            onClick={() => setArchives((a) => !a)}
            className={`min-h-11 px-3.5 rounded-full text-footnote font-semibold ${
              archives ? "bg-primary text-primary-foreground" : "bg-card text-foreground"
            }`}
          >
            Archivés
          </button>
        </div>
        {transporteurs.isPending && <Squelette />}
        {transporteurs.isError && (
          <ErreurDeChargement
            titre="Impossible de charger les transporteurs"
            surReessayer={() => void transporteurs.refetch()}
          />
        )}
        {transporteurs.isSuccess && transporteurs.data.length === 0 && (
          <EtatVide
            icone={Truck}
            titre={archives ? "Aucun transporteur archivé" : "Aucun transporteur"}
            {...(archives
              ? {}
              : {
                  texte: "Ajoutez les transporteurs de vos colis, avec leur adresse de suivi.",
                  action: { libelle: "Ajouter un transporteur", vers: "/transporteurs/nouveau" },
                })}
          />
        )}
        {transporteurs.isSuccess && transporteurs.data.length > 0 && (
          <ListeGroupee>
            {transporteurs.data.map((t) => (
              <LigneDeTransporteur
                key={t.id}
                nom={t.nom}
                resume={resumeTransporteur(t.modeleUrlSuivi)}
                vers={`/transporteurs/${t.id}/modifier`}
              />
            ))}
          </ListeGroupee>
        )}
      </div>
    </>
  );
}
