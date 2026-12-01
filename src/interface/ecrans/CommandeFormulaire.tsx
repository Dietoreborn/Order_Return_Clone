import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Controller,
  FormProvider,
  useFieldArray,
  useForm,
  useFormContext,
  useWatch,
  type FieldErrors,
} from "react-hook-form";
import { cles, useDepot } from "@/app/depot-contexte";
import { aujourdhuiAParis } from "@/domaine/dates";
import { numeroReconnu } from "@/domaine/liens";
import type { Commande, Transporteur, Vendeur } from "@/donnees/depot";
import { Bandeau } from "@/interface/composants/Bandeau";
import { Bouton } from "@/interface/composants/Bouton";
import { Champ } from "@/interface/composants/Champ";
import { ControleSegmente } from "@/interface/composants/ControleSegmente";
import { DialogueDeConfirmation } from "@/interface/composants/DialogueDeConfirmation";
import { EnTeteDeFeuille } from "@/interface/composants/EnTeteDeFeuille";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { FeuilleBasDEcran } from "@/interface/composants/FeuilleBasDEcran";
import { Icone } from "@/interface/composants/Icone";
import { Interrupteur } from "@/interface/composants/Interrupteur";
import { useNaviguer } from "@/interface/composants/Lien";
import { ListeErreursValidation, type ErreurDeChamp } from "@/interface/composants/ListeErreursValidation";
import { SelecteurRecherche } from "@/interface/composants/SelecteurRecherche";
import { Squelette } from "@/interface/composants/Squelette";
import {
  articleVide,
  colisVide,
  formulaireCommandeVide,
  schemaCommande,
  versFormulaireCommande,
  type CommandeSaisie,
  type FormulaireCommande,
} from "@/schemas/commande";
import { formulaireVendeurVide, schemaVendeur } from "@/schemas/vendeur";
import { useTransporteursParId, useVendeursParId } from "./requetes";

const libellesCommande: Record<string, string> = {
  siteId: "Site",
  numero: "Numéro de commande",
  lien: "Page de la commande",
  dateCommande: "Date de commande",
  montantTotal: "Montant total",
  fraisLivraison: "Frais de livraison",
  devise: "Devise",
  dateLimiteAnnoncee: "Date limite annoncée",
  articles: "Articles",
};
const libellesArticle: Record<string, string> = {
  designation: "Désignation",
  quantite: "Quantité",
  prixUnitaire: "Prix unitaire",
  dateReception: "Date de réception",
  colis: "Colis",
};
const libellesColis: Record<string, string> = {
  urlRetrait: "Adresse de retrait",
  dateExpedition: "Date d'expédition",
  dateLivraisonPrevue: "Livraison prévue",
  dateReception: "Date de réception",
};

/** Identifiant DOM d'un champ : « articles.0.designation » → « articles-0-designation ». */
const idDe = (chemin: string) => chemin.replaceAll(".", "-");

/** Toutes les erreurs, sous-listes comprises, pour la liste en tête du formulaire. */
function listerErreurs(errors: FieldErrors<FormulaireCommande>): ErreurDeChamp[] {
  const liste: ErreurDeChamp[] = [];
  for (const [champ, e] of Object.entries(errors)) {
    if (!e) continue;
    if ((champ === "articles" || champ === "colis") && Array.isArray(e)) {
      e.forEach((ligne: Record<string, { message?: string }> | undefined, i: number) => {
        for (const [sousChamp, se] of Object.entries(ligne ?? {})) {
          if (!se?.message) continue;
          const nom = champ === "articles" ? `Article ${i + 1}` : `Colis ${i + 1}`;
          const libelles = champ === "articles" ? libellesArticle : libellesColis;
          liste.push({
            champ: idDe(`${champ}.${i}.${sousChamp}`),
            libelle: `${nom} — ${libelles[sousChamp] ?? sousChamp}`,
            message: se.message,
          });
        }
      });
    } else if ("message" in e && e.message) {
      liste.push({
        champ: idDe(champ),
        libelle: libellesCommande[champ] ?? champ,
        message: String(e.message),
      });
    }
  }
  return liste;
}

