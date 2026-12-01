import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { createContext, useContext, useState, type ReactNode } from "react";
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
import { aujourdhuiAParis, formaterDate, lireDate } from "@/domaine/dates";
import { analyserCommande, type AnalyseCommande } from "@/import-ia/analyse-commande";
import { genererPrompt } from "@/import-ia/prompts";
import { numeroReconnu } from "@/domaine/liens";
import type { Commande, Transporteur, Vendeur } from "@/donnees/depot";
import { ApercuDesChangements } from "@/interface/composants/ApercuDesChangements";
import { Bandeau } from "@/interface/composants/Bandeau";
import { Bouton } from "@/interface/composants/Bouton";
import { Champ } from "@/interface/composants/Champ";
import { ControleSegmente } from "@/interface/composants/ControleSegmente";
import { DialogueDeConfirmation } from "@/interface/composants/DialogueDeConfirmation";
import { EnTeteDeFeuille } from "@/interface/composants/EnTeteDeFeuille";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { EtapesJsonIa } from "@/interface/composants/EtapesJsonIa";
import { FeuilleBasDEcran } from "@/interface/composants/FeuilleBasDEcran";
import { Icone } from "@/interface/composants/Icone";
import {
  IndicateurDeRapprochement,
  type LigneDeRapprochement,
} from "@/interface/composants/IndicateurDeRapprochement";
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
import { useToutesLesCommandes, useTransporteursParId, useVendeursParId } from "./requetes";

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

/** Champs remplis par l'import IA (« numero », « articles.0.prixUnitaire ») : ils portent la mention. */
const PreRemplis = createContext<(nom: string) => boolean>(() => false);

const consigneCommande =
  "Donnez-le à votre IA, puis collez juste après l'e-mail de confirmation ou d'expédition (copié en entier), joignez une capture d'écran ou donnez l'adresse de la page de la commande.";

/** Valeur de l'aperçu des changements : dates au format du design (« 13/01/2027 »). */
const lisible = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? formaterDate(lireDate(v), "court") : v);

