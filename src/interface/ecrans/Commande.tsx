import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, ExternalLink } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cles, useDepot } from "@/app/depot-contexte";
import { aujourdhuiAParis, formaterDate, lireDate } from "@/domaine/dates";
import { lienDeSuivi } from "@/domaine/liens";
import { etatArticle, statutCommande, type EtatArticle, type StatutCommande } from "@/domaine/statuts";
import type { Commande as CommandeEnregistree, Reglages, Transporteur, Vendeur } from "@/donnees/depot";
import { versFaits } from "@/donnees/faits";
import { BadgeStatut, type TonStatut } from "@/interface/composants/BadgeStatut";
import { Bandeau } from "@/interface/composants/Bandeau";
import { BlocEcheanceDetaille } from "@/interface/composants/BlocEcheanceDetaille";
import { Bouton } from "@/interface/composants/Bouton";
import { CarteDeColis } from "@/interface/composants/CarteDeColis";
import { CaseRecu } from "@/interface/composants/CaseRecu";
import { Champ } from "@/interface/composants/Champ";
import { DialogueDeConfirmation } from "@/interface/composants/DialogueDeConfirmation";
import { EnTeteCompact } from "@/interface/composants/EnTeteCompact";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { EtatVide } from "@/interface/composants/EtatVide";
import { FeuilleBasDEcran } from "@/interface/composants/FeuilleBasDEcran";
import { Icone } from "@/interface/composants/Icone";
import { Lien, useNaviguer } from "@/interface/composants/Lien";
import { LigneDArticle } from "@/interface/composants/LigneDArticle";
import { MessageEphemere } from "@/interface/composants/MessageEphemere";
import { Squelette } from "@/interface/composants/Squelette";
import {
  enteteCommande,
  libelleStatutCommande,
  ligneArticle,
  ligneColis,
  politiqueResumee,
  vueEcheance,
} from "./libelles-commande";
import { candidatsRetour, libellesEtatRetour, vueCarteRetour } from "./libelles-retour";
import { useReglages, useTransporteursParId, useVendeursParId } from "./requetes";

type Article = CommandeEnregistree["articles"][number];

const tonsCommande: Record<StatutCommande, TonStatut> = {
  en_attente: "attente",
  partiellement_recue: "partiel",
  recue: "recu",
  annulee: "annule",
  archivee: "archive",
};
const tonsArticle: Record<EtatArticle, [TonStatut, string]> = {
  attendu: ["attente", "Attendu"],
  recu: ["recu", "Reçu"],
  annule: ["annule", "Annulé"],
  conserve: ["conserve", "Conservé"],
  a_retourner: ["a-retourner", "À retourner"],
  retourne: ["partiel", "Retourné"],
};

function LienExterne({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="min-h-11 px-4 py-2.5 flex items-center justify-between text-body text-primary font-medium"
    >
      <span>{children}</span>
      <Icone icone={ExternalLink} className="w-4 h-4" />
    </a>
  );
}

function Section({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="space-y-1.5">
      <h2 className="px-1 text-caption font-semibold uppercase tracking-wide text-muted-foreground">
        {titre}
      </h2>
      {children}
    </section>
  );
}

