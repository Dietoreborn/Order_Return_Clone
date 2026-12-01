import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { cles, useDepot } from "@/app/depot-contexte";
import type { Reglages as ReglagesEnregistres } from "@/donnees/depot";
import { Bandeau } from "@/interface/composants/Bandeau";
import { Bouton } from "@/interface/composants/Bouton";
import { Champ } from "@/interface/composants/Champ";
import { EnTeteCompact } from "@/interface/composants/EnTeteCompact";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { Squelette } from "@/interface/composants/Squelette";
import { schemaReglages, versFormulaireReglages, type FormulaireReglages } from "@/schemas/reglages";
import { useReglages } from "./requetes";

function Formulaire({ reglages }: { reglages: ReglagesEnregistres }) {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormulaireReglages, unknown, ReglagesEnregistres>({
    resolver: zodResolver(schemaReglages),
    defaultValues: versFormulaireReglages(reglages),
  });
  // Relecture (cache périmé au montage, autre appareil) : le formulaire suit, sauf saisie en cours.
  const enregistres = JSON.stringify(reglages);
  useEffect(() => {
    if (!isDirty) reset(versFormulaireReglages(JSON.parse(enregistres) as ReglagesEnregistres));
  }, [enregistres]); // eslint-disable-line react-hooks/exhaustive-deps
  const enregistrement = useMutation({
    mutationFn: (r: ReglagesEnregistres) => depot.enregistrerReglages(r),
    onSuccess: async (enregistres) => {
      reset(versFormulaireReglages(enregistres));
      // Les seuils changent le classement de « À traiter » et les échéances affichées partout.
      await queryClient.invalidateQueries({ queryKey: cles.reglages });
    },
  });
  return (
    <form noValidate onSubmit={handleSubmit((r) => enregistrement.mutate(r))} className="space-y-4">
      <section className="rounded-lg bg-card p-4 space-y-4">
        <h2 className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">
          Seuils de « À traiter »
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <Champ
            id="seuilBientot"
            libelle="Seuil « Bientôt »"
            inputMode="numeric"
            suffixe="j"
            erreur={errors.seuilBientot?.message}
            {...register("seuilBientot")}
          />
          <Champ
            id="seuilUrgent"
            libelle="Seuil « Urgent »"
            inputMode="numeric"
            suffixe="j"
            erreur={errors.seuilUrgent?.message}
            {...register("seuilUrgent")}
          />
        </div>
        <p className="text-caption text-muted-foreground">
          Une échéance passe en «&nbsp;Bientôt&nbsp;», puis en «&nbsp;Urgent&nbsp;», à ce nombre de jours. Un
          vendeur peut avoir ses propres seuils.
        </p>
      </section>
      <section className="rounded-lg bg-card p-4 space-y-4">
        <h2 className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">
          Remboursements
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <Champ
            id="margeRemboursementJours"
            libelle="Retard toléré"
            inputMode="numeric"
            suffixe="j"
            erreur={errors.margeRemboursementJours?.message}
            {...register("margeRemboursementJours")}
          />
          <Champ
            id="delaiVerificationJours"
            libelle="Vérification"
            inputMode="numeric"
            suffixe="j"
            erreur={errors.delaiVerificationJours?.message}
            {...register("delaiVerificationJours")}
          />
        </div>
        <p className="text-caption text-muted-foreground">
          «&nbsp;Relancer&nbsp;» apparaît ce nombre de jours après la date de remboursement attendue ;
          «&nbsp;Vérifier&nbsp;», ce nombre de jours après l'e-mail de remboursement.
        </p>
      </section>
      <section className="rounded-lg bg-card p-4 space-y-4">
        <Champ
          id="codePostal"
          libelle="Code postal de livraison"
          aide="Complète les liens de suivi des transporteurs qui le demandent ({code_postal})."
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={5}
          erreur={errors.codePostal?.message}
          {...register("codePostal")}
        />
      </section>
      {enregistrement.isError && <Bandeau variante="erreur" titre="Impossible d'enregistrer les réglages" />}
      {enregistrement.isSuccess && !isDirty && (
        <p role="status" className="px-1 text-footnote font-medium text-success">
          Enregistré
        </p>
      )}
      <Bouton variante="principal" type="submit" chargement={enregistrement.isPending}>
        Enregistrer
      </Bouton>
    </form>
  );
}

/** Écran « Réglages » (reglages.html) ; « Heure d'envoi » masquée tant qu'il n'y a pas de notifications (plan, 7.7). */
export function Reglages() {
  const reglages = useReglages();
  return (
    <>
      <EnTeteCompact retour={{ libelle: "Plus", vers: "/plus" }} titre="Réglages" />
      <div className="px-4 py-3 space-y-4">
        {reglages.isPending && <Squelette lignes={4} />}
        {reglages.isError && (
          <ErreurDeChargement
            titre="Impossible de charger les réglages"
            surReessayer={() => void reglages.refetch()}
          />
        )}
        {reglages.isSuccess && <Formulaire reglages={reglages.data} />}
      </div>
    </>
  );
}
