import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { aujourdhuiAParis } from "@/domaine/dates";
import { etatRetour } from "@/domaine/retours";
import { versFaits } from "@/donnees/faits";
import { Bandeau } from "@/interface/composants/Bandeau";
import { CarteDeRetour } from "@/interface/composants/CarteDeRetour";
import { ControleSegmente } from "@/interface/composants/ControleSegmente";
import { EnTeteGrandTitre } from "@/interface/composants/EnTeteGrandTitre";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { EtatVide } from "@/interface/composants/EtatVide";
import { Squelette } from "@/interface/composants/Squelette";
import { vueCarteRetour } from "./libelles-retour";
import { useReglages, useToutesLesCommandes, useVendeursParId } from "./requetes";

type Filtre = "en_cours" | "termines" | "archives";

/** Écran « Retours » (retours.html) : « En cours », « Terminés », « Archivés » (plan, 3.4). */
export function Retours() {
  const [filtre, setFiltre] = useState<Filtre>("en_cours");
  const commandes = useToutesLesCommandes();
  const vendeurs = useVendeursParId();
  const reglages = useReglages();
  const aujourdhui = aujourdhuiAParis(new Date());
  const enCours = commandes.enCours || vendeurs.enCours || reglages.isPending;
  const erreur = commandes.erreur || vendeurs.erreur || reglages.isError;

  const cartes =
    commandes.donnees && vendeurs.donnees && reglages.data
      ? commandes.donnees
          .flatMap((c) => {
            const vendeur = vendeurs.donnees!.get(c.vendeurId);
            if (!vendeur) return [];
            const faits = versFaits(c, vendeur);
            return c.retours.map((r) => {
              const etat = etatRetour(faits.retours.find((x) => x.id === r.id)!);
              const groupe: Filtre =
                etat === "archive" ? "archives" : etat === "termine" ? "termines" : "en_cours";
              return { id: r.id, groupe, ...vueCarteRetour(r, c, vendeur, aujourdhui, reglages.data) };
            });
          })
          .sort((a, b) => a.tri[0] - b.tri[0] || a.tri[1].localeCompare(b.tri[1]))
      : [];
  const visibles = cartes.filter((c) => c.groupe === filtre);
  const enRetard = cartes.filter((c) => c.groupe === "en_cours" && c.urgence === "en_retard").length;

  return (
    <>
      <EnTeteGrandTitre titre="Retours" />
      <div className="px-4 pb-4 space-y-3">
        {enRetard > 0 && (
          <Bandeau
            variante="erreur"
            titre={
              enRetard > 1
                ? `${enRetard} retours demandent une action en retard`
                : "1 retour demande une action en retard"
            }
          />
        )}
        <ControleSegmente
          libelle="Filtre des retours"
          valeur={filtre}
          surChangement={(v) => setFiltre(v as Filtre)}
          options={[
            { valeur: "en_cours", libelle: "En cours" },
            { valeur: "termines", libelle: "Terminés" },
            { valeur: "archives", libelle: "Archivés" },
          ]}
        />
        {enCours && !erreur && <Squelette lignes={3} />}
        {erreur && (
          <ErreurDeChargement
            titre="Impossible de charger les retours"
            surReessayer={() => {
              commandes.reessayer();
              vendeurs.reessayer();
              void reglages.refetch();
            }}
          />
        )}
        {!enCours && !erreur && visibles.length === 0 && (
          <EtatVide
            icone={RotateCcw}
            titre={
              filtre === "en_cours"
                ? "Aucun retour en cours"
                : filtre === "termines"
                  ? "Aucun retour terminé"
                  : "Aucun retour archivé"
            }
            {...(filtre === "en_cours"
              ? {
                  texte: "Créez un retour depuis une commande reçue.",
                  action: { libelle: "Voir les commandes", vers: "/commandes" },
                }
              : {})}
          />
        )}
        {visibles.length > 0 && (
          <ul className="space-y-3">
            {visibles.map((c) => (
              <li key={c.id}>
                <CarteDeRetour
                  vers={`/retours/${c.id}`}
                  titre={c.titre}
                  articles={c.articles}
                  montant={c.montant}
                  etapes={c.etapes}
                  urgence={c.urgence}
                  puce={c.puce}
                  ecart={c.ecart}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
