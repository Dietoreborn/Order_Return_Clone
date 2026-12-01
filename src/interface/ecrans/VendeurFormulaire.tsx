import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Controller, useForm, useWatch, type FieldErrors } from "react-hook-form";
import { cles, useDepot } from "@/app/depot-contexte";
import { aujourdhuiAParis, formaterDate, lireDate } from "@/domaine/dates";
import type { Transporteur, Vendeur } from "@/donnees/depot";
import { analyserReponse, type Changement } from "@/import-ia/analyse";
import { genererPrompt } from "@/import-ia/prompts";
import type { RapprochementTransporteur } from "@/import-ia/rapprochement";
import { ApercuDesChangements } from "@/interface/composants/ApercuDesChangements";
import { Bandeau } from "@/interface/composants/Bandeau";
import { Champ, MarquePreRemplie, MentionPreRemplie } from "@/interface/composants/Champ";
import { ControleSegmente } from "@/interface/composants/ControleSegmente";
import { EnTeteDeFeuille } from "@/interface/composants/EnTeteDeFeuille";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { EtapesJsonIa } from "@/interface/composants/EtapesJsonIa";
import { IndicateurDeRapprochement } from "@/interface/composants/IndicateurDeRapprochement";
import { Interrupteur } from "@/interface/composants/Interrupteur";
import { useNaviguer } from "@/interface/composants/Lien";
import { ListeErreursValidation } from "@/interface/composants/ListeErreursValidation";
import { PucesChoixMultiples } from "@/interface/composants/PucesChoixMultiples";
import { SelecteurRecherche } from "@/interface/composants/SelecteurRecherche";
import { Squelette } from "@/interface/composants/Squelette";
import { libellesChampsVendeur as libelles } from "@/schemas/import-vendeur";
import {
  droitLegalParDefaut,
  formulaireVendeurVide,
  schemaVendeur,
  versFormulaireVendeur,
  type FormulaireVendeur,
  type Nature,
  type VendeurSaisi,
} from "@/schemas/vendeur";
import { valeurLisible } from "./libelles-vendeur";

function Section({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="rounded-lg bg-card p-4 space-y-4">
      <h2 className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">{titre}</h2>
      {children}
    </section>
  );
}

/** Résultat du dernier import par IA, affiché au-dessus du formulaire pré-rempli. */
interface ImportIa {
  champs: (keyof FormulaireVendeur)[];
  verifieeLe: string;
  transporteur: RapprochementTransporteur<Transporteur>;
  doublon: Vendeur | null;
  avertissements: string[];
  changements: Changement[];
  remarques: string | null;
}

const consigneVendeur =
  "Donnez-le à une IA qui peut consulter le web (recherche ou navigation activée) : elle cherchera les conditions de retour sur le site et indiquera la page lue et la date.";

function EtiquetteDeGroupe({ libelle, preRempli }: { libelle: string; preRempli: boolean }) {
  return (
    <div className="@container flex items-center justify-between gap-2">
      <span className="block text-footnote font-semibold text-foreground">{libelle}</span>
      {preRempli && <MentionPreRemplie />}
    </div>
  );
}

