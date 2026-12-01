import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";
import { cles, useDepot } from "@/app/depot-contexte";
import { aujourdhuiAParis, formaterDate } from "@/domaine/dates";
import type { DateCalendaire } from "@/domaine/types";
import type { Commande } from "@/donnees/depot";
import { Bandeau } from "@/interface/composants/Bandeau";
import { CarteDeColis } from "@/interface/composants/CarteDeColis";
import { ElementATraiter, type LienSecondaire } from "@/interface/composants/ElementATraiter";
import { EnTeteGrandTitre } from "@/interface/composants/EnTeteGrandTitre";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { EtatVide } from "@/interface/composants/EtatVide";
import { resumerSauvegarde } from "@/interface/composants/etat-sauvegarde";
import { Icone } from "@/interface/composants/Icone";
import { Lien } from "@/interface/composants/Lien";
import { MessageEphemere } from "@/interface/composants/MessageEphemere";
import { Squelette } from "@/interface/composants/Squelette";
import {
  vueATraiter,
  type ActionATraiter,
  type SecondaireATraiter,
  type VueATraiter,
  type VueElementATraiter,
} from "./libelles-a-traiter";
import { useDonneesATraiter } from "./requetes";

/** Actions de l'écran : celles des éléments, plus « Archiver » (lien secondaire) et « Marquer reçu » (colis). */
export type ActionEcran =
  | ActionATraiter
  | { type: "archiver"; commandeId: string; message: string }
  | { type: "marquer_recu"; commandeId: string; colisId: string; message: string };

/** « Jeudi 17 décembre 2026 ». */
const dateDuJour = (d: DateCalendaire) => {
  const long = formaterDate(d, "long");
  return long.charAt(0).toUpperCase() + long.slice(1);
};

/** Pastille de l'onglet « À traiter » : en retard et urgents, à la date du jour. */
export function useCompteurATraiter(): number {
  const { donnees } = useDonneesATraiter();
  return donnees ? vueATraiter({ ...donnees, aujourdhui: aujourdhuiAParis(new Date()) }).compteur : 0;
}

/** Bandeau « Sauvegarde en retard » (plan, 7.7) : au-delà de 48 heures, ou après un échec. */
function BandeauSauvegarde() {
  const depot = useDepot();
  const sauvegarde = useQuery({
    queryKey: cles.derniereSauvegarde,
    queryFn: () => depot.derniereSauvegarde(),
  });
  // Avant la première copie (sauvegardes pas encore en service), « Plus » l'indique ; pas de bandeau permanent ici.
  if (!sauvegarde.isSuccess || sauvegarde.data === null) return null;
  const { texte, enRetard } = resumerSauvegarde(sauvegarde.data, sauvegarde.dataUpdatedAt);
  if (!enRetard) return null;
  return (
    <Bandeau variante="attention" titre="Sauvegarde en retard">
      <p>{texte}</p>
    </Bandeau>
  );
}

/**
 * Contenu de « À traiter » à une date donnée. `lectureSeule` : la simulation (tâche 3.11) l'affiche à une date fictive
 * sans action qui enregistre.
 */
export function ContenuATraiter({
  vue,
  lectureSeule = false,
  agir,
  enCours = false,
}: {
  vue: VueATraiter;
  lectureSeule?: boolean;
  agir?: (action: ActionEcran) => void;
  enCours?: boolean;
}) {
  const [plusTardOuvert, setPlusTardOuvert] = useState(false);
  const secondaire = (s: SecondaireATraiter | null): LienSecondaire | undefined => {
    if (!s) return undefined;
    if ("archiver" in s)
      return lectureSeule || !agir
        ? undefined
        : {
            libelle: s.libelle,
            surClic: () => agir({ type: "archiver", commandeId: s.archiver, message: "Commande archivée" }),
          };
    return s;
  };
  const carte = (e: VueElementATraiter) => (
    <li key={e.cle}>
      <ElementATraiter
        urgence={e.urgence}
        date={e.date}
        puce={e.puce}
        titre={e.titre}
        sousTitre={e.sousTitre}
        detail={e.detail}
        {...(e.jalon ? { jalon: e.jalon } : {})}
        vers={e.vers}
        {...(lectureSeule || !agir
          ? {}
          : { action: { libelle: e.action.libelle, surClic: () => agir(e.action), enCours } })}
        {...(secondaire(e.secondaire) ? { secondaire: secondaire(e.secondaire)! } : {})}
      />
    </li>
  );
  const visibles = vue.sections.filter((s) => s.cle !== "plus_tard");
  const plusTard = vue.sections.find((s) => s.cle === "plus_tard");

  return (
    <div className="space-y-4">
      {visibles.length === 0 && vue.colis.length === 0 && (
        <EtatVide
          titre="Rien à traiter"
          texte={vue.prochaine ? `Prochaine échéance : ${vue.prochaine}.` : "Aucune échéance à venir."}
        />
      )}
      {visibles.map((s) => (
        <section key={s.cle} aria-label={s.titre} className="space-y-2.5">
          <h2 className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">
            {s.titre} ({s.elements.length})
          </h2>
          <ul className="space-y-2.5">{s.elements.map(carte)}</ul>
        </section>
      ))}
      {vue.colis.length > 0 && (
        <section aria-label="Colis attendus" className="space-y-2.5">
          <h2 className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">
            Colis attendus ({vue.colis.length})
          </h2>
          <ul className="space-y-2.5">
            {vue.colis.map((k) => (
              <li key={k.cle}>
                <CarteDeColis
                  titre={k.titre}
                  numero={null}
                  lignes={k.lignes}
                  recu={false}
                  {...(k.variante === "sans-suivi" ? { variante: "sans-suivi" as const } : {})}
                  {...(k.colisId && !lectureSeule && agir
                    ? {
                        surMarquerRecu: () =>
                          agir({
                            type: "marquer_recu",
                            commandeId: k.commandeId,
                            colisId: k.colisId!,
                            message: "Colis reçu",
                          }),
                      }
                    : {})}
                  lienSuivi={k.lienSuivi}
                  lienRetrait={k.lienRetrait}
                >
                  {k.vers && !lectureSeule && (
                    <Lien
                      vers={k.vers}
                      className="w-full min-h-11 px-5 rounded-full bg-secondary text-secondary-foreground text-body font-semibold inline-flex items-center justify-center"
                    >
                      Ajouter le suivi
                    </Lien>
                  )}
                </CarteDeColis>
              </li>
            ))}
          </ul>
        </section>
      )}
      {plusTard && (
        <section aria-label="Plus tard" className="space-y-2.5">
          <button
            type="button"
            aria-expanded={plusTardOuvert}
            onClick={() => setPlusTardOuvert(!plusTardOuvert)}
            className="w-full rounded-lg bg-card p-4 min-h-11 flex items-center justify-between"
          >
            <span className="text-subhead font-semibold text-foreground">
              Plus tard ({plusTard.elements.length})
            </span>
            <span className="inline-flex items-center gap-1 text-footnote text-muted-foreground">
              <span>{plusTardOuvert ? "Masquer" : "Afficher"}</span>
              <Icone icone={plusTardOuvert ? ChevronUp : ChevronDown} className="w-4 h-4" />
            </span>
          </button>
          {plusTardOuvert && <ul className="space-y-2.5">{plusTard.elements.map(carte)}</ul>}
        </section>
      )}
    </div>
  );
}

