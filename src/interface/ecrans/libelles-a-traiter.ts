// Libellés de l'écran « À traiter » (a-traiter.html) : les éléments de elementsATraiter (plan, 4.7), rangés par
// section, avec pour chacun une action principale et un lien secondaire. La simulation (tâche 3.11) appelle la même
// fonction avec une date fictive.
import { formaterDate } from "@/domaine/dates";
import { dateLimiteArticle, dateLimiteCommande } from "@/domaine/delais-retour";
import { compteurOnglet, elementsATraiter, type ElementATraiter, type Urgence } from "@/domaine/echeances";
import { lienDeSuivi } from "@/domaine/liens";
import { formaterMontant } from "@/domaine/montants";
import { etatArticle } from "@/domaine/statuts";
import type { DateCalendaire } from "@/domaine/types";
import type { Commande, EtapeRetour, Reglages, Retour, Transporteur, Vendeur } from "@/donnees/depot";
import { versFaits } from "@/donnees/faits";
import { texteUrgence, vueEcheance } from "./libelles-commande";
import { designations, origineRemboursement, vueCarteRetour, vueRetour } from "./libelles-retour";

export type ActionATraiter = {
  libelle: string;
  /** Message éphémère après l'action (« Collant long de course conservé »). */
  message: string;
} & ({ type: "etape"; retourId: string; etape: EtapeRetour } | { type: "garder_tout"; commandeId: string });

export type SecondaireATraiter =
  | { libelle: string; href: string }
  | { libelle: string; vers: string }
  | { libelle: string; archiver: string };

export interface VueElementATraiter {
  cle: string;
  urgence: Urgence;
  date: string | null;
  puce: string;
  titre: string;
  sousTitre: string;
  detail: string | null;
  jalon: { progression: number; report: boolean; texte: string | null } | null;
  /** Fiche du retour ou de la commande. */
  vers: string;
  action: ActionATraiter;
  secondaire: SecondaireATraiter | null;
}

export interface VueColisATraiter {
  cle: string;
  variante: "attendu" | "sans-suivi";
  titre: string;
  lignes: string[];
  commandeId: string;
  colisId: string | null;
  lienSuivi: string | null;
  lienRetrait: string | null;
  /** Commande sans suivi : formulaire de la commande, pour ajouter le colis. */
  vers: string | null;
}

export interface VueATraiter {
  /** Sections non vides, dans l'ordre du design ; « Plus tard » est repliée par l'écran. */
  sections: {
    cle: "en_retard" | "urgent" | "bientot" | "plus_tard";
    titre: string;
    elements: VueElementATraiter[];
  }[];
  colis: VueColisATraiter[];
  /** Pastille de l'onglet : éléments en retard et urgents. */
  compteur: number;
  /** « jeu. 31/12/2026 (Atelier Nord · Pull…) » : première échéance de « Plus tard », pour l'état vide. */
  prochaine: string | null;
}

const titresSections = {
  en_retard: "En retard",
  urgent: "Urgent",
  bientot: "Bientôt",
  plus_tard: "Plus tard",
};
const avecJour = (d: DateCalendaire) => formaterDate(d, "avecJour");
/** « sam. 19/12 ». */
const jourCourt = (d: DateCalendaire) => avecJour(d).slice(0, -5);
const titresRetour = {
  declarer_retour: "Déclarer le retour",
  envoyer_retour: "Envoyer le retour",
  relancer_remboursement: "Relancer le remboursement",
  verifier_remboursement: "Vérifier le remboursement",
} as const;
const actionsRetour: Record<
  keyof typeof titresRetour,
  { etape: EtapeRetour; libelle: string; message: string }
> = {
  declarer_retour: { etape: "declareLe", libelle: "Déclaré au vendeur", message: "Retour déclaré" },
  envoyer_retour: { etape: "envoyeLe", libelle: "Marquer envoyé", message: "Retour marqué envoyé" },
  relancer_remboursement: {
    etape: "emailRemboursementLe",
    libelle: "E-mail reçu",
    message: "E-mail de remboursement noté",
  },
  verifier_remboursement: {
    etape: "remboursementVerifieLe",
    libelle: "Vérifié sur mon compte",
    message: "Remboursement vérifié",
  },
};

function puce(e: ElementATraiter): string {
  if (e.type === "verifier_remboursement")
    return e.urgence === "en_retard" ? "En retard · à vérifier" : `À vérifier · ${e.joursRestants} j`;
  if (e.urgence === "sans_echeance" || e.joursRestants === null) return "Sans échéance";
  return texteUrgence(e.urgence, e.joursRestants) ?? "";
}

/** Contact du service client, s'il est connu : page, e-mail, puis téléphone. */
function contact(v: Vendeur): string | null {
  if (v.serviceClientPage) return v.serviceClientPage;
  if (v.serviceClientEmail) return `mailto:${v.serviceClientEmail}`;
  if (v.serviceClientTelephone) return `tel:${v.serviceClientTelephone.replace(/\s/g, "")}`;
  return null;
}

const progression = (jours: number, duree: number) => Math.min(1, Math.max(0, (duree - jours) / duree));

