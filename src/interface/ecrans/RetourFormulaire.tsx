import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { formaterDate, lireDate } from "@/domaine/dates";
import { useState, type ReactNode } from "react";
import { Controller, useForm, useWatch, type FieldErrors } from "react-hook-form";
import { useDepot } from "@/app/depot-contexte";
import { aujourdhuiAParis } from "@/domaine/dates";
import { numeroReconnu } from "@/domaine/liens";
import { analyserRetour, type AnalyseRetour } from "@/import-ia/analyse-retour";
import { genererPrompt } from "@/import-ia/prompts";
import { formaterMontant } from "@/domaine/montants";
import { montantAttendu } from "@/domaine/retours";
import type { Commande, Retour, Transporteur, Vendeur } from "@/donnees/depot";
import { versFaits } from "@/donnees/faits";
import { ApercuDesChangements } from "@/interface/composants/ApercuDesChangements";
import { Bandeau } from "@/interface/composants/Bandeau";
import { Champ } from "@/interface/composants/Champ";
import { ControleSegmente } from "@/interface/composants/ControleSegmente";
import { DialogueDeConfirmation } from "@/interface/composants/DialogueDeConfirmation";
import { EnTeteDeFeuille } from "@/interface/composants/EnTeteDeFeuille";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { EtapesJsonIa } from "@/interface/composants/EtapesJsonIa";
import { EtatVide } from "@/interface/composants/EtatVide";
import {
  IndicateurDeRapprochement,
  type LigneDeRapprochement,
} from "@/interface/composants/IndicateurDeRapprochement";
import { useNaviguer } from "@/interface/composants/Lien";
import { ListeErreursValidation, type ErreurDeChamp } from "@/interface/composants/ListeErreursValidation";
import { SelecteurRecherche } from "@/interface/composants/SelecteurRecherche";
import { Squelette } from "@/interface/composants/Squelette";
import {
  avertissementsEtapes,
  formulaireRetourVide,
  libellesChampsRetour,
  schemaRetour,
  versFormulaireRetour,
  type FormulaireRetour,
  type RetourSaisi,
} from "@/schemas/retour";
import { candidatsRetour } from "./libelles-retour";
import { useToutesLesCommandes, useTransporteursParId, useVendeursParId } from "./requetes";

type ResultatImport = Extract<AnalyseRetour<Commande, Transporteur>, { ok: true }>;

const consigneRetour =
  "Donnez-le à votre IA, puis collez juste après l'e-mail de confirmation du retour, l'étiquette ou une capture du portail de retour.";

/** Valeur de l'aperçu des changements : dates au format du design (« 13/01/2027 »). */
const lisible = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? formaterDate(lireDate(v), "court") : v);

/** « AR-48213 chez Altitude Running ; articles : Veste (VCV-H-M-BN) × 1 ; … » (plan, 6.2, {{COMMANDE}}). */
function contexteCommande(c: Commande, vendeur: Vendeur, retourId: string | null): string {
  const articles = candidatsRetour(c, retourId).map(({ id, plafond }) => {
    const a = c.articles.find((x) => x.id === id)!;
    return `${a.designation}${a.reference ? ` (${a.reference})` : ""} × ${plafond}`;
  });
  return `${c.numero ?? "commande sans numéro"} chez ${vendeur.nom}${articles.length ? ` ; articles : ${articles.join(" ; ")}` : ""}`;
}

/** Analyse d'une réponse « retour », pour une commande connue ou à retrouver dans le document. */
function analyser(
  reponse: string,
  contexte: {
    actuel: FormulaireRetour | null;
    commande: Commande | null;
    retourId: string | null;
    commandes: Commande[];
    vendeurs: Vendeur[];
    transporteurs: Transporteur[];
  },
) {
  return analyserRetour(reponse, {
    actuel: contexte.actuel,
    commande: contexte.commande,
    commandes: contexte.commandes.filter((c) => !c.archiveLe),
    vendeurs: contexte.vendeurs,
    transporteurs: contexte.transporteurs,
    candidats: (c) => candidatsRetour(c, contexte.retourId),
  });
}

