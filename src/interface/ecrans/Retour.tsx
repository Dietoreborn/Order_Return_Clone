import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useDepot } from "@/app/depot-contexte";
import { aujourdhuiAParis, formaterDate, lireDate } from "@/domaine/dates";
import { lienDeSuivi } from "@/domaine/liens";
import { formaterMontant } from "@/domaine/montants";
import type {
  Commande,
  EtapeRetour,
  Reglages,
  Retour as RetourEnregistre,
  Transporteur,
  Vendeur,
} from "@/donnees/depot";
import { Bandeau } from "@/interface/composants/Bandeau";
import { BlocEcheanceDetaille } from "@/interface/composants/BlocEcheanceDetaille";
import { Bouton } from "@/interface/composants/Bouton";
import { CarteDeColis } from "@/interface/composants/CarteDeColis";
import { DialogueDeConfirmation } from "@/interface/composants/DialogueDeConfirmation";
import { EnTeteCompact } from "@/interface/composants/EnTeteCompact";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { EtapesDeRetour } from "@/interface/composants/EtapesDeRetour";
import { EtatVide } from "@/interface/composants/EtatVide";
import { Icone } from "@/interface/composants/Icone";
import { Lien, useNaviguer } from "@/interface/composants/Lien";
import { MessageEphemere } from "@/interface/composants/MessageEphemere";
import { MontantsDeRetour } from "@/interface/composants/MontantsDeRetour";
import { Squelette } from "@/interface/composants/Squelette";
import { libellesEtapes, vueRetour } from "./libelles-retour";
import { useReglages, useToutesLesCommandes, useTransporteursParId, useVendeursParId } from "./requetes";

const titresEtat = {
  a_declarer: "À déclarer",
  a_envoyer: "À envoyer",
  attente_remboursement: "Remboursement attendu",
  a_verifier: "Remboursement à vérifier",
  termine: "Terminé",
  archive: "Archivé",
} as const;

/** Fiche d'un retour (retour-detail.html). */
export function Retour({ id }: { id: string }) {
  const commandes = useToutesLesCommandes();
  const vendeurs = useVendeursParId();
  const transporteurs = useTransporteursParId();
  const reglages = useReglages();
  const retour = { libelle: "Retours", vers: "/retours" };
  const enCours = commandes.enCours || vendeurs.enCours || transporteurs.enCours || reglages.isPending;
  const erreur = commandes.erreur || vendeurs.erreur || transporteurs.erreur || reglages.isError;
  if (enCours && !erreur)
    return (
      <>
        <EnTeteCompact retour={retour} titre="Retour" />
        <div className="p-4">
          <Squelette lignes={5} />
        </div>
      </>
    );
  const commande = commandes.donnees?.find((c) => c.retours.some((r) => r.id === id));
  const r = commande?.retours.find((x) => x.id === id);
  const vendeur = commande ? vendeurs.donnees?.get(commande.vendeurId) : undefined;
  if (erreur || !commande || !r || !vendeur || !transporteurs.donnees || !reglages.data)
    return (
      <>
        <EnTeteCompact retour={retour} titre="Retour" />
        <div className="p-4">
          {erreur ? (
            <ErreurDeChargement
              titre="Impossible de charger le retour"
              surReessayer={() => {
                commandes.reessayer();
                vendeurs.reessayer();
                transporteurs.reessayer();
                void reglages.refetch();
              }}
            />
          ) : (
            <EtatVide titre="Retour introuvable" texte="Il a peut-être été supprimé." />
          )}
        </div>
      </>
    );
  return (
    <Fiche
      r={r}
      commande={commande}
      vendeur={vendeur}
      transporteurs={transporteurs.donnees}
      reglages={reglages.data}
    />
  );
}

