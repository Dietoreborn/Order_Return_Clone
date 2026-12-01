import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { cles, useDepot } from "@/app/depot-contexte";
import { lienDeSuivi, numeroReconnu } from "@/domaine/liens";
import type { Transporteur } from "@/donnees/depot";
import { Bandeau } from "@/interface/composants/Bandeau";
import { Bouton } from "@/interface/composants/Bouton";
import { Champ } from "@/interface/composants/Champ";
import { EnTeteDeFeuille } from "@/interface/composants/EnTeteDeFeuille";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { Icone } from "@/interface/composants/Icone";
import { useNaviguer } from "@/interface/composants/Lien";
import { ListeErreursValidation } from "@/interface/composants/ListeErreursValidation";
import { Squelette } from "@/interface/composants/Squelette";
import {
  formulaireTransporteurVide,
  schemaTransporteur,
  versFormulaireTransporteur,
  type FormulaireTransporteur,
  type TransporteurSaisi,
} from "@/schemas/transporteur";

const libelles: Record<keyof FormulaireTransporteur, string> = {
  nom: "Nom",
  modeleUrlSuivi: "Modèle d'adresse de suivi",
  motifNumero: "Motif du numéro",
  serviceClient: "Service client",
  notes: "Notes",
};

/** Essai de reconnaissance : le motif reconnaît-il le numéro, et quel lien de suivi en sort-il ? */
function Essai({ modele, motif, codePostal }: { modele: string; motif: string; codePostal: string | null }) {
  const [numero, setNumero] = useState("");
  const modeleValide = /^https?:\/\//i.test(modele.trim()) && modele.includes("{numero}");
  const reconnu = numero.trim() ? numeroReconnu(motif.trim() || null, numero) : null;
  const lien = modeleValide && numero.trim() ? lienDeSuivi(modele, numero, codePostal) : null;
  return (
    <section className="rounded-lg bg-card p-3.5 space-y-2">
      <h2 className="text-caption font-semibold uppercase text-muted-foreground">Essai de reconnaissance</h2>
      <Champ
        libelle="Numéro d'essai"
        className="font-mono"
        value={numero}
        onChange={(e) => setNumero(e.target.value)}
      />
      {reconnu !== null && (
        <p className="text-footnote font-mono text-foreground">
          {numero.trim()}&nbsp;:{" "}
          <strong className={reconnu ? "text-success" : "text-destructive"}>
            {reconnu ? "reconnu" : "non reconnu"}
          </strong>
        </p>
      )}
      {lien && "url" in lien && (
        <>
          <p className="text-caption text-muted-foreground break-all">{lien.url}</p>
          <a
            href={lien.url}
            target="_blank"
            rel="noreferrer"
            className="min-h-11 px-4 rounded-full text-primary text-subhead font-semibold inline-flex items-center gap-1"
          >
            <span>Tester le lien</span>
            <Icone icone={ExternalLink} className="w-4 h-4" />
          </a>
        </>
      )}
      {lien && "erreur" in lien && lien.erreur === "code_postal_manquant" && (
        <Bandeau variante="attention" titre="Le modèle demande un code postal">
          <p>Renseignez votre code postal de livraison pour construire le lien.</p>
        </Bandeau>
      )}
    </section>
  );
}