function Formulaire({
  vendeur,
  vendeurs,
  transporteurs,
}: {
  vendeur: Vendeur | null;
  vendeurs: Vendeur[];
  transporteurs: Transporteur[];
}) {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const naviguer = useNaviguer();
  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    reset,
    formState: { errors, isSubmitted },
  } = useForm<FormulaireVendeur, unknown, VendeurSaisi>({
    resolver: zodResolver(schemaVendeur),
    defaultValues: vendeur ? versFormulaireVendeur(vendeur) : formulaireVendeurVide(),
  });
  const enregistrement = useMutation({
    mutationFn: (saisi: VendeurSaisi) =>
      depot.enregistrerVendeur(vendeur ? { ...saisi, id: vendeur.id } : saisi),
    onSuccess: async (enregistre) => {
      await queryClient.invalidateQueries({
        predicate: (q) => ["vendeurs", "vendeur"].includes(String(q.queryKey[0])),
      });
      naviguer(`/vendeurs/${enregistre.id}`);
    },
  });

  const [mode, setMode] = useState<"manuel" | "json">("manuel");
  const [adresse, setAdresse] = useState(vendeur?.siteWeb ?? vendeur?.politiqueSourceUrl ?? "");
  const [erreursJson, setErreursJson] = useState<string[]>([]);
  const [importIa, setImportIa] = useState<ImportIa | null>(null);
  const pre = (champ: keyof FormulaireVendeur) => importIa?.champs.includes(champ) ?? false;

  function prompt() {
    const contexte = {
      dateDuJour: aujourdhuiAParis(new Date()),
      vendeurs: vendeurs.filter((v) => !v.archiveLe).map((v) => v.nom),
      transporteurs: transporteurs.map((t) => t.nom),
    };
    return genererPrompt("vendeur", adresse.trim() ? { ...contexte, document: adresse.trim() } : contexte);
  }
  function verifier(reponse: string) {
    const r = analyserReponse(reponse, "vendeur", {
      actuel: getValues(),
      vendeurId: vendeur?.id ?? null,
      vendeurs,
      transporteurs,
    });
    if (!r.ok) {
      setErreursJson(r.erreurs);
      return;
    }
    setErreursJson([]);
    reset(r.valeurs, { keepDefaultValues: true });
    setImportIa({
      champs: r.champsPreRemplis,
      verifieeLe: r.valeurs.politiqueVerifieeLe,
      transporteur: r.transporteur,
      doublon: r.doublon,
      avertissements: r.avertissements,
      changements: r.changements,
      remarques: r.remarques,
    });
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
      setValue("transporteurHabituelId", t.id);
      setImportIa(
        (i) =>
          i && {
            ...i,
            transporteur: { trouve: t, par: "nom" },
            champs: [...i.champs, "transporteurHabituelId"],
          },
      );
    },
  });
  const ligneTransporteur = (() => {
    const t = importIa?.transporteur;
    if (!t || "aucun" in t) return [];
    if ("trouve" in t) return [{ statut: "reconnu" as const, libelle: "Transporteur", nom: t.trouve.nom }];
    return [
      {
        statut: "inconnu" as const,
        libelle: "Transporteur",
        nom: t.inconnu.nom,
        action: {
          libelle: "Créer",
          surClic: () => creationTransporteur.mutate(t.inconnu.nom),
          enCours: creationTransporteur.isPending,
        },
      },
    ];
  })();

  const erreurs = (
    Object.entries(errors) as [
      keyof FormulaireVendeur,
      FieldErrors<FormulaireVendeur>[keyof FormulaireVendeur],
    ][]
  )
    .filter(([, e]) => e?.message)
    .map(([champ, e]) => ({ champ, libelle: libelles[champ] ?? champ, message: String(e?.message) }));
  const message = (champ: keyof FormulaireVendeur) => errors[champ]?.message;
  const retourGratuit = useWatch({ control, name: "retourGratuit" });

  return (
    <>
      <EnTeteDeFeuille
        titre={vendeur ? "Modifier le vendeur" : "Nouveau vendeur"}
        surAnnuler={() => naviguer(vendeur ? `/vendeurs/${vendeur.id}` : "/vendeurs")}
        enregistrer={{
          formulaire: "formulaire-vendeur",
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
            consigne={consigneVendeur}
            genererPrompt={prompt}
            erreurs={erreursJson}
            surVerifier={verifier}
            avantCopie={
              <Champ
                id="adresseDocument"
                libelle="Adresse du site du vendeur"
                aide="L'IA y cherchera elle-même les conditions de retour. Si elle ne peut pas consulter le web, donnez-lui le texte ou une capture des conditions."
                type="url"
                inputMode="url"
                placeholder="https://"
                value={adresse}
                onChange={(e) => setAdresse(e.target.value)}
              />
            }
          />
        </div>
      )}
      <form
        id="formulaire-vendeur"
        noValidate
        onSubmit={handleSubmit((saisi) => enregistrement.mutate(saisi))}
        className={mode === "json" ? "hidden" : "px-4 py-3 space-y-4"}
      >
        {importIa && (
          <>
            <Bandeau
              variante="information"
              titre={
                importIa.verifieeLe
                  ? `Pré-rempli par l'IA · Source vérifiée le ${formaterDate(lireDate(importIa.verifieeLe), "court")}`
                  : "Pré-rempli par l'IA : relisez avant d'enregistrer."
              }
            />
            {importIa.remarques && (
              <Bandeau variante="information" titre="Remarque de l'IA">
                <p>{importIa.remarques}</p>
              </Bandeau>
            )}
            {importIa.avertissements.map((a) => (
              <Bandeau
                key={a}
                variante="attention"
                titre={a}
                action={
                  importIa.doublon && a.startsWith(`« ${importIa.doublon.nom} »`) ? (
                    <button
                      type="button"
                      onClick={() => naviguer(`/vendeurs/${importIa.doublon!.id}`)}
                      className="min-h-11 px-1 text-footnote font-bold underline shrink-0"
                    >
                      Ouvrir la fiche
                    </button>
                  ) : undefined
                }
              />
            ))}
            {creationTransporteur.isError && (
              <Bandeau variante="erreur" titre="Impossible de créer le transporteur">
                <p>Vérifiez votre connexion puis réessayez.</p>
              </Bandeau>
            )}
            <IndicateurDeRapprochement lignes={ligneTransporteur} />
            {vendeur && (
              <ApercuDesChangements
                changements={importIa.changements.map((c) => ({
                  champ: c.champ,
                  libelle: c.libelle,
                  avant: valeurLisible(c.champ, c.avant, transporteurs),
                  apres: valeurLisible(c.champ, c.apres, transporteurs),
                }))}
              />
            )}
          </>
        )}
        {isSubmitted && <ListeErreursValidation erreurs={erreurs} />}
        {enregistrement.isError && (
          <Bandeau variante="erreur" titre="Impossible d'enregistrer le vendeur">
            <p>Vérifiez votre connexion puis réessayez.</p>
          </Bandeau>
        )}
        <Section titre="Identité">
          <Champ
            id="nom"
            preRempli={pre("nom")}
            libelle="Nom du vendeur"
            autoComplete="off"
            erreur={message("nom")}
            {...register("nom")}
          />
          <Champ
            id="siteWeb"
            preRempli={pre("siteWeb")}
            libelle="Site web"
            type="url"
            inputMode="url"
            placeholder="https://"
            {...register("siteWeb")}
          />
          <Champ
            id="domaine"
            preRempli={pre("domaine")}
            libelle="Domaine"
            aide="Déduit du site web s'il est laissé vide ; sert à reconnaître le vendeur."
            {...register("domaine")}
          />
          <div className="space-y-1.5">
            <EtiquetteDeGroupe libelle="Nature" preRempli={pre("nature")} />
            <Controller
              control={control}
              name="nature"
              render={({ field }) => (
                <ControleSegmente
                  libelle="Nature"
                  colonnes={2}
                  valeur={field.value}
                  surChangement={(v) => {
                    field.onChange(v);
                    setValue("droitRetractationLegal", droitLegalParDefaut(v as Nature));
                  }}
                  options={[
                    { valeur: "boutique", libelle: "Boutique" },
                    { valeur: "place_de_marche", libelle: "Place de marché" },
                    { valeur: "vendeur_tiers", libelle: "Vendeur tiers" },
                    { valeur: "particulier", libelle: "Particulier" },
                  ]}
                />
              )}
            />
          </div>
        </Section>

        <Section titre="Politique de retour">
          <Champ
            id="delaiRetourJours"
            preRempli={pre("delaiRetourJours")}
            libelle="Délai de retour"
            inputMode="numeric"
            suffixe="jours"
            aide="Délai commercial du vendeur ; laissez vide s'il n'y a que le délai légal."
            erreur={message("delaiRetourJours")}
            {...register("delaiRetourJours")}
          />
          <div className="space-y-1.5">
            <EtiquetteDeGroupe libelle="Point de départ du délai" preRempli={pre("departDelai")} />
            <Controller
              control={control}
              name="departDelai"
              render={({ field }) => (
                <ControleSegmente
                  id="departDelai"
                  libelle="Point de départ du délai"
                  colonnes={2}
                  valeur={field.value}
                  surChangement={field.onChange}
                  options={[
                    { valeur: "commande", libelle: "Commande" },
                    { valeur: "expedition", libelle: "Expédition" },
                    { valeur: "reception_article", libelle: "Réception de l'article" },
                    { valeur: "reception_complete", libelle: "Réception complète" },
                  ]}
                />
              )}
            />
            {message("departDelai") && (
              <p className="text-caption font-medium text-destructive">{message("departDelai")}</p>
            )}
          </div>
          <Controller
            control={control}
            name="droitRetractationLegal"
            render={({ field }) => (
              <MarquePreRemplie actif={pre("droitRetractationLegal")}>
                <Interrupteur
                  libelle="Droit de rétractation légal"
                  aide="14 jours ; non, en principe, pour un particulier."
                  coche={field.value}
                  surChangement={field.onChange}
                />
              </MarquePreRemplie>
            )}
          />
          <div className="space-y-1.5">
            <EtiquetteDeGroupe libelle="Retour gratuit" preRempli={pre("retourGratuit")} />
            <Controller
              control={control}
              name="retourGratuit"
              render={({ field }) => (
                <ControleSegmente
                  libelle="Retour gratuit"
                  valeur={field.value}
                  surChangement={field.onChange}
                  options={[
                    { valeur: "oui", libelle: "Oui" },
                    { valeur: "non", libelle: "Non" },
                    { valeur: "", libelle: "Inconnu" },
                  ]}
                />
              )}
            />
          </div>
          {retourGratuit === "non" && (
            <Champ
              id="coutRetour"
              preRempli={pre("coutRetour")}
              libelle="Coût du retour"
              inputMode="decimal"
              suffixe="€"
              erreur={message("coutRetour")}
              {...register("coutRetour")}
            />
          )}
          <Controller
            control={control}
            name="modesRetour"
            render={({ field }) => (
              <MarquePreRemplie actif={pre("modesRetour")}>
                <PucesChoixMultiples
                  libelle="Modes de retour"
                  valeurs={field.value}
                  surChangement={field.onChange}
                  options={[
                    { valeur: "point_relais", libelle: "Point relais" },
                    { valeur: "bureau_de_poste", libelle: "Bureau de poste" },
                    { valeur: "magasin", libelle: "En magasin" },
                    { valeur: "enlevement", libelle: "Enlèvement" },
                  ]}
                />
              </MarquePreRemplie>
            )}
          />
          <Champ
            id="delaiEnvoiJours"
            preRempli={pre("delaiEnvoiJours")}
            libelle="Délai d'envoi"
            inputMode="numeric"
            suffixe="jours"
            aide="Accordé après la déclaration du retour."
            erreur={message("delaiEnvoiJours")}
            {...register("delaiEnvoiJours")}
          />
          <Champ
            id="delaiRemboursementJours"
            preRempli={pre("delaiRemboursementJours")}
            libelle="Délai de remboursement"
            inputMode="numeric"
            suffixe="jours"
            aide="Annoncé par le vendeur, compté depuis l'envoi."
            erreur={message("delaiRemboursementJours")}
            {...register("delaiRemboursementJours")}
          />
        </Section>

        <Section titre="Liens et service client">
          <Champ
            id="lienPortailRetour"
            preRempli={pre("lienPortailRetour")}
            libelle="Portail de retour"
            type="url"
            inputMode="url"
            {...register("lienPortailRetour")}
          />
          <Champ
            id="serviceClientEmail"
            preRempli={pre("serviceClientEmail")}
            libelle="E-mail du service client"
            type="email"
            inputMode="email"
            erreur={message("serviceClientEmail")}
            {...register("serviceClientEmail")}
          />
          <Champ
            id="serviceClientTelephone"
            preRempli={pre("serviceClientTelephone")}
            libelle="Téléphone du service client"
            type="tel"
            {...register("serviceClientTelephone")}
          />
          <Champ
            id="serviceClientPage"
            preRempli={pre("serviceClientPage")}
            libelle="Page du service client"
            type="url"
            inputMode="url"
            {...register("serviceClientPage")}
          />
        </Section>

        <Section titre="Transporteur et rappels">
          <Controller
            control={control}
            name="transporteurHabituelId"
            render={({ field }) => (
              <MarquePreRemplie actif={pre("transporteurHabituelId")}>
                <SelecteurRecherche
                  libelle="Transporteur habituel"
                  options={transporteurs.map((t) => ({ id: t.id, nom: t.nom }))}
                  valeur={field.value || null}
                  surChoix={(id) => field.onChange(id ?? "")}
                />
              </MarquePreRemplie>
            )}
          />
          <div className="grid grid-cols-2 gap-3">
            <Champ
              id="seuilBientot"
              libelle="Seuil « Bientôt »"
              inputMode="numeric"
              suffixe="j"
              erreur={message("seuilBientot")}
              {...register("seuilBientot")}
            />
            <Champ
              id="seuilUrgent"
              libelle="Seuil « Urgent »"
              inputMode="numeric"
              suffixe="j"
              erreur={message("seuilUrgent")}
              {...register("seuilUrgent")}
            />
          </div>
          <p className="text-caption text-muted-foreground">
            Laissez vide pour garder les seuils des réglages (7 et 2 jours).
          </p>
        </Section>

        <Section titre="Source de la politique">
          <Champ
            id="politiqueSourceUrl"
            preRempli={pre("politiqueSourceUrl")}
            libelle="Adresse de la source"
            type="url"
            inputMode="url"
            {...register("politiqueSourceUrl")}
          />
          <Champ
            id="politiqueVerifieeLe"
            preRempli={pre("politiqueVerifieeLe")}
            libelle="Vérifiée le"
            type="date"
            erreur={message("politiqueVerifieeLe")}
            {...register("politiqueVerifieeLe")}
          />
        </Section>

        <Section titre="Notes">
          <Champ id="notes" libelle="Notes" multiligne preRempli={pre("notes")} {...register("notes")} />
        </Section>
      </form>
    </>
  );
}