function Fiche({
  r,
  commande,
  vendeur,
  transporteurs,
  reglages,
}: {
  r: RetourEnregistre;
  commande: Commande;
  vendeur: Vendeur;
  transporteurs: Map<string, Transporteur>;
  reglages: Reglages;
}) {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const naviguer = useNaviguer();
  const aujourdhui = aujourdhuiAParis(new Date());
  const [suppression, setSuppression] = useState(false);
  const [message, setMessage] = useState<{ texte: string; annuler?: () => void } | null>(null);
  useEffect(() => {
    if (!message) return;
    const minuteur = setTimeout(() => setMessage(null), 8000);
    return () => clearTimeout(minuteur);
  }, [message]);

  const action = useMutation({
    mutationFn: (faire: () => Promise<unknown>) => faire(),
    onSettled: () =>
      queryClient.invalidateQueries({
        predicate: (q) => ["commandes", "commande"].includes(String(q.queryKey[0])),
      }),
  });
  const agir = (faire: () => Promise<unknown>) => action.mutate(faire);
  const vue = vueRetour(r, commande, vendeur, transporteurs, aujourdhui, reglages);
  const archive = r.archiveLe !== null;

  function marquer(etape: EtapeRetour, le: string | null) {
    const precedent = { declareLe: r.declareLe, envoyeLe: r.envoyeLe, valeur: r[etape] };
    agir(() => depot.marquerEtape(r.id, etape, le ? lireDate(le) : null));
    if (!le) return;
    const libelle = libellesEtapes[etape].long;
    const complement =
      etape === "envoyeLe" && precedent.declareLe === null
        ? " ; « Déclaré au vendeur » coché à la même date"
        : "";
    setMessage({
      texte: `${libelle} le ${formaterDate(lireDate(le), "court")}${complement}`,
      annuler: () =>
        agir(async () => {
          await depot.marquerEtape(r.id, etape, precedent.valeur);
          if (etape === "envoyeLe" && precedent.declareLe === null)
            await depot.marquerEtape(r.id, "declareLe", null);
        }),
    });
  }

  const transporteur = r.transporteurId ? transporteurs.get(r.transporteurId) : undefined;
  const suivi = lienDeSuivi(transporteur?.modeleUrlSuivi ?? null, r.numeroSuivi, reglages.codePostal);
  const note =
    vendeur.retourGratuit === false && vendeur.coutRetourCentimes !== null
      ? `Frais de retour annoncés : ${formaterMontant(vendeur.coutRetourCentimes, commande.devise)}`
      : undefined;

  return (
    <>
      <EnTeteCompact
        retour={{ libelle: "Retours", vers: "/retours" }}
        titre={vue.titre}
        action={
          archive ? undefined : (
            <Lien
              vers={`/retours/${r.id}/modifier`}
              className="min-h-11 px-2 inline-flex items-center text-body font-medium text-primary"
            >
              Modifier
            </Lien>
          )
        }
      />
      <div className="px-4 py-3 space-y-4">
        {action.isError && (
          <Bandeau variante="erreur" titre="L'action n'a pas abouti">
            <p>Vérifiez votre connexion puis réessayez.</p>
          </Bandeau>
        )}
        <section className="space-y-1">
          <Lien
            vers={`/commandes/${commande.id}`}
            className="text-footnote text-primary inline-flex items-center gap-1"
          >
            <span>{vue.sousTitre}</span>
            <Icone icone={ChevronRight} className="w-3.5 h-3.5" />
          </Lien>
          <h2 className="text-title font-bold text-foreground">{vue.titre}</h2>
        </section>

        <BlocEcheanceDetaille
          vue={{
            titre: titresEtat[vue.etat],
            date: vue.echeance.titre,
            urgence: vue.echeance.urgence,
            urgenceTexte: vue.echeance.urgenceTexte,
            report: null,
            lignes: vue.echeance.ligne ? [vue.echeance.ligne] : [],
            prudence: null,
            progression: null,
          }}
        >
          <Bouton
            variante={
              vue.action.etape === "archiver" || vue.action.etape === "desarchiver"
                ? "secondaire"
                : "principal"
            }
            disabled={action.isPending}
            onClick={() => {
              const etape = vue.action.etape;
              if (etape === "archiver" || etape === "desarchiver")
                agir(() => depot.archiverRetour(r.id, etape === "archiver"));
              else marquer(etape, aujourdhui);
            }}
          >
            {vue.action.libelle}
          </Bouton>
        </BlocEcheanceDetaille>

        <EtapesDeRetour
          titre={r.numeroRetour ? `Étapes du retour · ${r.numeroRetour}` : "Étapes du retour"}
          etapes={vue.etapes.map((e) => ({ ...e, date: r[e.etape] }))}
          libelleAction={
            vue.action.etape === "archiver" || vue.action.etape === "desarchiver"
              ? undefined
              : vue.action.libelle
          }
          aujourdhui={aujourdhui}
          lectureSeule={archive}
          surMarquer={marquer}
        />

        <MontantsDeRetour
          lignes={vue.montants.lignes}
          ecart={vue.montants.ecart}
          {...(note ? { note } : {})}
        />

        {(r.transporteurId || r.numeroSuivi || r.urlEtiquette) && (
          <CarteDeColis
            titre={transporteur ? `Colis retour · ${transporteur.nom}` : "Colis retour"}
            numero={r.numeroSuivi}
            lignes={
              r.modeRetour
                ? [
                    `Mode : ${{ point_relais: "point relais", bureau_de_poste: "bureau de poste", magasin: "en magasin", enlevement: "enlèvement" }[r.modeRetour]}`,
                  ]
                : []
            }
            recu={false}
            lienSuivi={"url" in suivi ? suivi.url : null}
            lienRetrait={r.urlEtiquette}
            libelleRetrait="Étiquette de retour"
          />
        )}

        {r.motif && (
          <section className="rounded-lg bg-card p-4 text-subhead text-foreground">
            <span className="text-muted-foreground">Motif : </span>
            {r.motif}
          </section>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Bouton
            variante="secondaire"
            disabled={action.isPending}
            onClick={() => agir(() => depot.archiverRetour(r.id, !archive))}
          >
            {archive ? "Désarchiver" : "Archiver"}
          </Bouton>
          <Bouton variante="destructif" onClick={() => setSuppression(true)}>
            Supprimer
          </Bouton>
        </div>
      </div>

      {message && (
        <div className="fixed inset-x-0 bottom-24 px-4 max-w-180 mx-auto z-20">
          <MessageEphemere
            texte={message.texte}
            {...(message.annuler
              ? {
                  action: {
                    libelle: "Annuler",
                    surClic: () => {
                      message.annuler?.();
                      setMessage(null);
                    },
                  },
                }
              : {})}
          />
        </div>
      )}

      <DialogueDeConfirmation
        ouvert={suppression}
        titre="Supprimer ce retour ?"
        texte="Ses étapes et ses montants seront perdus ; la commande reste."
        libelleConfirmer="Supprimer"
        surFermer={() => setSuppression(false)}
        surConfirmer={() => {
          setSuppression(false);
          action.mutate(() => depot.supprimerRetour(r.id), { onSuccess: () => naviguer("/retours") });
        }}
      />
    </>
  );
}