type Annulation = { texte: string; annuler: () => Promise<unknown> };

/** Écran « À traiter » (a-traiter.html), page d'accueil. */
export function ATraiter() {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const aujourdhui = aujourdhuiAParis(new Date());
  const { donnees, enCours, erreur, reessayer } = useDonneesATraiter();
  const [annulation, setAnnulation] = useState<Annulation | null>(null);

  useEffect(() => {
    if (!annulation) return;
    const minuteur = setTimeout(() => setAnnulation(null), 8000);
    return () => clearTimeout(minuteur);
  }, [annulation]);

  const rafraichir = () =>
    queryClient.invalidateQueries({
      predicate: (q) => ["commandes", "commande"].includes(String(q.queryKey[0])),
    });
  const action = useMutation({
    mutationFn: (faire: () => Promise<Annulation | null>) => faire(),
    onSuccess: (a) => a && setAnnulation(a),
    onSettled: rafraichir,
  });

  function agir(a: ActionEcran) {
    const commande = (id: string): Commande => structuredClone(donnees!.commandes.find((c) => c.id === id)!);
    action.mutate(async () => {
      if (a.type === "etape") {
        await depot.marquerEtape(a.retourId, a.etape, aujourdhui);
        return { texte: a.message, annuler: () => depot.marquerEtape(a.retourId, a.etape, null) };
      }
      if (a.type === "archiver") {
        await depot.archiverCommande(a.commandeId, true);
        return { texte: a.message, annuler: () => depot.archiverCommande(a.commandeId, false) };
      }
      const precedente = commande(a.commandeId);
      if (a.type === "garder_tout") await depot.garderTout(a.commandeId);
      else await depot.marquerColisRecu(a.colisId, aujourdhui);
      return {
        texte: a.type === "marquer_recu" ? `Colis reçu le ${formaterDate(aujourdhui, "court")}` : a.message,
        annuler: () => depot.enregistrerCommande(precedente),
      };
    });
  }

  const vue = donnees ? vueATraiter({ ...donnees, aujourdhui }) : null;
  return (
    <>
      <EnTeteGrandTitre titre="À traiter" surtitre={dateDuJour(aujourdhui)} />
      <div className="px-4 pb-4 space-y-4">
        <BandeauSauvegarde />
        {action.isError && (
          <Bandeau variante="erreur" titre="L'action n'a pas abouti">
            <p>Vérifiez votre connexion puis réessayez.</p>
          </Bandeau>
        )}
        {enCours && <Squelette lignes={4} />}
        {erreur && <ErreurDeChargement titre="Impossible de charger les tâches" surReessayer={reessayer} />}
        {vue && donnees && donnees.commandes.length === 0 && (
          <EtatVide
            icone={CalendarClock}
            titre="Ne manquez plus aucune date limite"
            texte="Ajoutez votre première commande : ses colis et ses dates limites de retour apparaîtront ici."
            action={{ libelle: "Ajouter une commande", vers: "/commandes/nouvelle" }}
          />
        )}
        {vue && donnees && donnees.commandes.length > 0 && (
          <ContenuATraiter vue={vue} agir={agir} enCours={action.isPending} />
        )}
      </div>
      {annulation && (
        <div className="fixed inset-x-0 bottom-24 px-4 max-w-180 mx-auto z-20">
          <MessageEphemere
            texte={annulation.texte}
            action={{
              libelle: "Annuler",
              surClic: () => {
                const { annuler } = annulation;
                setAnnulation(null);
                action.mutate(async () => {
                  await annuler();
                  return null;
                });
              },
            }}
          />
        </div>
      )}
    </>
  );
}