function listerErreurs(errors: FieldErrors<FormulaireRetour>): ErreurDeChamp[] {
  const liste: ErreurDeChamp[] = [];
  for (const [champ, e] of Object.entries(errors)) {
    if (!e) continue;
    if (champ === "articles") {
      // Erreurs par ligne (tableau) et erreur du groupe (« root », ou message direct sans ligne en erreur).
      const lignes = Array.isArray(e) ? (e as ({ quantite?: { message?: string } } | undefined)[]) : [];
      lignes.forEach((ligne, i) => {
        if (ligne?.quantite?.message)
          liste.push({
            champ: `articles-${i}-quantite`,
            libelle: `Article ${i + 1} — Quantité`,
            message: ligne.quantite.message,
          });
      });
      const groupe = e as { root?: { message?: string }; message?: string };
      const racine = groupe.root?.message ?? groupe.message;
      if (racine) liste.push({ champ: "articles", libelle: "Articles", message: racine });
    } else if ("message" in e && e.message) {
      liste.push({ champ, libelle: libellesChampsRetour[champ] ?? champ, message: String(e.message) });
    }
  }
  return liste;
}

function Section({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="rounded-lg bg-card p-4 space-y-4">
      <h2 className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">{titre}</h2>
      {children}
    </section>
  );
}