/** Formulaire d'un vendeur, onglets « Manuel » et « JSON IA » (vendeur-formulaire.html ; plan, section 6). */
export function VendeurFormulaire({ id }: { id?: string }) {
  const depot = useDepot();
  const naviguer = useNaviguer();
  const vendeur = useQuery({
    queryKey: ["vendeur", id ?? null],
    queryFn: () => (id ? depot.lireVendeur(id) : Promise.resolve(null)),
  });
  const actifs = useQuery({
    queryKey: [...cles.vendeurs, false],
    queryFn: () => depot.listerVendeurs({ archives: false }),
  });
  const archives = useQuery({
    queryKey: [...cles.vendeurs, true],
    queryFn: () => depot.listerVendeurs({ archives: true }),
  });
  const transporteurs = useQuery({
    queryKey: [...cles.transporteurs, false],
    queryFn: () => depot.listerTransporteurs({ archives: false }),
  });
  const titre = id ? "Modifier le vendeur" : "Nouveau vendeur";
  const requetes = [vendeur, actifs, archives, transporteurs];
  if (vendeur.isError || actifs.isError || archives.isError || transporteurs.isError)
    return (
      <>
        <EnTeteDeFeuille titre={titre} surAnnuler={() => naviguer("/vendeurs")} />
        <div className="p-4">
          <ErreurDeChargement
            titre="Impossible de charger le formulaire"
            surReessayer={() => void Promise.all(requetes.map((r) => r.refetch()))}
          />
        </div>
      </>
    );
  if (vendeur.isPending || actifs.isPending || archives.isPending || transporteurs.isPending)
    return (
      <>
        <EnTeteDeFeuille titre={titre} surAnnuler={() => naviguer("/vendeurs")} />
        <div className="p-4">
          <Squelette lignes={4} />
        </div>
      </>
    );
  return (
    <Formulaire
      vendeur={vendeur.data}
      vendeurs={[...actifs.data, ...archives.data]}
      transporteurs={transporteurs.data}
    />
  );
}