type ResultatImport = Extract<AnalyseCommande<Vendeur, Transporteur>, { ok: true }>;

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
  siteWeb = "",
  surFermer,
  surCree,
}: {
  nom: string | null;
  /** Pré-rempli d'après le domaine lu par l'import IA. */
  siteWeb?: string;
  surFermer: () => void;
  surCree: (v: Vendeur) => void;
}) {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const [valeurs, setValeurs] = useState({ nom: nom ?? "", siteWeb });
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
  const pre = useContext(PreRemplis);
  const preA = (champ: string) => pre(`articles.${index}.${champ}`);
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
        preRempli={preA("designation")}
        erreur={e?.designation?.message}
        {...register(`articles.${index}.designation`)}
      />
      <div className="grid grid-cols-2 gap-3">
        <Champ
          id={chemin("reference")}
          libelle="Référence"
          preRempli={preA("reference")}
          {...register(`articles.${index}.reference`)}
        />
        <Champ
          id={chemin("variante")}
          libelle="Variante"
          preRempli={preA("variante")}
          {...register(`articles.${index}.variante`)}
        />
        <Champ
          id={chemin("quantite")}
          libelle="Quantité"
          inputMode="numeric"
          preRempli={preA("quantite")}
          erreur={e?.quantite?.message}
          {...register(`articles.${index}.quantite`)}
        />
        <Champ
          id={chemin("prixUnitaire")}
          libelle="Prix unitaire"
          inputMode="decimal"
          suffixe="€"
          preRempli={preA("prixUnitaire")}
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
  const pre = useContext(PreRemplis);
  const preK = (champ: string) => pre(`colis.${index}.${champ}`);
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
      <Champ
        id={chemin("numeroSuivi")}
        libelle="Numéro de suivi"
        autoComplete="off"
        preRempli={preK("numeroSuivi")}
        {...numero}
      />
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
          preRempli={preK("dateExpedition")}
          erreur={e?.dateExpedition?.message}
          {...register(`colis.${index}.dateExpedition`)}
        />
        <Champ
          id={chemin("dateLivraisonPrevue")}
          libelle="Livraison prévue"
          type="date"
          preRempli={preK("dateLivraisonPrevue")}
          erreur={e?.dateLivraisonPrevue?.message}
          {...register(`colis.${index}.dateLivraisonPrevue`)}
        />
      </div>
      <Champ
        id={chemin("urlRetrait")}
        libelle="Adresse du code de retrait"
        preRempli={preK("urlRetrait")}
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
  commandes,
}: {
  commande: Commande | null;
  vendeurs: Vendeur[];
  transporteurs: Transporteur[];
  commandes: Commande[];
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
    reset,
    formState: { errors, isSubmitted, isDirty },
  } = methodes;
  const articles = useFieldArray({ control, name: "articles" });
  const colis = useFieldArray({ control, name: "colis" });
  const colisSaisis = useWatch({ control, name: "colis" });
  const [abandon, setAbandon] = useState(false);
  const [creation, setCreation] = useState<{
    nom: string;
    siteWeb?: string;
    champ: "siteId" | "vendeurId";
  } | null>(null);

  // Onglet « JSON IA » (plan, section 6 ; lot 4) : l'ajout s'ouvre dessus, comme dans le design.
  const [mode, setMode] = useState<"manuel" | "json">(commande ? "manuel" : "json");
  const [erreursJson, setErreursJson] = useState<string[]>([]);
  const [importIa, setImportIa] = useState<ResultatImport | null>(null);
  const pre = (nom: string) => importIa?.champsPreRemplis.includes(nom) ?? false;
  const prompt = () =>
    genererPrompt("commande", {
      dateDuJour: aujourdhui,
      vendeurs: vendeurs.filter((v) => !v.archiveLe).map((v) => v.nom),
      transporteurs: transporteurs.filter((t) => !t.archiveLe).map((t) => t.nom),
    });
  function verifier(reponse: string) {
    const r = analyserCommande(reponse, {
      actuel: getValues(),
      commandeId: commande?.id ?? null,
      vendeurs,
      transporteurs,
      commandes,
    });
    if (!r.ok) {
      setErreursJson(r.erreurs);
      return;
    }
    setErreursJson([]);
    reset(r.valeurs, { keepDefaultValues: true });
    setImportIa(r);
    setMode("manuel");
    window.scrollTo({ top: 0 });
  }
  const creationTransporteur = useMutation({
    mutationFn: ({ nom }: { nom: string; cle: string }) =>
      depot.enregistrerTransporteur({
        nom,
        modeleUrlSuivi: null,
        motifNumero: null,
        serviceClient: null,
        notes: null,
      }),
    onSuccess: async (t, { cle }) => {
      await queryClient.invalidateQueries({ predicate: (q) => String(q.queryKey[0]) === "transporteurs" });
      const i = getValues("colis").findIndex((k) => k.cle === cle);
      if (i >= 0) setValue(`colis.${i}.transporteurId`, t.id, { shouldDirty: true });
      setImportIa(
        (r) =>
          r && {
            ...r,
            transporteurs: r.transporteurs.map((x) =>
              x.cle === cle ? { cle, rapprochement: { trouve: t, par: "nom" as const } } : x,
            ),
          },
      );
    },
  });
  const lignesRapprochement: LigneDeRapprochement[] = importIa
    ? [
        ...(
          [
            ["Site", importIa.site, "siteId"],
            ["Vendeur", importIa.vendeur, "vendeurId"],
          ] as const
        ).flatMap(([libelle, r, champ]): LigneDeRapprochement[] => {
          if (!r) return [];
          if ("trouve" in r)
            return [{ statut: "reconnu", libelle, nom: r.trouve.nom, detail: `par son ${r.par}` }];
          return [
            {
              statut: "inconnu",
              libelle,
              nom: r.inconnu.nom,
              action: {
                libelle: "Créer ce vendeur",
                surClic: () =>
                  setCreation({
                    nom: r.inconnu.nom,
                    champ,
                    ...(r.inconnu.domaine ? { siteWeb: `https://${r.inconnu.domaine}` } : {}),
                  }),
              },
            },
          ];
        }),
        ...importIa.transporteurs.flatMap(({ cle, rapprochement: r }): LigneDeRapprochement[] => {
          const n = getValues("colis").findIndex((k) => k.cle === cle) + 1;
          if ("aucun" in r || n === 0) return [];
          if ("trouve" in r)
            return [
              {
                statut: "reconnu",
                libelle: `Colis ${n} — Transporteur`,
                nom: r.trouve.nom,
                ...(r.par === "motif" ? { detail: "d'après le numéro de suivi" } : {}),
              },
            ];
          return [
            {
              statut: "inconnu",
              libelle: `Colis ${n} — Transporteur`,
              nom: r.inconnu.nom,
              action: {
                libelle: "Créer ce transporteur",
                surClic: () => creationTransporteur.mutate({ nom: r.inconnu.nom, cle }),
                enCours: creationTransporteur.isPending,
              },
            },
          ];
        }),
      ]
    : [];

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
      <PreRemplis.Provider value={pre}>
        <EnTeteDeFeuille
          titre={commande ? "Modifier la commande" : "Nouvelle commande"}
          surAnnuler={() => (isDirty || importIa ? setAbandon(true) : quitter())}
          enregistrer={{
            formulaire: "formulaire-commande",
            chargement: enregistrement.isPending,
            desactive: mode === "json",
          }}
        />
        <div className="px-4 pt-3">
          <ControleSegmente
            libelle="Mode de saisie"
            valeur={mode}
            surChangement={(m) => setMode(m as "manuel" | "json")}
            options={[
              { valeur: "manuel", libelle: "Manuel" },
              { valeur: "json", libelle: "JSON IA" },
            ]}
          />
        </div>
        {mode === "json" && (
          <div className="px-4 py-3">
            <EtapesJsonIa
              consigne={consigneCommande}
              genererPrompt={prompt}
              erreurs={erreursJson}
              surVerifier={verifier}
            />
          </div>
        )}
        <form
          id="formulaire-commande"
          noValidate
          onSubmit={handleSubmit((saisie) => enregistrement.mutate(saisie))}
          className={mode === "json" ? "hidden" : "px-4 py-3 space-y-4"}
        >
          {importIa && (
            <>
              <Bandeau variante="information" titre="Pré-rempli par l'IA : relisez avant d'enregistrer." />
              {importIa.remarques && (
                <Bandeau variante="information" titre="Remarque de l'IA">
                  <p>{importIa.remarques}</p>
                </Bandeau>
              )}
              {importIa.avertissements.map((a) => (
                <Bandeau key={a} variante="attention" titre={a} />
              ))}
              {creationTransporteur.isError && (
                <Bandeau variante="erreur" titre="Impossible de créer le transporteur">
                  <p>Vérifiez votre connexion puis réessayez.</p>
                </Bandeau>
              )}
              <IndicateurDeRapprochement lignes={lignesRapprochement} />
              {commande && (
                <ApercuDesChangements
                  changements={importIa.changements.map((c, i) => ({
                    champ: String(i),
                    libelle: c.libelle,
                    avant: lisible(c.avant),
                    apres: lisible(c.apres),
                  }))}
                />
              )}
            </>
          )}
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
              <Champ
                id="numero"
                libelle="Numéro de commande"
                autoComplete="off"
                preRempli={pre("numero")}
                {...register("numero")}
              />
              <Champ
                id="dateCommande"
                libelle="Date de commande"
                type="date"
                max={aujourdhui}
                preRempli={pre("dateCommande")}
                erreur={errors.dateCommande?.message}
                {...register("dateCommande")}
              />
              <Champ
                id="montantTotal"
                libelle="Montant total"
                inputMode="decimal"
                suffixe="€"
                preRempli={pre("montantTotal")}
                erreur={errors.montantTotal?.message}
                {...register("montantTotal")}
              />
              <Champ
                id="fraisLivraison"
                libelle="Frais de livraison"
                inputMode="decimal"
                suffixe="€"
                preRempli={pre("fraisLivraison")}
                erreur={errors.fraisLivraison?.message}
                {...register("fraisLivraison")}
              />
            </div>
            <Champ
              id="lien"
              libelle="Page de la commande"
              type="url"
              preRempli={pre("lien")}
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
                preRempli={pre("devise")}
                erreur={errors.devise?.message}
                {...register("devise")}
              />
              <Champ
                id="dateLimiteAnnoncee"
                libelle="Date limite annoncée"
                type="date"
                preRempli={pre("dateLimiteAnnoncee")}
                erreur={errors.dateLimiteAnnoncee?.message}
                {...register("dateLimiteAnnoncee")}
              />
            </div>
            <p className="text-caption text-muted-foreground">
              Date limite annoncée : seulement si le vendeur en donne une ; elle remplace son délai
              commercial.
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
            <Champ id="notes" libelle="Notes" multiligne preRempli={pre("notes")} {...register("notes")} />
          </Section>
        </form>

        <FeuilleNouveauVendeur
          key={creation?.nom ?? "ferme"}
          nom={creation?.nom ?? null}
          siteWeb={creation?.siteWeb ?? ""}
          surFermer={() => setCreation(null)}
          surCree={(v) => {
            if (creation) setValue(creation.champ, v.id, { shouldDirty: true });
            // Créé depuis l'import (D2) : il n'a pas encore de politique de retour.
            if (creation && importIa)
              setImportIa({
                ...importIa,
                [creation.champ === "siteId" ? "site" : "vendeur"]: { trouve: v, par: "nom", archive: false },
                avertissements: [
                  ...importIa.avertissements,
                  `« ${v.nom} » n'a pas encore de politique de retour : seul le délai légal compte. Complétez sa fiche par « JSON IA » dans Plus → Vendeurs.`,
                ],
              });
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
      </PreRemplis.Provider>
    </FormProvider>
  );
}

/** Formulaire d'une commande, onglets « Manuel » et « JSON IA » (commande-formulaire.html ; plan, section 6). */
export function CommandeFormulaire({ id }: { id?: string }) {
  const depot = useDepot();
  const naviguer = useNaviguer();
  const commande = useQuery({
    queryKey: [...cles.commande, id ?? null],
    queryFn: () => (id ? depot.lireCommande(id) : Promise.resolve(null)),
  });
  const vendeurs = useVendeursParId();
  const transporteurs = useTransporteursParId();
  const commandes = useToutesLesCommandes();
  const titre = id ? "Modifier la commande" : "Nouvelle commande";
  const retour = () => naviguer(id ? `/commandes/${id}` : "/commandes");
  if (commande.isError || vendeurs.erreur || transporteurs.erreur || commandes.erreur)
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
              commandes.reessayer();
            }}
          />
        </div>
      </>
    );
  if (commande.isPending || vendeurs.enCours || transporteurs.enCours || commandes.enCours)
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
      commandes={commandes.donnees ?? []}
    />
  );
}
