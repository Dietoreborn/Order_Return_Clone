import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { useDepot } from "@/app/depot-contexte";
import { aujourdhuiAParis, formaterDate } from "@/domaine/dates";
import { Bandeau } from "@/interface/composants/Bandeau";
import { Bouton } from "@/interface/composants/Bouton";
import { EnTeteCompact } from "@/interface/composants/EnTeteCompact";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { EtatVide } from "@/interface/composants/EtatVide";
import { Icone } from "@/interface/composants/Icone";
import { Lien } from "@/interface/composants/Lien";
import { initiales } from "@/interface/composants/Monogramme";
import { Squelette } from "@/interface/composants/Squelette";
import { libelleDelai, libelleFrais, libelleNature } from "./libelles-vendeur";
import { useToutesLesCommandes } from "./requetes";

function Ligne({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <p>
      <strong>{libelle}&nbsp;:</strong> {children}
    </p>
  );
}

function LienExterne({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="min-h-11 px-4 py-2.5 flex items-center justify-between text-body text-primary font-medium"
    >
      <span>{children}</span>
      <Icone icone={ExternalLink} className="w-4 h-4" />
    </a>
  );
}

const jours = (n: number) => `${n} ${n > 1 ? "jours" : "jour"}`;

/** Fiche d'un vendeur (vendeur-detail.html) : identité, politique, liens, archivage. */
export function Vendeur({ id }: { id: string }) {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const vendeur = useQuery({ queryKey: ["vendeur", id], queryFn: () => depot.lireVendeur(id) });
  const commandes = useToutesLesCommandes();
  const idTransporteur = vendeur.data?.transporteurHabituelId ?? null;
  const transporteur = useQuery({
    queryKey: ["transporteur", idTransporteur],
    queryFn: () => depot.lireTransporteur(idTransporteur!),
    enabled: idTransporteur !== null,
  });
  const archivage = useMutation({
    mutationFn: (archive: boolean) => depot.archiverVendeur(id, archive),
    onSuccess: () =>
      queryClient.invalidateQueries({
        predicate: (q) => ["vendeurs", "vendeur"].includes(String(q.queryKey[0])),
      }),
  });

  const retour = { libelle: "Vendeurs", vers: "/vendeurs" };
  if (vendeur.isPending)
    return (
      <>
        <EnTeteCompact retour={retour} titre="Vendeur" />
        <div className="p-4">
          <Squelette lignes={4} />
        </div>
      </>
    );
  if (vendeur.isError || vendeur.data === null)
    return (
      <>
        <EnTeteCompact retour={retour} titre="Vendeur" />
        <div className="p-4">
          {vendeur.isError ? (
            <ErreurDeChargement
              titre="Impossible de charger le vendeur"
              surReessayer={() => void vendeur.refetch()}
            />
          ) : (
            <EtatVide
              titre="Vendeur introuvable"
              action={{ libelle: "Voir les vendeurs", vers: "/vendeurs" }}
            />
          )}
        </div>
      </>
    );

  const v = vendeur.data;
  // Commandes où il est le site ou le vendeur, archivées comprises (vendeur-detail.html : « 3 commandes »).
  const n = commandes.donnees?.filter((c) => c.siteId === v.id || c.vendeurId === v.id).length;
  const nombre =
    n === undefined ? null : n === 0 ? "aucune commande" : n === 1 ? "1 commande" : `${n} commandes`;
  const sousTitre = [libelleNature(v.nature), v.domaine, nombre].filter(Boolean).join(" · ");
  const politiqueRenseignee =
    v.delaiRetourJours !== null || v.retourGratuit !== null || v.modesRetour.length > 0;
  return (
    <>
      <EnTeteCompact
        retour={retour}
        titre={v.nom}
        action={
          <Lien
            vers={`/vendeurs/${v.id}/modifier`}
            className="min-h-11 px-2 inline-flex items-center text-body font-medium text-primary"
          >
            Modifier
          </Lien>
        }
      />
      <div className="px-4 py-3 space-y-4">
        {v.archiveLe && (
          <Bandeau
            variante="information"
            titre={`Vendeur archivé le ${formaterDate(aujourdhuiAParis(new Date(v.archiveLe)), "court")}`}
          />
        )}
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="w-12 h-12 rounded-full bg-card text-foreground text-headline font-bold inline-flex items-center justify-center shrink-0"
            data-composant="monogramme"
            data-variante="fiche"
          >
            {initiales(v.nom)}
          </span>
          <div className="min-w-0">
            <h2 className="text-title font-bold text-foreground">{v.nom}</h2>
            <p className="text-footnote text-muted-foreground">{sousTitre}</p>
          </div>
        </div>
        <section className="rounded-lg bg-card p-4 space-y-2 text-subhead">
          <h3 className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">
            Politique de retour
          </h3>
          {!politiqueRenseignee && <p className="text-muted-foreground">Politique non renseignée.</p>}
          <Ligne libelle="Délai">{libelleDelai(v)}</Ligne>
          <Ligne libelle="Droit légal">{v.droitRetractationLegal ? "Oui" : "Non"}</Ligne>
          <Ligne libelle="Frais">{libelleFrais(v)}</Ligne>
          {v.delaiEnvoiJours !== null && (
            <Ligne libelle="Envoi">{jours(v.delaiEnvoiJours)} après la déclaration</Ligne>
          )}
          {v.delaiRemboursementJours !== null && (
            <Ligne libelle="Remboursement annoncé">Sous {jours(v.delaiRemboursementJours)}</Ligne>
          )}
          {transporteur.data && <Ligne libelle="Transporteur habituel">{transporteur.data.nom}</Ligne>}
          {v.delaisRappelJours && (
            <Ligne libelle="Rappels">
              bientôt à {jours(v.delaisRappelJours[0]!)}, urgent à {jours(v.delaisRappelJours[1]!)}
            </Ligne>
          )}
          {(v.politiqueVerifieeLe || v.politiqueSourceUrl) && (
            <p className="text-footnote text-muted-foreground pt-1 tabular-nums">
              {v.politiqueVerifieeLe && `Source vérifiée le ${formaterDate(v.politiqueVerifieeLe, "court")}`}
              {v.politiqueVerifieeLe && v.politiqueSourceUrl && " · "}
              {v.politiqueSourceUrl && (
                <a
                  href={v.politiqueSourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline inline-flex items-center gap-1"
                >
                  Source <Icone icone={ExternalLink} className="w-3.5 h-3.5" />
                </a>
              )}
            </p>
          )}
        </section>
        {(v.lienPortailRetour || v.serviceClientPage || v.serviceClientEmail || v.serviceClientTelephone) && (
          <section className="rounded-lg bg-card divide-y divide-border overflow-hidden">
            {v.lienPortailRetour && <LienExterne href={v.lienPortailRetour}>Portail de retour</LienExterne>}
            {v.serviceClientPage && <LienExterne href={v.serviceClientPage}>Service client</LienExterne>}
            {v.serviceClientEmail && (
              <LienExterne href={`mailto:${v.serviceClientEmail}`}>{v.serviceClientEmail}</LienExterne>
            )}
            {v.serviceClientTelephone && (
              <LienExterne href={`tel:${v.serviceClientTelephone.replace(/\s/g, "")}`}>
                {v.serviceClientTelephone}
              </LienExterne>
            )}
          </section>
        )}
        {v.notes && (
          <p className="rounded-lg bg-card p-4 text-subhead text-foreground whitespace-pre-line">{v.notes}</p>
        )}
        <Bouton
          variante="secondaire"
          chargement={archivage.isPending}
          onClick={() => archivage.mutate(!v.archiveLe)}
        >
          {v.archiveLe ? "Réactiver" : "Archiver"}
        </Bouton>
        {archivage.isError && (
          <Bandeau variante="erreur" titre="L'opération a échoué. Vérifiez votre connexion puis réessayez." />
        )}
      </div>
    </>
  );
}
