// Schéma d'import d'un vendeur (plan, 6.3) : JSON de l'IA → valeurs du formulaire « Manuel ». Les valeurs passent
// ensuite par schemaVendeur, la même validation que la saisie à la main.
import { z } from "zod";
import {
  blocImport,
  booleenImport,
  choixImport,
  choixMultiplesImport,
  dateImport,
  joursImport,
  messages,
  montantImport,
  texteImport,
} from "./import-commun";
import { departsDelai, modesRetour, natures, type FormulaireVendeur } from "./vendeur";

/** Libellés des champs du formulaire, repris dans les messages d'import et l'aperçu des changements. */
export const libellesChampsVendeur: Record<keyof FormulaireVendeur, string> = {
  nom: "Nom du vendeur",
  siteWeb: "Site web",
  domaine: "Domaine",
  nature: "Nature",
  delaiRetourJours: "Délai de retour",
  departDelai: "Point de départ du délai",
  droitRetractationLegal: "Droit de rétractation légal",
  retourGratuit: "Retour gratuit",
  coutRetour: "Coût du retour",
  modesRetour: "Modes de retour",
  delaiEnvoiJours: "Délai d'envoi",
  delaiRemboursementJours: "Délai de remboursement",
  lienPortailRetour: "Portail de retour",
  serviceClientEmail: "E-mail du service client",
  serviceClientTelephone: "Téléphone du service client",
  serviceClientPage: "Page du service client",
  transporteurHabituelId: "Transporteur habituel",
  seuilBientot: "Seuil « Bientôt »",
  seuilUrgent: "Seuil « Urgent »",
  notes: "Notes",
  politiqueSourceUrl: "Adresse de la source",
  politiqueVerifieeLe: "Vérifiée le",
};
const l = libellesChampsVendeur;

const schemaImportVendeur = z.object({
  nom: texteImport(l.nom, { obligatoire: true }),
  site_web: texteImport(l.siteWeb),
  domaine: texteImport(l.domaine),
  nature: choixImport(l.nature, natures),
  politique: blocImport("Politique de retour", {
    delai_retour_jours: joursImport(l.delaiRetourJours),
    depart_delai: choixImport(l.departDelai, departsDelai),
    droit_retractation_legal: booleenImport(l.droitRetractationLegal),
    retour_gratuit: booleenImport(l.retourGratuit),
    cout_retour: montantImport(l.coutRetour),
    modes_retour: choixMultiplesImport(l.modesRetour, modesRetour),
    delai_envoi_jours: joursImport(l.delaiEnvoiJours),
    delai_remboursement_jours: joursImport(l.delaiRemboursementJours),
  }),
  liens: blocImport("Liens", {
    portail_retour: texteImport(l.lienPortailRetour),
    service_client_email: texteImport(l.serviceClientEmail),
    service_client_telephone: texteImport(l.serviceClientTelephone),
    service_client_page: texteImport(l.serviceClientPage),
  }),
  transporteur_habituel: texteImport(l.transporteurHabituelId),
  notes: texteImport(l.notes),
  source_politique: blocImport("Source de la politique", {
    url: texteImport(l.politiqueSourceUrl),
    consultee_le: dateImport(l.politiqueVerifieeLe),
  }),
  remarques: texteImport("Remarques"),
});

/** Chemin de chaque valeur du JSON → champ du formulaire (messages et avertissements). */
export const cheminsJsonVendeur: Record<string, keyof FormulaireVendeur> = {
  nom: "nom",
  site_web: "siteWeb",
  domaine: "domaine",
  nature: "nature",
  "politique.delai_retour_jours": "delaiRetourJours",
  "politique.depart_delai": "departDelai",
  "politique.droit_retractation_legal": "droitRetractationLegal",
  "politique.retour_gratuit": "retourGratuit",
  "politique.cout_retour": "coutRetour",
  "politique.modes_retour": "modesRetour",
  "politique.delai_envoi_jours": "delaiEnvoiJours",
  "politique.delai_remboursement_jours": "delaiRemboursementJours",
  "liens.portail_retour": "lienPortailRetour",
  "liens.service_client_email": "serviceClientEmail",
  "liens.service_client_telephone": "serviceClientTelephone",
  "liens.service_client_page": "serviceClientPage",
  transporteur_habituel: "transporteurHabituelId",
  notes: "notes",
  "source_politique.url": "politiqueSourceUrl",
  "source_politique.consultee_le": "politiqueVerifieeLe",
};

export type VendeurImporte =
  | {
      ok: true;
      valeurs: Partial<FormulaireVendeur>;
      transporteurHabituel: string | null;
      /** Ce que l'IA dit n'avoir pas trouvé : affiché, jamais enregistré. */
      remarques: string | null;
    }
  | { ok: false; erreurs: string[] };

/** Retire les clés sans valeur : un champ nul du JSON n'efface jamais une valeur existante. */
function sansVides<T extends object>(o: { [K in keyof T]?: T[K] | undefined }): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}

export function lireVendeurImporte(objet: unknown): VendeurImporte {
  const r = schemaImportVendeur.safeParse(objet);
  if (!r.success) return { ok: false, erreurs: messages(r.error) };
  const { politique: p, liens, source_politique: s, remarques, ...v } = r.data;
  return {
    ok: true,
    valeurs: sansVides<FormulaireVendeur>({
      nom: v.nom,
      siteWeb: v.site_web,
      domaine: v.domaine,
      nature: v.nature,
      delaiRetourJours: p.delai_retour_jours,
      departDelai: p.depart_delai,
      droitRetractationLegal: p.droit_retractation_legal,
      retourGratuit: p.retour_gratuit === undefined ? undefined : p.retour_gratuit ? "oui" : "non",
      coutRetour: p.cout_retour,
      modesRetour: p.modes_retour,
      delaiEnvoiJours: p.delai_envoi_jours,
      delaiRemboursementJours: p.delai_remboursement_jours,
      lienPortailRetour: liens.portail_retour,
      serviceClientEmail: liens.service_client_email,
      serviceClientTelephone: liens.service_client_telephone,
      serviceClientPage: liens.service_client_page,
      notes: v.notes,
      politiqueSourceUrl: s.url,
      politiqueVerifieeLe: s.consultee_le,
    }),
    transporteurHabituel: v.transporteur_habituel ?? null,
    remarques: remarques ?? null,
  };
}
