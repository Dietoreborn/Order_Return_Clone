import { useQuery } from "@tanstack/react-query";
import { Package, Plus } from "lucide-react";
import { useState } from "react";
import { cles, useDepot } from "@/app/depot-contexte";
import { aujourdhuiAParis } from "@/domaine/dates";
import { Bandeau } from "@/interface/composants/Bandeau";
import { CarteDeCommande } from "@/interface/composants/CarteDeCommande";
import { ControleSegmente } from "@/interface/composants/ControleSegmente";
import { EnTeteGrandTitre } from "@/interface/composants/EnTeteGrandTitre";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { EtatVide } from "@/interface/composants/EtatVide";
import { Icone } from "@/interface/composants/Icone";
import { Lien } from "@/interface/composants/Lien";
import { Squelette } from "@/interface/composants/Squelette";
import { trierCartes, vueCarteCommande } from "./libelles-commande";
import { useReglages, useVendeursParId } from "./requetes";

/** Écran « Commandes » (commandes.html) : « En cours » et « Archivées » (D1 : les filtres des retours au lot 3). */
export function Commandes() {
  const depot = useDepot();
  const [archives, setArchives] = useState(false);
  const commandes = useQuery({
    queryKey: [...cles.commandes, archives],
    queryFn: () => depot.listerCommandes({ archives }),
  });
  const vendeurs = useVendeursParId();
  const reglages = useReglages();
  const aujourdhui = aujourdhuiAParis(new Date());

  const enCours = commandes.isPending || vendeurs.enCours || reglages.isPending;
  const erreur = commandes.isError || vendeurs.erreur || reglages.isError;
  const cartes =
    commandes.data && vendeurs.donnees && reglages.data
      ? trierCartes(
          commandes.data.flatMap((c) => {
            const site = vendeurs.donnees!.get(c.siteId);
            const vendeur = vendeurs.donnees!.get(c.vendeurId);
            if (!site || !vendeur) return [];
            const vue = vueCarteCommande(c, site, vendeur, aujourdhui, reglages.data.delaisRappelJours);
            return [{ ...vue, id: c.id, nom: site.nom, dateCommande: c.dateCommande }];
          }),
        )
      : [];
  const enRetard = cartes.filter((c) => c.urgence === "en_retard").length;

  return (
    <>
      <EnTeteGrandTitre
        titre="Commandes"
        action={
          <Lien
            vers="/commandes/nouvelle"
            aria-label="Ajouter une commande"
            className="min-h-11 min-w-11 inline-flex items-center justify-center text-primary"
          >
            <Icone icone={Plus} className="w-6 h-6" />
          </Lien>
        }
      />
      <div className="px-4 pb-4 space-y-3">
        {enRetard > 0 && (
          <Bandeau
            variante="erreur"
            titre={
              enRetard > 1
                ? `${enRetard} commandes ont dépassé leur délai de retour`
                : "1 commande a dépassé son délai de retour"
            }
          />
        )}
        <ControleSegmente
          libelle="Filtre des commandes"
          valeur={archives ? "archivees" : "en_cours"}
          surChangement={(v) => setArchives(v === "archivees")}
          options={[
            { valeur: "en_cours", libelle: "En cours" },
            { valeur: "archivees", libelle: "Archivées" },
          ]}
        />
        {enCours && !erreur && <Squelette lignes={3} />}
        {erreur && (
          <ErreurDeChargement
            titre="Impossible de charger les commandes"
            surReessayer={() => {
              void commandes.refetch();
              vendeurs.reessayer();
              void reglages.refetch();
            }}
          />
        )}
        {!enCours && !erreur && cartes.length === 0 && (
          <EtatVide
            icone={Package}
            titre={archives ? "Aucune commande archivée" : "Aucune commande"}
            {...(archives
              ? {}
              : {
                  texte: "Enregistrez vos achats en ligne pour suivre chaque colis et date limite de retour.",
                  action: { libelle: "Ajouter une commande", vers: "/commandes/nouvelle" },
                })}
          />
        )}
        {cartes.length > 0 && (
          <ul className="space-y-3">
            {cartes.map((c) => (
              <li key={c.id}>
                <CarteDeCommande
                  vers={`/commandes/${c.id}`}
                  nom={c.nom}
                  titre={c.titre}
                  montant={c.montant}
                  articles={c.articles}
                  detail={c.detail}
                  urgence={c.urgence}
                  echeance={c.echeance}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