function elementDecider(
  e: ElementATraiter,
  c: Commande,
  site: Vendeur,
  vendeur: Vendeur,
  aujourdhui: DateCalendaire,
  reglages: Reglages,
): VueElementATraiter {
  const faits = versFaits(c, vendeur);
  const restants = c.articles.filter(
    (a) =>
      etatArticle(
        faits.articles.find((x) => x.id === a.id)!,
        faits,
      ) === "recu",
  );
  const noms = restants.map((a) => a.designation);
  const echeance = vueEcheance(c, vendeur, aujourdhui, reglages.delaisRappelJours);
  const limite = dateLimiteCommande(faits);
  const report = limite.etat === "definie" && limite.motifReport !== null ? limite : null;
  return {
    cle: `decider:${c.id}`,
    urgence: e.urgence,
    date: e.date ? avecJour(e.date) : null,
    puce: puce(e),
    titre: e.urgence === "en_retard" ? "Délai de retour dépassé" : "Garder ou retourner",
    sousTitre: `${site.nom} · ${noms[0] ?? ""}${noms.length > 1 ? ` + ${noms.length - 1} ${noms.length > 2 ? "autres" : "autre"}` : ""}`,
    detail: echeance.prudence ?? echeance.lignes[0]?.replace(/^Origine\s?:\s/u, "") ?? e.origine,
    jalon: report
      ? {
          progression: echeance.progression ?? 1,
          report: true,
          texte: `${report.origine === "legale" ? "Délai légal reporté" : "Délai reporté"} du ${jourCourt(
            report.dateRappel,
          )} au ${jourCourt(report.date)} (${report.motifReport})`,
        }
      : null,
    vers: `/commandes/${c.id}`,
    action: {
      type: "garder_tout",
      commandeId: c.id,
      libelle: "Je garde tout",
      message: noms.length === 1 ? `${noms[0]} conservé` : `${restants.length} articles conservés`,
    },
    secondaire:
      e.urgence === "en_retard"
        ? { libelle: "Archiver", archiver: c.id }
        : { libelle: "Créer un retour", vers: `/retours/nouveau?commande=${c.id}` },
  };
}

function elementRetour(
  e: ElementATraiter & { type: keyof typeof titresRetour },
  r: Retour,
  c: Commande,
  site: Vendeur,
  vendeur: Vendeur,
  transporteurs: Map<string, Transporteur>,
  aujourdhui: DateCalendaire,
  reglages: Reglages,
): VueElementATraiter {
  const faits = versFaits(c, vendeur);
  const rf = faits.retours.find((x) => x.id === r.id)!;
  const carte = vueCarteRetour(r, c, vendeur, aujourdhui, reglages);
  const engage = e.type !== "declarer_retour";
  let detail: string | null = null;
  let jalon: VueElementATraiter["jalon"] = null;
  let secondaire: SecondaireATraiter | null = null;
  const portail = vendeur.lienPortailRetour
    ? { libelle: "Portail de retour", href: vendeur.lienPortailRetour }
    : null;

  if (e.type === "declarer_retour") {
    if (e.date && e.dateCible && e.date !== e.dateCible) {
      detail = `Par prudence (limite légale : ${avecJour(e.date)})`;
      const motif = rf.articles
        .map((l) => faits.articles.find((a) => a.id === l.articleId))
        .map((a) => (a ? dateLimiteArticle(a, faits, { ignorerRetours: true }) : null))
        .find((l) => l?.etat === "definie" && l.dateRappel === e.dateCible);
      const legale = motif?.etat === "definie" ? motif.legale : null;
      const texteMotif = legale?.etat === "definie" && legale.motifReport ? ` (${legale.motifReport})` : "";
      jalon = {
        progression: progression(e.joursRestants ?? 0, 14),
        report: true,
        texte: `Limite légale reportée du ${jourCourt(e.dateCible)} au ${jourCourt(e.date)}${texteMotif}`,
      };
    }
    secondaire = portail;
  } else if (e.type === "envoyer_retour") {
    detail = vueRetour(r, c, vendeur, transporteurs, aujourdhui, reglages).echeance.ligne || null;
    secondaire = r.urlEtiquette ? { libelle: "Étiquette de retour", href: r.urlEtiquette } : portail;
  } else if (e.type === "relancer_remboursement") {
    detail = `${carte.montant} attendus · ${origineRemboursement(rf, faits.politique, vendeur)}`;
    const lien = contact(vendeur);
    secondaire = lien ? { libelle: "Contacter le vendeur", href: lien } : null;
  } else {
    const email = avecJour(rf.emailRemboursementLe!);
    detail =
      r.montantAnnonceCentimes !== null
        ? [`${formaterMontant(r.montantAnnonceCentimes, c.devise)} annoncés le ${email}`, carte.ecart]
            .filter(Boolean)
            .join(" · ")
        : `E-mail de remboursement reçu le ${email}`;
  }

  const action = actionsRetour[e.type];
  return {
    cle: `${e.type}:${r.id}`,
    urgence: e.urgence,
    date:
      e.type === "declarer_retour"
        ? e.dateCible
          ? `avant le ${avecJour(e.dateCible)}`
          : null
        : e.date
          ? avecJour(e.date)
          : null,
    puce: puce(e),
    titre: titresRetour[e.type],
    // Les maquettes montrent la variante une fois le retour engagé (envoyé), pas pour une simple décision.
    sousTitre: `${site.nom} · ${designations(r, c, engage)}`,
    detail,
    jalon,
    vers: `/retours/${r.id}`,
    action: {
      type: "etape",
      retourId: r.id,
      etape: action.etape,
      libelle: action.libelle,
      message: action.message,
    },
    secondaire,
  };
}