/** Fiche d'une commande (commande-detail.html), avec « Créer un retour » et les retours liés (lot 3). */
export function Commande({ id }: { id: string }) {
  const depot = useDepot();
  const commande = useQuery({ queryKey: [...cles.commande, id], queryFn: () => depot.lireCommande(id) });
  const vendeurs = useVendeursParId();
  const transporteurs = useTransporteursParId();
  const reglages = useReglages();
  const retour = { libelle: "Commandes", vers: "/commandes" };

  const enCours = commande.isPending || vendeurs.enCours || transporteurs.enCours || reglages.isPending;
  const erreur = commande.isError || vendeurs.erreur || transporteurs.erreur || reglages.isError;
  if (enCours && !erreur)
    return (
      <>
        <EnTeteCompact retour={retour} titre="Commande" />
        <div className="p-4">
          <Squelette lignes={5} />
        </div>
      </>
    );
  const c = commande.data;
  const site = c ? vendeurs.donnees?.get(c.siteId) : undefined;
  const vendeur = c ? vendeurs.donnees?.get(c.vendeurId) : undefined;
  if (erreur || !c || !site || !vendeur || !transporteurs.donnees || !reglages.data)
    return (
      <>
        <EnTeteCompact retour={retour} titre="Commande" />
        <div className="p-4">
          {erreur ? (
            <ErreurDeChargement
              titre="Impossible de charger la commande"
              surReessayer={() => {
                void commande.refetch();
                vendeurs.reessayer();
                transporteurs.reessayer();
                void reglages.refetch();
              }}
            />
          ) : (
            <EtatVide titre="Commande introuvable" texte="Elle a peut-être été supprimée." />
          )}
        </div>
      </>
    );
  return (
    <Fiche
      commande={c}
      site={site}
      vendeur={vendeur}
      transporteurs={transporteurs.donnees}
      codePostal={reglages.data.codePostal}
      reglages={reglages.data}
    />
  );
}

