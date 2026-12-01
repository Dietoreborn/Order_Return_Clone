import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { cles, useDepot } from "@/app/depot-contexte";
import { Bandeau } from "@/interface/composants/Bandeau";
import { Bouton } from "@/interface/composants/Bouton";
import { Champ } from "@/interface/composants/Champ";
import { EnTeteCompact } from "@/interface/composants/EnTeteCompact";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { Squelette } from "@/interface/composants/Squelette";
import { useReglages } from "./requetes";

/** Écran « Réglages » (reglages.html), partiel au lot 2 : le code postal de livraison (D7) ; le reste au lot 3. */
export function Reglages() {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const reglages = useReglages();
  const [saisie, setSaisie] = useState<string | null>(null);
  const enregistrement = useMutation({
    mutationFn: (codePostal: string | null) => depot.enregistrerReglages({ codePostal }),
    onSuccess: async () => {
      setSaisie(null);
      await queryClient.invalidateQueries({ queryKey: cles.reglages });
    },
  });
  const valeur = saisie ?? reglages.data?.codePostal ?? "";
  const invalide = valeur.trim() !== "" && !/^\d{5}$/.test(valeur.trim());

  return (
    <>
      <EnTeteCompact retour={{ libelle: "Plus", vers: "/plus" }} titre="Réglages" />
      <div className="px-4 py-3 space-y-4">
        {reglages.isPending && <Squelette lignes={2} />}
        {reglages.isError && (
          <ErreurDeChargement
            titre="Impossible de charger les réglages"
            surReessayer={() => void reglages.refetch()}
          />
        )}
        {reglages.isSuccess && (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (!invalide) enregistrement.mutate(valeur.trim() || null);
            }}
            className="rounded-lg bg-card p-4 space-y-4"
          >
            <Champ
              id="codePostal"
              libelle="Code postal de livraison"
              aide="Complète les liens de suivi des transporteurs qui le demandent ({code_postal})."
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={5}
              value={valeur}
              erreur={invalide ? "Cinq chiffres, par exemple 69003." : undefined}
              onChange={(e) => setSaisie(e.target.value)}
            />
            {enregistrement.isError && (
              <Bandeau variante="erreur" titre="Impossible d'enregistrer les réglages" />
            )}
            {enregistrement.isSuccess && saisie === null && (
              <p role="status" className="text-footnote font-medium text-success">
                Enregistré
              </p>
            )}
            <Bouton variante="principal" type="submit" chargement={enregistrement.isPending}>
              Enregistrer
            </Bouton>
          </form>
        )}
        <p className="px-1 text-caption text-muted-foreground">
          Les seuils des rappels et les délais de remboursement arrivent avec l'écran « À traiter ».
        </p>
      </div>
    </>
  );
}