function elementColis(
  e: ElementATraiter,
  c: Commande,
  site: Vendeur,
  transporteurs: Map<string, Transporteur>,
  reglages: Reglages,
): VueColisATraiter {
  const k = e.colisId ? c.colis.find((x) => x.id === e.colisId) : undefined;
  if (!k) {
    const suivis = new Set(c.colis.map((x) => x.id));
    const sansColis = c.articles.filter(
      (a) => a.statut === "attendu" && (a.colis === null || !suivis.has(a.colis)),
    );
    return {
      cle: `sans-suivi:${c.id}`,
      variante: "sans-suivi",
      titre: site.nom,
      lignes: [
        sansColis.map((a) => a.designation).join(", "),
        `Commande du ${avecJour(c.dateCommande)} · pas encore de suivi`,
      ],
      commandeId: c.id,
      colisId: null,
      lienSuivi: null,
      lienRetrait: null,
      vers: `/commandes/${c.id}/modifier`,
    };
  }
  const t = k.transporteurId ? transporteurs.get(k.transporteurId) : undefined;
  const suivi = lienDeSuivi(t?.modeleUrlSuivi ?? null, k.numeroSuivi, k.codePostal ?? reglages.codePostal);
  const transport = [t?.nom ?? (k.numeroSuivi ? "Suivi" : "Colis"), k.numeroSuivi].filter(Boolean).join(" ");
  return {
    cle: `colis:${k.id}`,
    variante: "attendu",
    titre: site.nom,
    lignes: [
      c.articles
        .filter((a) => a.colis === k.id)
        .map((a) => a.designation)
        .join(", "),
      `${transport} · ${k.dateLivraisonPrevue ? `prévue le ${avecJour(k.dateLivraisonPrevue)}` : "livraison non datée"}`,
    ],
    commandeId: c.id,
    colisId: k.id,
    lienSuivi: "url" in suivi ? suivi.url : null,
    lienRetrait: k.urlRetrait,
    vers: null,
  };
}

export function vueATraiter({
  commandes,
  vendeurs,
  transporteurs,
  reglages,
  aujourdhui,
}: {
  commandes: Commande[];
  vendeurs: Map<string, Vendeur>;
  transporteurs: Map<string, Transporteur>;
  reglages: Reglages;
  aujourdhui: DateCalendaire;
}): VueATraiter {
  const parId = new Map(commandes.map((c) => [c.id, c]));
  const faits = commandes.flatMap((c) => {
    const vendeur = vendeurs.get(c.vendeurId);
    return vendeur ? [versFaits(c, vendeur)] : [];
  });
  const elements = elementsATraiter(faits, reglages, aujourdhui);
  const sections: VueATraiter["sections"] = (["en_retard", "urgent", "bientot", "plus_tard"] as const).map(
    (cle) => ({
      cle,
      titre: titresSections[cle],
      elements: [],
    }),
  );
  const colis: VueColisATraiter[] = [];
  for (const e of elements) {
    const c = parId.get(e.commandeId)!;
    const site = vendeurs.get(c.siteId);
    const vendeur = vendeurs.get(c.vendeurId)!;
    if (!site) continue;
    if (e.type === "colis_attendu") {
      colis.push(elementColis(e, c, site, transporteurs, reglages));
      continue;
    }
    let vue: VueElementATraiter;
    if (e.type === "decider_retour") vue = elementDecider(e, c, site, vendeur, aujourdhui, reglages);
    else {
      const r = c.retours.find((x) => x.id === e.retourId);
      if (!r) continue;
      vue = elementRetour({ ...e, type: e.type }, r, c, site, vendeur, transporteurs, aujourdhui, reglages);
    }
    const cle = e.urgence === "sans_echeance" ? "plus_tard" : e.urgence;
    sections.find((s) => s.cle === cle)!.elements.push(vue);
  }
  const plusTard = elements.find(
    (e) =>
      e.type !== "colis_attendu" && (e.urgence === "plus_tard" || e.urgence === "sans_echeance") && e.date,
  );
  const premierPlusTard = sections.find((s) => s.cle === "plus_tard")!.elements[0];
  return {
    sections: sections.filter((s) => s.elements.length > 0),
    colis,
    compteur: compteurOnglet(elements),
    prochaine:
      plusTard?.date && premierPlusTard ? `${avecJour(plusTard.date)} (${premierPlusTard.sousTitre})` : null,
  };
}
