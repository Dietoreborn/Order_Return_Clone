import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { cles, useDepot } from "@/app/depot-contexte";
import { Bandeau } from "@/interface/composants/Bandeau";
import { Bouton } from "@/interface/composants/Bouton";
import { Champ } from "@/interface/composants/Champ";
import { EnTeteGrandTitre } from "@/interface/composants/EnTeteGrandTitre";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { EtatSauvegarde } from "@/interface/composants/EtatSauvegarde";
import { Squelette } from "@/interface/composants/Squelette";

/** Écran provisoire du lot 0 : preuve qu'une donnée écrite sur un appareil se relit sur l'autre. Retiré au lot 3. */
export function Sonde() {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const reglages = useQuery({ queryKey: cles.reglages, queryFn: () => depot.lireReglages() });
  const sauvegarde = useQuery({
    queryKey: cles.derniereSauvegarde,
    queryFn: () => depot.derniereSauvegarde(),
  });
  const [saisie, setSaisie] = useState<string | null>(null);

  const enregistrement = useMutation({
    mutationFn: (codePostal: string | null) => depot.enregistrerReglages({ codePostal }),
    onSuccess: (suivants) => {
      queryClient.setQueryData(cles.reglages, suivants);
      setSaisie(null);
    },
  });

  function envoyer(evenement: FormEvent) {
    evenement.preventDefault();
    const valeur = (saisie ?? reglages.data?.codePostal ?? "").trim();
    enregistrement.mutate(valeur === "" ? null : valeur);
  }

  return (
    <>
      <EnTeteGrandTitre titre="Sonde" surtitre="Écran provisoire, remplacé par « À traiter » au lot 3" />
      <div className="px-4 pb-4 space-y-4">
        {reglages.isPending && <Squelette />}
        {reglages.isError && (
          <ErreurDeChargement
            titre="Impossible de lire les réglages"
            surReessayer={() => void reglages.refetch()}
          />
        )}
        {reglages.isSuccess && (
          <form onSubmit={envoyer} className="rounded-lg bg-card p-4 space-y-3">
            <Champ
              libelle="Code postal de livraison"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={10}
              value={saisie ?? reglages.data.codePostal ?? ""}
              onChange={(e) => {
                setSaisie(e.target.value);
                enregistrement.reset();
              }}
            />
            <Bouton variante="principal" type="submit" chargement={enregistrement.isPending}>
              {enregistrement.isPending ? "Enregistrement…" : "Enregistrer"}
            </Bouton>
            {enregistrement.isSuccess && (
              <p role="status" className="text-footnote font-semibold text-success">
                Enregistré
              </p>
            )}
            {enregistrement.isError && (
              <Bandeau variante="erreur" titre="L'enregistrement a échoué. Réessaie." />
            )}
          </form>
        )}
        {sauvegarde.isSuccess && (
          <EtatSauvegarde derniere={sauvegarde.data} maintenant={sauvegarde.dataUpdatedAt} />
        )}
        {sauvegarde.isError && (
          <Bandeau variante="erreur" titre="Impossible de lire l'état de la sauvegarde." />
        )}
      </div>
    </>
  );
}