function Section({ titre, action, children }: { titre: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg bg-card p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">{titre}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function BoutonRetirer({ libelle, surClic }: { libelle: string; surClic: () => void }) {
  return (
    <button
      type="button"
      aria-label={libelle}
      onClick={surClic}
      className="min-h-11 min-w-11 inline-flex items-center justify-center text-destructive"
    >
      <Icone icone={Trash2} className="w-4 h-4" />
    </button>
  );
}

/** Création d'un vendeur sans quitter la commande (E8) : nom et site web ; la fiche se complète plus tard. */
function FeuilleNouveauVendeur({
  nom,
  surFermer,
  surCree,
}: {
  nom: string | null;
  surFermer: () => void;
  surCree: (v: Vendeur) => void;
}) {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const [valeurs, setValeurs] = useState({ nom: nom ?? "", siteWeb: "" });
  const creation = useMutation({
    mutationFn: () =>
      depot.enregistrerVendeur(schemaVendeur.parse({ ...formulaireVendeurVide(), ...valeurs })),
    onSuccess: async (v) => {
      await queryClient.invalidateQueries({ predicate: (q) => String(q.queryKey[0]) === "vendeurs" });
      surCree(v);
    },
  });
  return (
    <FeuilleBasDEcran ouverte={nom !== null} titre="Nouveau vendeur" surFermer={surFermer}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valeurs.nom.trim()) creation.mutate();
        }}
        className="space-y-4"
      >
        <Champ
          id="nouveau-vendeur-nom"
          libelle="Nom du vendeur"
          value={valeurs.nom}
          erreur={valeurs.nom.trim() ? undefined : "Le nom est obligatoire."}
          onChange={(e) => setValeurs({ ...valeurs, nom: e.target.value })}
        />
        <Champ
          id="nouveau-vendeur-site"
          libelle="Site web"
          type="url"
          inputMode="url"
          placeholder="https://"
          value={valeurs.siteWeb}
          onChange={(e) => setValeurs({ ...valeurs, siteWeb: e.target.value })}
        />
        <p className="text-caption text-muted-foreground">
          Sa politique de retour se complète ensuite dans Plus → Vendeurs.
        </p>
        {creation.isError && <Bandeau variante="erreur" titre="Impossible de créer le vendeur" />}
        <Bouton variante="principal" type="submit" chargement={creation.isPending}>
          Créer le vendeur
        </Bouton>
      </form>
    </FeuilleBasDEcran>
  );
}

