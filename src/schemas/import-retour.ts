// Lecture d'un JSON « retour » de l'import par IA (plan, 6.3 et 6.5 ; lot 4). Le résultat donne les valeurs de texte
// du formulaire de retour, plus ce qu'il faut rapprocher ensuite (src/import-ia) : la commande, les articles et le
// transporteur du colis retour. Une valeur nulle n'y figure pas : elle n'efface jamais rien.
import { z } from "zod";
import type { FormulaireRetour } from "./retour";
import { modesRetour } from "./vendeur";
import {
  adresseImport,
  blocImport,
  choixImport,
  dateImport,
  deviseImport,
  listeImport,
  messages,
  montantImport,
  quantiteImport,
  texteImport,
} from "./import-commun";

const article = (n: number) =>
  z
    .unknown()
    .pipe(
      z.object(
        {
          designation: texteImport(`Article ${n} — Désignation`),
          reference: texteImport(`Article ${n} — Référence`),
          quantite: quantiteImport(`Article ${n} — Quantité`),
        },
        { error: `Article ${n} : objet attendu` },
      ),
    )
    .superRefine((a, ctx) => {
      if (!a.designation && !a.reference)
        ctx.addIssue({ code: "custom", message: `Article ${n} : désignation ou référence attendue` });
    });

const schemaImportRetour = z.object({
  commande: blocImport("Commande", {
    numero: texteImport("Commande — Numéro"),
    vendeur: texteImport("Commande — Vendeur"),
  }),
  numero_retour: texteImport("Numéro de retour"),
  motif: texteImport("Motif"),
  mode_retour: choixImport("Mode de retour", modesRetour),
  articles: listeImport("Articles", article, { auMoinsUn: "au moins un article attendu" }),
  etapes: blocImport("Étapes", {
    declare_le: dateImport("Déclaré au vendeur le"),
    envoye_le: dateImport("Envoyé le"),
    email_remboursement_le: dateImport("E-mail de remboursement le"),
  }),
  colis_retour: blocImport("Colis retour", {
    transporteur: texteImport("Transporteur du colis retour"),
    numero_suivi: texteImport("Numéro de suivi"),
    url_etiquette: adresseImport("Étiquette ou QR code"),
    date_limite_envoi: dateImport("Date limite d'envoi indiquée"),
  }),
  montant_annonce: montantImport("Montant annoncé"),
  devise: deviseImport("Devise"),
  notes: texteImport("Notes"),
  remarques: texteImport("Remarques"),
});

type ValeursRetour = Pick<
  FormulaireRetour,
  | "numeroRetour"
  | "motif"
  | "modeRetour"
  | "declareLe"
  | "envoyeLe"
  | "emailRemboursementLe"
  | "numeroSuivi"
  | "urlEtiquette"
  | "dateLimiteEnvoi"
  | "montantAnnonce"
  | "notes"
>;

export interface ArticleRetourImporte {
  designation?: string;
  reference?: string;
  quantite: number;
}

export type RetourImporte =
  | {
      ok: true;
      /** À rapprocher d'une commande enregistrée (plan, 6.6). */
      commande: { numero: string | null; vendeur: string | null };
      articles: ArticleRetourImporte[];
      /** Nom du transporteur du colis retour, à rapprocher. */
      transporteur: string | null;
      devise: string | null;
      valeurs: Partial<ValeursRetour>;
      /** Ce que l'IA dit n'avoir pas trouvé : affiché, jamais enregistré. */
      remarques: string | null;
    }
  | { ok: false; erreurs: string[] };

function sansVides<T extends object>(o: { [K in keyof T]?: T[K] | undefined }): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
}

export function lireRetourImporte(objet: unknown): RetourImporte {
  const r = schemaImportRetour.safeParse(objet);
  if (!r.success) return { ok: false, erreurs: messages(r.error) };
  const d = r.data;
  return {
    ok: true,
    commande: { numero: d.commande.numero ?? null, vendeur: d.commande.vendeur ?? null },
    articles: d.articles.map((a) =>
      sansVides<ArticleRetourImporte>({
        designation: a.designation,
        reference: a.reference,
        quantite: Number(a.quantite ?? "1"),
      }),
    ),
    transporteur: d.colis_retour.transporteur ?? null,
    devise: d.devise ?? null,
    valeurs: sansVides<Partial<ValeursRetour>>({
      numeroRetour: d.numero_retour,
      motif: d.motif,
      modeRetour: d.mode_retour,
      declareLe: d.etapes.declare_le,
      envoyeLe: d.etapes.envoye_le,
      emailRemboursementLe: d.etapes.email_remboursement_le,
      numeroSuivi: d.colis_retour.numero_suivi,
      urlEtiquette: d.colis_retour.url_etiquette,
      dateLimiteEnvoi: d.colis_retour.date_limite_envoi,
      montantAnnonce: d.montant_annonce,
      notes: d.notes,
    }),
    remarques: d.remarques ?? null,
  };
}