function Formulaire({
  transporteur,
  codePostal,
}: {
  transporteur: Transporteur | null;
  codePostal: string | null;
}) {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const naviguer = useNaviguer();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitted },
  } = useForm<FormulaireTransporteur, unknown, TransporteurSaisi>({
    resolver: zodResolver(schemaTransporteur),
    defaultValues: transporteur ? versFormulaireTransporteur(transporteur) : formulaireTransporteurVide(),
  });
  const [modele, motif] = useWatch({ control, name: ["modeleUrlSuivi", "motifNumero"] });
  const rafraichir = () =>
    queryClient.invalidateQueries({
      predicate: (q) => ["transporteurs", "transporteur"].includes(String(q.queryKey[0])),
    });
  const enregistrement = useMutation({
    mutationFn: (saisi: TransporteurSaisi) =>
      depot.enregistrerTransporteur(transporteur ? { ...saisi, id: transporteur.id } : saisi),
    onSuccess: async () => {
      await rafraichir();
      naviguer("/transporteurs");
    },
  });
  const archivage = useMutation({
    mutationFn: (archive: boolean) => depot.archiverTransporteur(transporteur!.id, archive),
    onSuccess: async () => {
      await rafraichir();
      naviguer("/transporteurs");
    },
  });
  const erreurs = (Object.keys(errors) as (keyof FormulaireTransporteur)[])
    .filter((champ) => errors[champ]?.message)
    .map((champ) => ({ champ, libelle: libelles[champ], message: String(errors[champ]?.message) }));

  return (
    <>
      <EnTeteDeFeuille
        titre={transporteur?.nom ?? "Nouveau transporteur"}
        surAnnuler={() => naviguer("/transporteurs")}
        enregistrer={{ formulaire: "formulaire-transporteur", chargement: enregistrement.isPending }}
      />
      <form
        id="formulaire-transporteur"
        noValidate
        onSubmit={handleSubmit((saisi) => enregistrement.mutate(saisi))}
        className="px-4 py-3 space-y-3"
      >
        {isSubmitted && <ListeErreursValidation erreurs={erreurs} />}
        {enregistrement.isError && (
          <Bandeau variante="erreur" titre="Impossible d'enregistrer">
            <p>Vérifiez votre connexion puis réessayez.</p>
          </Bandeau>
        )}
        {transporteur?.archiveLe && <Bandeau variante="information" titre="Transporteur archivé" />}
        <div className="rounded-lg bg-card p-4 space-y-4">
          <Champ
            id="nom"
            libelle="Nom"
            autoComplete="off"
            erreur={errors.nom?.message}
            {...register("nom")}
          />
          <Champ
            id="modeleUrlSuivi"
            libelle="Modèle d'adresse de suivi"
            type="url"
            inputMode="url"
            className="font-mono"
            aide="{numero} est remplacé par le numéro de suivi, {code_postal} par votre code postal."
            erreur={errors.modeleUrlSuivi?.message}
            {...register("modeleUrlSuivi")}
          />
          <Champ
            id="motifNumero"
            libelle="Motif du numéro"
            className="font-mono"
            aide="Expression régulière qui reconnaît les numéros de ce transporteur (facultatif)."
            erreur={errors.motifNumero?.message}
            {...register("motifNumero")}
          />
        </div>
        <Essai modele={modele} motif={motif} codePostal={codePostal} />
        <div className="space-y-3">
          <Champ id="serviceClient" libelle="Service client" {...register("serviceClient")} />
          <Champ id="notes" libelle="Notes" multiligne {...register("notes")} />
        </div>
        {transporteur && (
          <Bouton
            variante="secondaire"
            chargement={archivage.isPending}
            onClick={() => archivage.mutate(!transporteur.archiveLe)}
          >
            {transporteur.archiveLe ? "Réactiver" : "Archiver"}
          </Bouton>
        )}
      </form>
    </>
  );
}

/** Formulaire d'un transporteur, onglet « Manuel » (transporteur-formulaire.html) ; « JSON IA » au lot 6. */
export function TransporteurFormulaire({ id }: { id?: string }) {
  const depot = useDepot();
  const naviguer = useNaviguer();
  const transporteur = useQuery({
    queryKey: ["transporteur", id ?? null],
    queryFn: () => (id ? depot.lireTransporteur(id) : Promise.resolve(null)),
  });
  const reglages = useQuery({ queryKey: cles.reglages, queryFn: () => depot.lireReglages() });
  const titre = id ? "Transporteur" : "Nouveau transporteur";
  if (transporteur.isError || reglages.isError)
    return (
      <>
        <EnTeteDeFeuille titre={titre} surAnnuler={() => naviguer("/transporteurs")} />
        <div className="p-4">
          <ErreurDeChargement
            titre="Impossible de charger le formulaire"
            surReessayer={() => void Promise.all([transporteur.refetch(), reglages.refetch()])}
          />
        </div>
      </>
    );
  if (transporteur.isPending || reglages.isPending)
    return (
      <>
        <EnTeteDeFeuille titre={titre} surAnnuler={() => naviguer("/transporteurs")} />
        <div className="p-4">
          <Squelette />
        </div>
      </>
    );
  return <Formulaire transporteur={transporteur.data} codePostal={reglages.data.codePostal} />;
}