function SousFormulaireArticle({
  index,
  aujourdhui,
  optionsColis,
  surRetirer,
  surScinder,
}: {
  index: number;
  aujourdhui: string;
  optionsColis: { id: string; nom: string }[];
  surRetirer: (() => void) | null;
  surScinder: () => void;
}) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<FormulaireCommande>();
  const statut = useWatch({ control, name: `articles.${index}.statut` });
  const quantite = useWatch({ control, name: `articles.${index}.quantite` });
  const e = errors.articles?.[index];
  const chemin = (champ: string) => idDe(`articles.${index}.${champ}`);
  return (
    <fieldset className="rounded-md border border-border p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <legend className="text-subhead font-semibold text-foreground">Article {index + 1}</legend>
        <div className="flex items-center">
          {Number(quantite) > 1 && (
            <button
              type="button"
              onClick={surScinder}
              className="min-h-11 px-2 text-subhead font-semibold text-primary"
            >
              Scinder
            </button>
          )}
          {surRetirer && <BoutonRetirer libelle={`Retirer l'article ${index + 1}`} surClic={surRetirer} />}
        </div>
      </div>
      <Champ
        id={chemin("designation")}
        libelle="Désignation"
        erreur={e?.designation?.message}
        {...register(`articles.${index}.designation`)}
      />
      <div className="grid grid-cols-2 gap-3">
        <Champ id={chemin("reference")} libelle="Référence" {...register(`articles.${index}.reference`)} />
        <Champ id={chemin("variante")} libelle="Variante" {...register(`articles.${index}.variante`)} />
        <Champ
          id={chemin("quantite")}
          libelle="Quantité"
          inputMode="numeric"
          erreur={e?.quantite?.message}
          {...register(`articles.${index}.quantite`)}
        />
        <Champ
          id={chemin("prixUnitaire")}
          libelle="Prix unitaire"
          inputMode="decimal"
          suffixe="€"
          erreur={e?.prixUnitaire?.message}
          {...register(`articles.${index}.prixUnitaire`)}
        />
      </div>
      <div className="space-y-1.5">
        <span className="block text-footnote font-semibold text-foreground">Statut</span>
        <ControleSegmente
          libelle={`Statut de l'article ${index + 1}`}
          colonnes={2}
          valeur={statut}
          surChangement={(v) => {
            setValue(`articles.${index}.statut`, v as FormulaireCommande["articles"][number]["statut"], {
              shouldDirty: true,
            });
            if (v === "recu" || v === "conserve") setValue(`articles.${index}.dateReception`, aujourdhui);
          }}
          options={[
            { valeur: "attendu", libelle: "Attendu" },
            { valeur: "recu", libelle: "Reçu" },
            { valeur: "annule", libelle: "Annulé" },
            { valeur: "conserve", libelle: "Conservé" },
          ]}
        />
      </div>
      {(statut === "recu" || statut === "conserve") && (
        <Champ
          id={chemin("dateReception")}
          libelle="Date de réception"
          type="date"
          max={aujourdhui}
          erreur={e?.dateReception?.message}
          {...register(`articles.${index}.dateReception`)}
        />
      )}
      {optionsColis.length > 0 && (
        <Controller
          control={control}
          name={`articles.${index}.colis`}
          render={({ field }) => (
            <SelecteurRecherche
              key={`${field.value}-${optionsColis.map((o) => o.nom).join()}`}
              libelle={`Colis de l'article ${index + 1}`}
              options={optionsColis}
              valeur={field.value || null}
              surChoix={(id) => field.onChange(id ?? "")}
            />
          )}
        />
      )}
      <Controller
        control={control}
        name={`articles.${index}.excluRetractation`}
        render={({ field }) => (
          <Interrupteur
            libelle="Exclu du droit de rétractation"
            aide="Produit personnalisé, descellé, périssable…"
            coche={field.value}
            surChangement={field.onChange}
          />
        )}
      />
    </fieldset>
  );
}