function Formulaire({
  commande,
  retour,
  vendeur,
  transporteurs,
  articlePreselectionne,
  commandes,
  vendeurs,
  importInitial = null,
}: {
  commande: Commande;
  retour: Retour | null;
  vendeur: Vendeur;
  transporteurs: Transporteur[];
  articlePreselectionne: string | null;
  commandes: Commande[];
  vendeurs: Vendeur[];
  /** Réponse déjà analysée depuis « Ajouter » (la commande y a été retrouvée). */
  importInitial?: ResultatImport | null;
}) {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const naviguer = useNaviguer();
  const aujourdhui = aujourdhuiAParis(new Date());
  const candidats = candidatsRetour(commande, retour?.id ?? null);
  const plafonds = Object.fromEntries(candidats.map((c) => [c.id, c.plafond]));
  const [schema] = useState(() => schemaRetour(plafonds));
  const valeursInitiales: FormulaireRetour = retour
    ? versFormulaireRetour(
        retour,
        candidats.map((c) => c.id),
        plafonds,
      )
    : formulaireRetourVide(
        commande.id,
        candidats.map((c) => ({
          articleId: c.id,
          selectionne: candidats.length === 1 || c.id === articlePreselectionne,
          quantite: String(c.plafond),
        })),
      );
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    reset,
    formState: { errors, isSubmitted, isDirty },
  } = useForm<FormulaireRetour, unknown, RetourSaisi>({
    resolver: zodResolver(schema),
    defaultValues: importInitial?.valeurs ?? valeursInitiales,
  });
  const lignes = useWatch({ control, name: "articles" });
  const tout = useWatch({ control });
  const [abandon, setAbandon] = useState(false);
  const [propose, setPropose] = useState(false);
  const transporteurId = useWatch({ control, name: "transporteurId" });

  // Onglet « JSON IA » (lot 4, D6). Le retour s'ouvre sur « Manuel » : il commence souvent avant tout document.
  const [mode, setMode] = useState<"manuel" | "json">("manuel");
  const [erreursJson, setErreursJson] = useState<string[]>([]);
  const [importIa, setImportIa] = useState<ResultatImport | null>(importInitial);
  const pre = (nom: string) => importIa?.champsPreRemplis.includes(nom) ?? false;
  const prompt = () =>
    genererPrompt("retour", {
      dateDuJour: aujourdhui,
      vendeurs: vendeurs.filter((v) => !v.archiveLe).map((v) => v.nom),
      transporteurs: transporteurs.filter((t) => !t.archiveLe).map((t) => t.nom),
      commande: contexteCommande(commande, vendeur, retour?.id ?? null),
    });
  function verifier(reponse: string) {
    const r = analyser(reponse, {
      actuel: getValues(),
      commande,
      retourId: retour?.id ?? null,
      commandes,
      vendeurs,
      transporteurs,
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
    mutationFn: (nom: string) =>
      depot.enregistrerTransporteur({
        nom,
        modeleUrlSuivi: null,
        motifNumero: null,
        serviceClient: null,
        notes: null,
      }),
    onSuccess: async (t) => {
      await queryClient.invalidateQueries({ predicate: (q) => String(q.queryKey[0]) === "transporteurs" });
      setValue("transporteurId", t.id, { shouldDirty: true });
      setImportIa((r) => r && { ...r, transporteur: { trouve: t, par: "nom" } });
    },
  });
  const lignesRapprochement: LigneDeRapprochement[] = (() => {
    const t = importIa?.transporteur;
    if (!t || "aucun" in t) return [];
    if ("trouve" in t)
      return [{ statut: "reconnu", libelle: "Transporteur du colis retour", nom: t.trouve.nom }];
    return [
      {
        statut: "inconnu",
        libelle: "Transporteur du colis retour",
        nom: t.inconnu.nom,
        action: {
          libelle: "Créer ce transporteur",
          surClic: () => creationTransporteur.mutate(t.inconnu.nom),
          enCours: creationTransporteur.isPending,
        },
      },
    ];
  })();

  const enregistrement = useMutation({
    mutationFn: (saisie: RetourSaisi) =>
      depot.enregistrerRetour(retour ? { ...saisie, id: retour.id } : saisie),
    onSuccess: async (enregistre) => {
      await queryClient.invalidateQueries({
        predicate: (q) => ["commandes", "commande"].includes(String(q.queryKey[0])),
      });
      naviguer(`/retours/${enregistre.id}`);
    },
  });
  const quitter = () => naviguer(retour ? `/retours/${retour.id}` : `/commandes/${commande.id}`);

  // Montant calculé (quantités cochées × prix), affiché comme valeur par défaut du montant attendu.
  const faits = versFaits(commande, vendeur);
  const calcule = montantAttendu(
    {
      id: "apercu",
      articles: lignes
        .filter((l) => l.selectionne)
        .map((l) => ({ articleId: l.articleId, quantite: Number(l.quantite) || 0 })),
      declareLe: null,
      envoyeLe: null,
      emailRemboursementLe: null,
      remboursementVerifieLe: null,
      dateLimiteEnvoiSaisie: null,
      montantAttenduSaisi: null,
      montantAnnonce: null,
      montantConstate: null,
      archiveLe: null,
    },
    faits.articles,
  );
  const avertissements = avertissementsEtapes(tout as FormulaireRetour);
  const numero = register("numeroSuivi", {
    onChange: (e: { target: { value: string } }) => {
      if (getValues("transporteurId") && !propose) return;
      const reconnu = transporteurs.find((t) => numeroReconnu(t.motifNumero, e.target.value) === true);
      if (reconnu) {
        setValue("transporteurId", reconnu.id, { shouldDirty: true });
        setPropose(true);
      }
    },
  });

  return (
    <>
      <EnTeteDeFeuille
        titre={retour ? "Modifier le retour" : "Nouveau retour"}
        surAnnuler={() => (isDirty || importIa ? setAbandon(true) : quitter())}
        enregistrer={{
          formulaire: "formulaire-retour",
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
            consigne={consigneRetour}
            genererPrompt={prompt}
            erreurs={erreursJson}
            surVerifier={verifier}
          />
        </div>
      )}
      <form
        id="formulaire-retour"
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
            {retour && (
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
        {isSubmitted && <ListeErreursValidation erreurs={listerErreurs(errors)} />}
        {enregistrement.isError && (
          <Bandeau variante="erreur" titre="Impossible d'enregistrer le retour">
            <p>Vérifiez votre connexion, et que chaque quantité reste dans la quantité encore concernée.</p>
          </Bandeau>
        )}
        {avertissements.map((a) => (
          <Bandeau key={a} variante="attention" titre={a} />
        ))}

        <Section titre={`Commande ${commande.numero ?? ""} · ${vendeur.nom}`}>
          <fieldset id="articles" tabIndex={-1} className="space-y-2">
            <legend className="text-footnote font-semibold text-foreground">Articles retournés</legend>
            {candidats.length === 0 && (
              <p className="text-subhead text-muted-foreground">Aucun article reçu ne reste à retourner.</p>
            )}
            {candidats.map((c, i) => {
              const a = commande.articles.find((x) => x.id === c.id)!;
              const ligne = lignes[i];
              return (
                <div key={c.id} className="rounded-md border border-border p-3 space-y-2">
                  <label className="min-h-11 flex items-center gap-3 text-body text-foreground">
                    <input
                      type="checkbox"
                      className="w-6 h-6 accent-primary shrink-0"
                      {...register(`articles.${i}.selectionne`)}
                    />
                    <span>
                      {a.variante ? `${a.designation} — ${a.variante}` : a.designation}
                      <span className="block text-caption text-muted-foreground">
                        {a.prixUnitaireCentimes !== null
                          ? `${formaterMontant(a.prixUnitaireCentimes, commande.devise)} · `
                          : ""}
                        {c.plafond > 1 ? `${c.plafond} exemplaires retournables` : "1 exemplaire retournable"}
                      </span>
                    </span>
                  </label>
                  {ligne?.selectionne && c.plafond > 1 && (
                    <Champ
                      id={`articles-${i}-quantite`}
                      libelle="Quantité retournée"
                      inputMode="numeric"
                      erreur={errors.articles?.[i]?.quantite?.message}
                      {...register(`articles.${i}.quantite`)}
                    />
                  )}
                </div>
              );
            })}
            {(errors.articles?.root?.message ?? errors.articles?.message) && (
              <p className="text-caption font-medium text-destructive">
                {errors.articles?.root?.message ?? errors.articles?.message}
              </p>
            )}
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <Champ
              id="numeroRetour"
              libelle="Numéro de retour"
              autoComplete="off"
              preRempli={pre("numeroRetour")}
              {...register("numeroRetour")}
            />
            <Champ id="motif" libelle="Motif" preRempli={pre("motif")} {...register("motif")} />
          </div>
          <div className="space-y-1.5">
            <span className="block text-footnote font-semibold text-foreground">Mode de retour</span>
            <Controller
              control={control}
              name="modeRetour"
              render={({ field }) => (
                <ControleSegmente
                  libelle="Mode de retour"
                  colonnes={2}
                  valeur={field.value}
                  surChangement={(v) => field.onChange(v === field.value ? "" : v)}
                  options={[
                    { valeur: "point_relais", libelle: "Point relais" },
                    { valeur: "bureau_de_poste", libelle: "Bureau de poste" },
                    { valeur: "magasin", libelle: "En magasin" },
                    { valeur: "enlevement", libelle: "Enlèvement" },
                  ]}
                />
              )}
            />
          </div>
        </Section>

        <Section titre="Étapes">
          <p className="text-caption text-muted-foreground">
            Laissez vide ce qui n'est pas fait ; les étapes se cochent aussi depuis la fiche du retour.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Champ
              id="declareLe"
              preRempli={pre("declareLe")}
              libelle="Déclaré au vendeur le"
              type="date"
              max={aujourdhui}
              erreur={errors.declareLe?.message}
              {...register("declareLe")}
            />
            <Champ
              id="envoyeLe"
              preRempli={pre("envoyeLe")}
              libelle="Envoyé le"
              type="date"
              max={aujourdhui}
              erreur={errors.envoyeLe?.message}
              {...register("envoyeLe")}
            />
            <Champ
              id="emailRemboursementLe"
              preRempli={pre("emailRemboursementLe")}
              libelle="E-mail de remboursement le"
              type="date"
              max={aujourdhui}
              erreur={errors.emailRemboursementLe?.message}
              {...register("emailRemboursementLe")}
            />
            <Champ
              id="remboursementVerifieLe"
              libelle="Vérifié sur le compte le"
              type="date"
              max={aujourdhui}
              erreur={errors.remboursementVerifieLe?.message}
              {...register("remboursementVerifieLe")}
            />
          </div>
        </Section>

        <Section titre="Colis retour">
          <Champ
            id="numeroSuivi"
            libelle="Numéro de suivi"
            autoComplete="off"
            preRempli={pre("numeroSuivi")}
            {...numero}
          />
          <Controller
            control={control}
            name="transporteurId"
            render={({ field }) => (
              <SelecteurRecherche
                key={field.value || "aucun"}
                libelle="Transporteur du colis retour"
                options={transporteurs.map((t) => ({ id: t.id, nom: t.nom }))}
                valeur={field.value || null}
                surChoix={(id) => {
                  setPropose(false);
                  field.onChange(id ?? "");
                }}
              />
            )}
          />
          {propose && transporteurId && (
            <p className="text-caption text-muted-foreground">
              Transporteur proposé d'après le numéro de suivi.
            </p>
          )}
          <Champ
            id="urlEtiquette"
            preRempli={pre("urlEtiquette")}
            libelle="Étiquette ou QR code"
            aide="Adresse de l'étiquette de retour ou du QR code de dépôt."
            type="url"
            inputMode="url"
            placeholder="https://"
            erreur={errors.urlEtiquette?.message}
            {...register("urlEtiquette")}
          />
          <Champ
            id="dateLimiteEnvoi"
            preRempli={pre("dateLimiteEnvoi")}
            libelle="Date limite d'envoi indiquée"
            aide="Seulement si le vendeur en donne une ; elle remplace le calcul."
            type="date"
            erreur={errors.dateLimiteEnvoi?.message}
            {...register("dateLimiteEnvoi")}
          />
        </Section>

        <Section titre="Montants">
          <Champ
            id="montantAttenduSaisi"
            libelle="Montant attendu"
            aide={`Laissez vide pour le montant calculé : ${formaterMontant(calcule.montant, commande.devise)}${
              calcule.complet ? "" : " (un prix manque)"
            }.`}
            inputMode="decimal"
            suffixe="€"
            erreur={errors.montantAttenduSaisi?.message}
            {...register("montantAttenduSaisi")}
          />
          <div className="grid grid-cols-2 gap-3">
            <Champ
              id="montantAnnonce"
              preRempli={pre("montantAnnonce")}
              libelle="Montant annoncé"
              inputMode="decimal"
              suffixe="€"
              erreur={errors.montantAnnonce?.message}
              {...register("montantAnnonce")}
            />
            <Champ
              id="montantConstate"
              libelle="Montant constaté"
              inputMode="decimal"
              suffixe="€"
              erreur={errors.montantConstate?.message}
              {...register("montantConstate")}
            />
          </div>
        </Section>

        <Section titre="Notes">
          <Champ id="notes" libelle="Notes" multiligne preRempli={pre("notes")} {...register("notes")} />
        </Section>
      </form>
      <DialogueDeConfirmation
        ouvert={abandon}
        titre="Abandonner les modifications ?"
        texte="Les champs saisis ne seront pas enregistrés."
        libelleConfirmer="Abandonner"
        libelleAnnuler="Continuer l'édition"
        surFermer={() => setAbandon(false)}
        surConfirmer={quitter}
      />
    </>
  );
}

/**
 * Choix de la commande quand le retour est créé depuis « Ajouter » (plan, 6.6) : à la main parmi les commandes non
 * archivées, ou par l'onglet « JSON IA », qui la retrouve dans le document (D6 du lot 4).
 */
function ChoixCommande({
  commandes,
  vendeurs,
  transporteurs,
}: {
  commandes: Commande[];
  vendeurs: Map<string, Vendeur>;
  transporteurs: Transporteur[];
}) {
  const naviguer = useNaviguer();
  const [mode, setMode] = useState<"manuel" | "json">("manuel");
  const [erreursJson, setErreursJson] = useState<string[]>([]);
  const [importe, setImporte] = useState<ResultatImport | null>(null);
  const listeVendeurs = [...vendeurs.values()];
  const options = commandes
    .filter((c) => !c.archiveLe && candidatsRetour(c, null).length > 0)
    .map((c) => ({ id: c.id, nom: [c.numero, vendeurs.get(c.vendeurId)?.nom].filter(Boolean).join(" · ") }));
  const vendeurImporte = importe ? vendeurs.get(importe.commande.vendeurId) : undefined;
  if (importe && vendeurImporte)
    return (
      <Formulaire
        commande={importe.commande}
        retour={null}
        vendeur={vendeurImporte}
        transporteurs={transporteurs.filter((t) => !t.archiveLe)}
        articlePreselectionne={null}
        commandes={commandes}
        vendeurs={listeVendeurs}
        importInitial={importe}
      />
    );
  return (
    <>
      <EnTeteDeFeuille titre="Nouveau retour" surAnnuler={() => naviguer("/retours")} />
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
      <div className="px-4 py-3 space-y-3">
        {mode === "json" ? (
          <EtapesJsonIa
            consigne={consigneRetour}
            genererPrompt={() =>
              genererPrompt("retour", {
                dateDuJour: aujourdhuiAParis(new Date()),
                vendeurs: listeVendeurs.filter((v) => !v.archiveLe).map((v) => v.nom),
                transporteurs: transporteurs.filter((t) => !t.archiveLe).map((t) => t.nom),
              })
            }
            erreurs={erreursJson}
            surVerifier={(reponse) => {
              const r = analyser(reponse, {
                actuel: null,
                commande: null,
                retourId: null,
                commandes,
                vendeurs: listeVendeurs,
                transporteurs,
              });
              if (r.ok) setImporte(r);
              else setErreursJson(r.erreurs);
            }}
          />
        ) : options.length === 0 ? (
          <EtatVide
            titre="Aucune commande à retourner"
            texte="Un retour se crée sur une commande dont un article est reçu."
          />
        ) : (
          <SelecteurRecherche
            libelle="Commande concernée"
            options={options}
            valeur={null}
            surChoix={(id) => id && naviguer(`/retours/nouveau?commande=${id}`)}
          />
        )}
      </div>
    </>
  );
}

/** Formulaire d'un retour, onglets « Manuel » et « JSON IA » (retour-formulaire.html ; plan, section 6). */
export function RetourFormulaire({
  id,
  commandeId,
  articleId,
}: {
  id?: string;
  commandeId?: string | undefined;
  articleId?: string | undefined;
}) {
  const naviguer = useNaviguer();
  const commandes = useToutesLesCommandes();
  const vendeurs = useVendeursParId();
  const transporteurs = useTransporteursParId();
  const titre = id ? "Modifier le retour" : "Nouveau retour";
  if (commandes.erreur || vendeurs.erreur || transporteurs.erreur)
    return (
      <>
        <EnTeteDeFeuille titre={titre} surAnnuler={() => naviguer("/retours")} />
        <div className="p-4">
          <ErreurDeChargement
            titre="Impossible de charger le formulaire"
            surReessayer={() => {
              commandes.reessayer();
              vendeurs.reessayer();
              transporteurs.reessayer();
            }}
          />
        </div>
      </>
    );
  if (
    commandes.enCours ||
    vendeurs.enCours ||
    transporteurs.enCours ||
    !commandes.donnees ||
    !vendeurs.donnees ||
    !transporteurs.donnees
  )
    return (
      <>
        <EnTeteDeFeuille titre={titre} surAnnuler={() => naviguer("/retours")} />
        <div className="p-4">
          <Squelette lignes={5} />
        </div>
      </>
    );
  const retour = id ? (commandes.donnees.flatMap((c) => c.retours).find((r) => r.id === id) ?? null) : null;
  const commande = commandes.donnees.find((c) => c.id === (retour?.commandeId ?? commandeId));
  const choix = (
    <ChoixCommande
      commandes={commandes.donnees}
      vendeurs={vendeurs.donnees}
      transporteurs={[...transporteurs.donnees.values()]}
    />
  );
  if (!commande) return choix;
  const vendeur = vendeurs.donnees.get(commande.vendeurId);
  if (!vendeur) return choix;
  const utilise = retour?.transporteurId ?? null;
  return (
    <Formulaire
      commande={commande}
      retour={retour}
      vendeur={vendeur}
      transporteurs={[...transporteurs.donnees.values()].filter((t) => !t.archiveLe || t.id === utilise)}
      articlePreselectionne={articleId ?? null}
      commandes={commandes.donnees}
      vendeurs={[...vendeurs.donnees.values()]}
    />
  );
}
