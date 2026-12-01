// Lecture d'un JSON « commande » de l'import par IA (plan, 6.3 et 6.5 ; lot 4). Le résultat est fait des valeurs de
// texte du formulaire de commande, plus les noms à rapprocher (site, vendeur, transporteurs, articles des colis) : le
// rapprochement et la fusion avec le formulaire viennent ensuite (src/import-ia). Une valeur nulle n'y figure pas.
import { z } from "zod";
import type { FormulaireArticle, FormulaireCommande } from "./commande";
import {
  adresseImport,
  blocImport,
  dateImport,
  deviseImport,
  listeImport,
  messages,
  montantImport,
  obligatoireImport,
  quantiteImport,
  texteImport,
} from "./import-commun";

const objet = <S extends z.ZodRawShape>(libelle: string, forme: S) =>
  z.unknown().pipe(z.object(forme, { error: `${libelle} : objet attendu` }));

const article = (n: number) =>
  objet(`Article ${n}`, {
    designation: texteImport(`Article ${n} — Désignation`, { obligatoire: true }),
    reference: texteImport(`Article ${n} — Référence`),
    variante: texteImport(`Article ${n} — Variante`),
    quantite: quantiteImport(`Article ${n} — Quantité`),
    prix_unitaire: montantImport(`Article ${n} — Prix unitaire`),
  });

const colis = (n: number) =>
  objet(`Colis ${n}`, {
    transporteur: texteImport(`Colis ${n} — Transporteur`),
    numero_suivi: texteImport(`Colis ${n} — Numéro de suivi`),
    url_retrait: adresseImport(`Colis ${n} — Code de retrait`),
    date_expedition: dateImport(`Colis ${n} — Expédié le`),
    date_livraison_prevue: dateImport(`Colis ${n} — Livraison prévue`),
    date_livraison: dateImport(`Colis ${n} — Livré le`),
    articles: z
      .unknown()
      .transform((v) =>
        Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : [],
      )
      .transform((l) => l.map((x) => x.trim())),
  });

const partie = (libelle: string, nomObligatoire: boolean) =>
  blocImport(libelle, {
    nom: nomObligatoire
      ? obligatoireImport(`${libelle} — Nom`, texteImport(`${libelle} — Nom`))
      : texteImport(`${libelle} — Nom`),
    domaine: texteImport(`${libelle} — Domaine`),
  });

const schemaImportCommande = z.object({
  site: partie("Site", true),
  vendeur: partie("Vendeur", false),
  numero: texteImport("Numéro de commande"),
  lien: adresseImport("Lien de la commande"),
  date_commande: obligatoireImport("Date de commande", dateImport("Date de commande")),
  montant_total: montantImport("Total"),
  frais_livraison: montantImport("Frais de livraison"),
  devise: deviseImport("Devise"),
  date_limite_retour_annoncee: dateImport("Date limite annoncée"),
  articles: listeImport("Articles", article, { auMoinsUn: "au moins un article attendu" }),
  colis: listeImport("Colis", colis),
  notes: texteImport("Notes"),
  remarques: texteImport("Remarques"),
});

type Entete = Pick<
  FormulaireCommande,
  | "numero"
  | "lien"
  | "dateCommande"
  | "montantTotal"
  | "fraisLivraison"
  | "devise"
  | "dateLimiteAnnoncee"
  | "notes"
>;

export interface ArticleImporte extends Partial<
  Pick<FormulaireArticle, "reference" | "variante" | "prixUnitaire">
> {
  designation: string;
  quantite: string;
}

export interface ColisImporte {
  transporteur?: string;
  numeroSuivi?: string;
  urlRetrait?: string;
  dateExpedition?: string;
  dateLivraisonPrevue?: string;
  /** Le document dit le colis livré (D4 du lot 4). */
  dateLivraison?: string;
  /** Références, à défaut désignations exactes, des articles du colis. */
  articles: string[];
}

export type CommandeImportee =
  | {
      ok: true;
      site: { nom: string; domaine: string | null };
      vendeur: { nom: string; domaine: string | null };
      entete: Partial<Entete>;
      articles: ArticleImporte[];
      colis: ColisImporte[];
      /** Ce que l'IA dit n'avoir pas trouvé : affiché, jamais enregistré. */
      remarques: string | null;
    }
  | { ok: false; erreurs: string[] };

/** Retire les clés sans valeur : un champ nul du JSON n'efface jamais une valeur existante. */
function sansVides<T extends object>(o: { [K in keyof T]?: T[K] | undefined }): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
}

export function lireCommandeImportee(objetLu: unknown): CommandeImportee {
  const r = schemaImportCommande.safeParse(objetLu);
  if (!r.success) return { ok: false, erreurs: messages(r.error) };
  const d = r.data;
  const site = { nom: d.site.nom!, domaine: d.site.domaine ?? null };
  return {
    ok: true,
    site,
    vendeur: d.vendeur.nom ? { nom: d.vendeur.nom, domaine: d.vendeur.domaine ?? null } : site,
    entete: sansVides<Partial<Entete>>({
      numero: d.numero,
      lien: d.lien,
      dateCommande: d.date_commande,
      montantTotal: d.montant_total,
      fraisLivraison: d.frais_livraison,
      devise: d.devise ?? "EUR",
      dateLimiteAnnoncee: d.date_limite_retour_annoncee,
      notes: d.notes,
    }),
    articles: d.articles.map((a) =>
      sansVides<ArticleImporte>({
        designation: a.designation!,
        reference: a.reference,
        variante: a.variante,
        quantite: a.quantite ?? "1",
        prixUnitaire: a.prix_unitaire,
      }),
    ),
    colis: d.colis.map((k) =>
      sansVides<ColisImporte>({
        transporteur: k.transporteur,
        numeroSuivi: k.numero_suivi,
        urlRetrait: k.url_retrait,
        dateExpedition: k.date_expedition,
        dateLivraisonPrevue: k.date_livraison_prevue,
        dateLivraison: k.date_livraison,
        articles: k.articles,
      }),
    ),
    remarques: d.remarques ?? null,
  };
}