function SousFormulaireColis({
  index,
  transporteurs,
  surRetirer,
}: {
  index: number;
  transporteurs: Transporteur[];
  surRetirer: () => void;
}) {
  const {
    register,
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext<FormulaireCommande>();
  const [propose, setPropose] = useState(false);
  const transporteurId = useWatch({ control, name: `colis.${index}.transporteurId` });
  const nom = transporteurs.find((t) => t.id === transporteurId)?.nom;
  const e = errors.colis?.[index];
  const chemin = (champ: string) => idDe(`colis.${index}.${champ}`);
  const numero = register(`colis.${index}.numeroSuivi`, {
    onChange: (evenement: { target: { value: string } }) => {
      if (getValues(`colis.${index}.transporteurId`) && !propose) return;
      const reconnu = transporteurs.find(
        (t) => numeroReconnu(t.motifNumero, evenement.target.value) === true,
      );
      if (reconnu) {
        setValue(`colis.${index}.transporteurId`, reconnu.id, { shouldDirty: true });
        setPropose(true);
      }
    },
  });
  return (
    <fieldset className="rounded-md border border-border p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <legend className="text-subhead font-semibold text-foreground">
          Colis {index + 1}
          {nom ? ` · ${nom}` : ""}
          {nom && propose ? " (reconnu)" : ""}
        </legend>
        <BoutonRetirer libelle={`Retirer le colis ${index + 1}`} surClic={surRetirer} />
      </div>
      <Champ id={chemin("numeroSuivi")} libelle="Numéro de suivi" autoComplete="off" {...numero} />
      <Controller
        control={control}
        name={`colis.${index}.transporteurId`}
        render={({ field }) => (
          <SelecteurRecherche
            key={field.value || "aucun"}
            libelle={`Transporteur du colis ${index + 1}`}
            options={transporteurs.map((t) => ({ id: t.id, nom: t.nom }))}
            valeur={field.value || null}
            surChoix={(id) => {
              setPropose(false);
              field.onChange(id ?? "");
            }}
          />
        )}
      />
      {propose && nom && (
        <p className="text-caption text-muted-foreground">Transporteur proposé d'après le numéro de suivi.</p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Champ
          id={chemin("dateExpedition")}
          libelle="Expédié le"
          type="date"
          erreur={e?.dateExpedition?.message}
          {...register(`colis.${index}.dateExpedition`)}
        />
        <Champ
          id={chemin("dateLivraisonPrevue")}
          libelle="Livraison prévue"
          type="date"
          erreur={e?.dateLivraisonPrevue?.message}
          {...register(`colis.${index}.dateLivraisonPrevue`)}
        />
      </div>
      <Champ
        id={chemin("urlRetrait")}
        libelle="Adresse du code de retrait"
        aide="Page du QR code ou du code de retrait en point relais."
        type="url"
        inputMode="url"
        placeholder="https://"
        erreur={e?.urlRetrait?.message}
        {...register(`colis.${index}.urlRetrait`)}
      />
      <Champ
        id={chemin("codePostal")}
        libelle="Code postal de livraison"
        aide="Seulement s'il diffère de celui des réglages."
        inputMode="numeric"
        {...register(`colis.${index}.codePostal`)}
      />
    </fieldset>
  );
}

function Formulaire({
  commande,
  vendeurs,
  transporteurs,
}: {
  commande: Commande | null;
  vendeurs: Vendeur[];
  transporteurs: Transporteur[];
}) {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const naviguer = useNaviguer();
  const aujourdhui = aujourdhuiAParis(new Date());
  const methodes = useForm<FormulaireCommande, unknown, CommandeSaisie>({
    resolver: zodResolver(schemaCommande),
    defaultValues: commande ? versFormulaireCommande(commande) : formulaireCommandeVide(aujourdhui),
  });
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isSubmitted, isDirty },
  } = methodes;
  const articles = useFieldArray({ control, name: "articles" });
  const colis = useFieldArray({ control, name: "colis" });
  const colisSaisis = useWatch({ control, name: "colis" });
  const [abandon, setAbandon] = useState(false);
  const [creation, setCreation] = useState<{ nom: string; champ: "siteId" | "vendeurId" } | null>(null);

  const enregistrement = useMutation({
    mutationFn: (saisie: CommandeSaisie) =>
      depot.enregistrerCommande(commande ? { ...saisie, id: commande.id } : saisie),
    onSuccess: async (enregistree) => {
      await queryClient.invalidateQueries({
        predicate: (q) => ["commandes", "commande"].includes(String(q.queryKey[0])),
      });
      naviguer(`/commandes/${enregistree.id}`);
    },
  });
  const quitter = () => naviguer(commande ? `/commandes/${commande.id}` : "/commandes");
  const optionsVendeurs = vendeurs.map((v) => ({ id: v.id, nom: v.nom }));
  const optionsColis = colisSaisis.map((k, i) => ({
    id: k.cle,
    nom: [`Colis ${i + 1}`, transporteurs.find((t) => t.id === k.transporteurId)?.nom, k.numeroSuivi]
      .filter(Boolean)
      .join(" · "),
  }));
  const erreurs = listerErreurs(errors);

  function scinder(index: number) {
    const ligne = getValues(`articles.${index}`);
    const total = Number(ligne.quantite);
    const part = Math.floor(total / 2);
    setValue(`articles.${index}.quantite`, String(total - part), { shouldDirty: true });
    articles.insert(index + 1, { ...ligne, id: "", quantite: String(part) });
  }

  function retirerColis(index: number) {
    const cle = getValues(`colis.${index}.cle`);
    getValues("articles").forEach((a, i) => {
      if (a.colis === cle) setValue(`articles.${i}.colis`, "");
    });
    colis.remove(index);
  }

  return (
    <FormProvider {...methodes}>
      <EnTeteDeFeuille
        titre={commande ? "Modifier la commande" : "Nouvelle commande"}
        surAnnuler={() => (isDirty ? setAbandon(true) : quitter())}
        enregistrer={{ formulaire: "formulaire-commande", chargement: enregistrement.isPending }}
      />
      <form
        id="formulaire-commande"
        noValidate
        onSubmit={handleSubmit((saisie) => enregistrement.mutate(saisie))}
        className="px-4 py-3 space-y-4"
      >
        {isSubmitted && <ListeErreursValidation erreurs={erreurs} />}
        {enregistrement.isError && (
          <Bandeau variante="erreur" titre="Impossible d'enregistrer la commande">
            <p>Vérifiez votre connexion puis réessayez.</p>
          </Bandeau>
        )}

        <Section titre="Commande">
          <div id="siteId" tabIndex={-1} className="space-y-1.5">
            <Controller
              control={control}
              name="siteId"
              render={({ field }) => (
                <SelecteurRecherche
                  key={`${field.value}-${optionsVendeurs.length}`}
                  libelle="Site"
                  options={optionsVendeurs}
                  valeur={field.value || null}
                  surChoix={(id) => field.onChange(id ?? "")}
                  surCreer={(nom) => setCreation({ nom, champ: "siteId" })}
                />
              )}
            />
            {errors.siteId?.message && (
              <p className="text-caption font-medium text-destructive">{errors.siteId.message}</p>
            )}
          </div>
          <Controller
            control={control}
            name="vendeurId"
            render={({ field }) => (
              <SelecteurRecherche
                key={`${field.value}-${optionsVendeurs.length}`}
                libelle="Vendu par (place de marché)"
                options={optionsVendeurs}
                valeur={field.value || null}
                surChoix={(id) => field.onChange(id ?? "")}
                surCreer={(nom) => setCreation({ nom, champ: "vendeurId" })}
              />
            )}
          />
          <p className="text-caption text-muted-foreground">
            Laissez « Vendu par » vide si le site vend lui-même : sa politique de retour s'applique.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Champ id="numero" libelle="Numéro de commande" autoComplete="off" {...register("numero")} />
            <Champ
              id="dateCommande"
              libelle="Date de commande"
              type="date"
              max={aujourdhui}
              erreur={errors.dateCommande?.message}
              {...register("dateCommande")}
            />
            <Champ
              id="montantTotal"
              libelle="Montant total"
              inputMode="decimal"
              suffixe="€"
              erreur={errors.montantTotal?.message}
              {...register("montantTotal")}
            />
            <Champ
              id="fraisLivraison"
              libelle="Frais de livraison"
              inputMode="decimal"
              suffixe="€"
              erreur={errors.fraisLivraison?.message}
              {...register("fraisLivraison")}
            />
          </div>
          <Champ
            id="lien"
            libelle="Page de la commande"
            type="url"
            inputMode="url"
            placeholder="https://"
            erreur={errors.lien?.message}
            {...register("lien")}
          />
          <div className="grid grid-cols-2 gap-3">
            <Champ
              id="devise"
              libelle="Devise"
              autoCapitalize="characters"
              erreur={errors.devise?.message}
              {...register("devise")}
            />
            <Champ
              id="dateLimiteAnnoncee"
              libelle="Date limite annoncée"
              type="date"
              erreur={errors.dateLimiteAnnoncee?.message}
              {...register("dateLimiteAnnoncee")}
            />
          </div>
          <p className="text-caption text-muted-foreground">
            Date limite annoncée : seulement si le vendeur en donne une ; elle remplace son délai commercial.
          </p>
        </Section>

        <Section titre={`Articles (${articles.fields.length})`}>
          {errors.articles?.root?.message || errors.articles?.message ? (
            <p id="articles" tabIndex={-1} className="text-caption font-medium text-destructive">
              {errors.articles?.root?.message ?? errors.articles?.message}
            </p>
          ) : null}
          {articles.fields.map((f, i) => (
            <SousFormulaireArticle
              key={f.id}
              index={i}
              aujourdhui={aujourdhui}
              optionsColis={optionsColis}
              surRetirer={articles.fields.length > 1 ? () => articles.remove(i) : null}
              surScinder={() => scinder(i)}
            />
          ))}
          <Bouton variante="discret" icone={Plus} onClick={() => articles.append(articleVide())}>
            Ajouter un article
          </Bouton>
        </Section>

        <Section titre={`Colis (${colis.fields.length})`}>
          {colis.fields.map((f, i) => (
            <SousFormulaireColis
              key={f.id}
              index={i}
              transporteurs={transporteurs}
              surRetirer={() => retirerColis(i)}
            />
          ))}
          <Bouton
            variante="discret"
            icone={Plus}
            onClick={() => {
              const cle = `nouveau-${crypto.randomUUID()}`;
              colis.append(colisVide(cle));
              // Un premier colis reçoit d'office les articles qui n'en ont pas.
              if (colis.fields.length === 0)
                getValues("articles").forEach((a, i) => {
                  if (!a.colis) setValue(`articles.${i}.colis`, cle);
                });
            }}
          >
            Ajouter un colis
          </Bouton>
        </Section>

        <Section titre="Notes">
          <Champ id="notes" libelle="Notes" multiligne {...register("notes")} />
        </Section>
      </form>

      <FeuilleNouveauVendeur
        key={creation?.nom ?? "ferme"}
        nom={creation?.nom ?? null}
        surFermer={() => setCreation(null)}
        surCree={(v) => {
          if (creation) setValue(creation.champ, v.id, { shouldDirty: true });
          setCreation(null);
        }}
      />
      <DialogueDeConfirmation
        ouvert={abandon}
        titre="Abandonner les modifications ?"
        texte="Les champs saisis ne seront pas enregistrés."
        libelleConfirmer="Abandonner"
        libelleAnnuler="Continuer l'édition"
        surFermer={() => setAbandon(false)}
        surConfirmer={quitter}
      />
    </FormProvider>
  );
}

/** Formulaire d'une commande, onglet « Manuel » (commande-formulaire.html) ; « JSON IA » au lot 4 (D5). */
export function CommandeFormulaire({ id }: { id?: string }) {
  const depot = useDepot();
  const naviguer = useNaviguer();
  const commande = useQuery({
    queryKey: [...cles.commande, id ?? null],
    queryFn: () => (id ? depot.lireCommande(id) : Promise.resolve(null)),
  });
  const vendeurs = useVendeursParId();
  const transporteurs = useTransporteursParId();
  const titre = id ? "Modifier la commande" : "Nouvelle commande";
  const retour = () => naviguer(id ? `/commandes/${id}` : "/commandes");
  if (commande.isError || vendeurs.erreur || transporteurs.erreur)
    return (
      <>
        <EnTeteDeFeuille titre={titre} surAnnuler={retour} />
        <div className="p-4">
          <ErreurDeChargement
            titre="Impossible de charger le formulaire"
            surReessayer={() => {
              void commande.refetch();
              vendeurs.reessayer();
              transporteurs.reessayer();
            }}
          />
        </div>
      </>
    );
  if (commande.isPending || vendeurs.enCours || transporteurs.enCours)
    return (
      <>
        <EnTeteDeFeuille titre={titre} surAnnuler={retour} />
        <div className="p-4">
          <Squelette lignes={5} />
        </div>
      </>
    );
  // Vendeurs et transporteurs actifs, plus ceux, archivés depuis, que la commande désigne encore.
  const c = commande.data;
  const utilises = (ids: (string | null)[]) => new Set(ids.filter((x): x is string => x !== null));
  const vendeursUtilises = utilises(c ? [c.siteId, c.vendeurId] : []);
  const transporteursUtilises = utilises(c ? c.colis.map((k) => k.transporteurId) : []);
  return (
    <Formulaire
      commande={c}
      vendeurs={[...(vendeurs.donnees?.values() ?? [])].filter(
        (v) => !v.archiveLe || vendeursUtilises.has(v.id),
      )}
      transporteurs={[...(transporteurs.donnees?.values() ?? [])].filter(
        (t) => !t.archiveLe || transporteursUtilises.has(t.id),
      )}
    />
  );
}