function Fiche({
  commande: c,
  site,
  vendeur,
  transporteurs,
  codePostal,
  reglages,
}: {
  commande: CommandeEnregistree;
  site: Vendeur;
  vendeur: Vendeur;
  transporteurs: Map<string, Transporteur>;
  codePostal: string | null;
  reglages: Reglages;
}) {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const naviguer = useNaviguer();
  const aujourdhui = aujourdhuiAParis(new Date());
  const [suppression, setSuppression] = useState(false);
  const [scission, setScission] = useState<{ article: Article; quantite: string; erreur?: string } | null>(
    null,
  );
  const [annulation, setAnnulation] = useState<{ texte: string; precedente: CommandeEnregistree } | null>(
    null,
  );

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
    mutationFn: (faire: () => Promise<unknown>) => faire(),
    onSettled: rafraichir,
  });
  const agir = (faire: () => Promise<unknown>) => action.mutate(faire);

  const archivee = c.archiveLe !== null;
  const faits = versFaits(c, vendeur);
  const statut = statutCommande(faits).statut;
  const seuils = reglages.delaisRappelJours;
  const entete = enteteCommande(c, site, vendeur);
  const vue = vueEcheance(c, vendeur, aujourdhui, seuils);
  const nomTransporteur = (tid: string | null) => (tid ? (transporteurs.get(tid)?.nom ?? null) : null);
  // « Je garde tout » ne porte que sur les articles reçus qui ne sont pas déjà en retour.
  const recus = faits.articles.filter((a) => etatArticle(a, faits) === "recu");
  const retournables = !archivee && candidatsRetour(c, null).length > 0;

  function marquerColisRecu(colisId: string) {
    const precedente = structuredClone(c);
    agir(async () => {
      await depot.marquerColisRecu(colisId, aujourdhui);
      setAnnulation({ texte: `Colis reçu le ${formaterDate(aujourdhui, "court")}`, precedente });
    });
  }

  function scinder() {
    if (!scission) return;
    const q = Number(scission.quantite);
    const { article } = scission;
    if (!Number.isInteger(q) || q < 1 || q >= article.quantite) {
      setScission({ ...scission, erreur: `Entre 1 et ${article.quantite - 1}.` });
      return;
    }
    const articles = c.articles.flatMap((a) =>
      a.id === article.id
        ? [
            { ...a, quantite: a.quantite - q },
            { ...a, id: null, quantite: q },
          ]
        : [a],
    );
    setScission(null);
    agir(() => depot.enregistrerCommande({ ...c, articles }));
  }

  const elementsSupprimes = [
    ...c.colis.map(
      (k) =>
        `1 colis (${[nomTransporteur(k.transporteurId) ?? "transporteur inconnu", k.numeroSuivi].filter(Boolean).join(" ")})`,
    ),
    `${c.articles.length} ${c.articles.length > 1 ? "articles" : "article"}`,
    ...(c.retours.length > 0
      ? [`${c.retours.length} ${c.retours.length > 1 ? "retours" : "retour"} et leurs dates`]
      : []),
  ];

  return (
    <>
      <EnTeteCompact
        retour={{ libelle: "Commandes", vers: "/commandes" }}
        titre={c.numero ?? "Commande"}
        action={
          archivee ? undefined : (
            <Lien
              vers={`/commandes/${c.id}/modifier`}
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
          <p className="text-footnote text-muted-foreground">{entete.surtitre}</p>
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-title font-bold text-foreground">{entete.titre}</h2>
            <BadgeStatut ton={tonsCommande[statut]} libelle={libelleStatutCommande(statut)} />
          </div>
          <p className="text-subhead text-muted-foreground tabular-nums">{entete.sousTitre}</p>
        </section>

        <BlocEcheanceDetaille vue={vue}>
          {retournables && (
            <Lien
              vers={`/retours/nouveau?commande=${c.id}`}
              className="w-full min-h-11 px-5 rounded-full bg-primary text-primary-foreground text-body font-semibold inline-flex items-center justify-center"
            >
              Créer un retour
            </Lien>
          )}
          {!archivee && recus.length > 0 && (
            <button
              type="button"
              disabled={action.isPending}
              onClick={() => agir(() => depot.garderTout(c.id))}
              className="w-full min-h-11 px-4 rounded-full text-primary text-subhead font-semibold inline-flex items-center justify-center gap-1 disabled:text-muted-foreground"
            >
              <span>Je garde tout</span>
              <Icone icone={ChevronRight} className="w-4 h-4" />
            </button>
          )}
        </BlocEcheanceDetaille>

        <Section titre={`Articles (${c.articles.length})`}>
          <div className="rounded-lg bg-card divide-y divide-border overflow-hidden">
            {c.articles.map((a) => {
              const ligne = ligneArticle(a, c.devise);
              const etat = etatArticle(
                faits.articles.find((x) => x.id === a.id)!,
                faits,
              );
              const [ton, libelle] = tonsArticle[etat];
              const modifiable = !archivee && (a.statut === "attendu" || a.statut === "recu");
              return (
                <LigneDArticle
                  key={a.id}
                  variante={etat.replace("_", "-")}
                  titre={ligne.titre}
                  detail={ligne.detail}
                  prix={ligne.prix}
                  badge={<BadgeStatut ton={ton} libelle={libelle} />}
                >
                  {modifiable && (
                    <CaseRecu
                      coche={a.statut === "recu"}
                      date={a.dateReception}
                      aujourdhui={aujourdhui}
                      libelle={a.designation}
                      surChangement={({ coche, date }) =>
                        agir(() =>
                          depot.marquerArticle(
                            a.id,
                            coche ? "recu" : "attendu",
                            date ? lireDate(date) : null,
                          ),
                        )
                      }
                    />
                  )}
                  {modifiable && a.quantite > 1 && (
                    <button
                      type="button"
                      onClick={() => setScission({ article: a, quantite: "1" })}
                      className="min-h-11 text-subhead font-semibold text-primary"
                    >
                      Scinder
                    </button>
                  )}
                </LigneDArticle>
              );
            })}
          </div>
        </Section>

        {c.colis.length > 0 && (
          <Section titre={`Colis (${c.colis.length})`}>
            <div className="space-y-3">
              {c.colis.map((k) => {
                const transporteur = k.transporteurId ? transporteurs.get(k.transporteurId) : undefined;
                const contenu = c.articles.filter((a) => a.colis === k.id);
                const ligne = ligneColis(k, transporteur?.nom ?? null, contenu.length);
                const suivi = lienDeSuivi(
                  transporteur?.modeleUrlSuivi ?? null,
                  k.numeroSuivi,
                  k.codePostal ?? codePostal,
                );
                const lignes = [ligne.detail];
                if ("erreur" in suivi && suivi.erreur === "code_postal_manquant")
                  lignes.push(
                    "Renseignez le code postal de livraison dans les réglages pour suivre ce colis.",
                  );
                return (
                  <CarteDeColis
                    key={k.id}
                    titre={transporteur?.nom ?? "Colis"}
                    numero={k.numeroSuivi}
                    lignes={lignes}
                    recu={k.dateReception !== null}
                    {...(archivee ? {} : { surMarquerRecu: () => marquerColisRecu(k.id) })}
                    lienSuivi={"url" in suivi ? suivi.url : null}
                    lienRetrait={k.urlRetrait}
                  />
                );
              })}
            </div>
          </Section>
        )}

        {c.retours.map((r) => {
          const carte = vueCarteRetour(r, c, vendeur, aujourdhui, reglages);
          return (
            <section key={r.id} className="rounded-lg bg-card p-4 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-subhead font-semibold text-foreground">
                  Retour lié · {libellesEtatRetour[carte.etat]}
                </h2>
                <Lien
                  vers={`/retours/${r.id}`}
                  aria-label={`Ouvrir le retour : ${carte.articles}`}
                  className="min-h-11 text-footnote font-semibold text-primary inline-flex items-center gap-0.5"
                >
                  <span>Ouvrir</span>
                  <Icone icone={ChevronRight} className="w-4 h-4" />
                </Lien>
              </div>
              <p className="text-caption text-muted-foreground tabular-nums">
                {carte.articles} · {carte.montant} attendus
              </p>
            </section>
          );
        })}

        <Section titre={`Politique de ${vendeur.nom}`}>
          <p className="rounded-lg bg-card p-4 text-subhead text-foreground">{politiqueResumee(vendeur)}</p>
        </Section>

        {(vendeur.lienPortailRetour || c.lien) && (
          <div className="rounded-lg bg-card divide-y divide-border overflow-hidden">
            {vendeur.lienPortailRetour && (
              <LienExterne href={vendeur.lienPortailRetour}>Portail de retour</LienExterne>
            )}
            {c.lien && <LienExterne href={c.lien}>Page de la commande</LienExterne>}
          </div>
        )}

        {c.notes && (
          <Section titre="Notes">
            <p className="rounded-lg bg-card p-4 text-subhead text-foreground whitespace-pre-line">
              {c.notes}
            </p>
          </Section>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Bouton
            variante="secondaire"
            disabled={action.isPending}
            onClick={() => agir(() => depot.archiverCommande(c.id, !archivee))}
          >
            {archivee ? "Désarchiver" : "Archiver"}
          </Bouton>
          <Bouton variante="destructif" onClick={() => setSuppression(true)}>
            Supprimer
          </Bouton>
        </div>
      </div>

      {annulation && (
        <div className="fixed inset-x-0 bottom-24 px-4 max-w-180 mx-auto z-20">
          <MessageEphemere
            texte={annulation.texte}
            action={{
              libelle: "Annuler",
              surClic: () => {
                const { precedente } = annulation;
                setAnnulation(null);
                agir(() => depot.enregistrerCommande(precedente));
              },
            }}
          />
        </div>
      )}

      <DialogueDeConfirmation
        ouvert={suppression}
        titre={`Supprimer ${c.numero ?? "cette commande"} ?`}
        texte="Cette suppression retirera aussi :"
        elements={elementsSupprimes}
        libelleConfirmer="Supprimer"
        surFermer={() => setSuppression(false)}
        surConfirmer={() => {
          setSuppression(false);
          action.mutate(() => depot.supprimerCommande(c.id), { onSuccess: () => naviguer("/commandes") });
        }}
      />

      <FeuilleBasDEcran
        ouverte={scission !== null}
        titre="Scinder la ligne"
        surFermer={() => setScission(null)}
      >
        {scission && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              scinder();
            }}
            className="space-y-4"
          >
            <p className="text-subhead text-muted-foreground">
              {scission.article.designation} : {scission.article.quantite} exemplaires. Combien passent sur
              une nouvelle ligne (livrés ou retournés à part) ?
            </p>
            <Champ
              id="quantite-scindee"
              libelle="Quantité de la nouvelle ligne"
              inputMode="numeric"
              value={scission.quantite}
              erreur={scission.erreur}
              onChange={(e) => setScission({ ...scission, quantite: e.target.value })}
            />
            <Bouton variante="principal" type="submit">
              Scinder
            </Bouton>
          </form>
        )}
      </FeuilleBasDEcran>
    </>
  );
}
