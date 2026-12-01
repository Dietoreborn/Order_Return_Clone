// Libellés d'un retour (retours.html, retour-detail.html), calculés par le module de règles à partir des faits.
import { ajouterJours, ecartEnJours, formaterDate, plusProche } from "@/domaine/dates";
import { dateLimiteArticle } from "@/domaine/delais-retour";
import { urgence as calculerUrgence, type Urgence } from "@/domaine/echeances";
import { formaterMontant } from "@/domaine/montants";
import {
  dateLimiteEnvoi,
  dateRemboursementAttendue,
  ecartsMontants,
  etatRetour,
  montantAttendu,
  type EtatRetour,
} from "@/domaine/retours";
import type { Centimes, CommandeFaits, DateCalendaire, RetourFaits } from "@/domaine/types";
import type { Commande, EtapeRetour, Reglages, Retour, Transporteur, Vendeur } from "@/donnees/depot";
import { versFaits } from "@/donnees/faits";
import { libellesModes } from "./libelles-vendeur";

export interface VueRetour {
  titre: string;
  sousTitre: string;
  etat: EtatRetour;
  echeance: { titre: string; urgence: Urgence; urgenceTexte: string; ligne: string };
  action: { etape: EtapeRetour | "archiver" | "desarchiver"; libelle: string };
  etapes: { etape: EtapeRetour; libelle: string; valeur: string; fait: boolean }[];
  montants: { lignes: { libelle: string; valeur: string }[]; ecart: string | null };
}

export const libellesEtapes: Record<EtapeRetour, { long: string; court: string }> = {
  declareLe: { long: "Déclaré au vendeur", court: "Déclaré" },
  envoyeLe: { long: "Envoyé", court: "Envoyé" },
  emailRemboursementLe: { long: "E-mail de remboursement reçu", court: "E-mail" },
  remboursementVerifieLe: { long: "Remboursement vérifié", court: "Vérifié" },
};
const ordreEtapes: EtapeRetour[] = [
  "declareLe",
  "envoyeLe",
  "emailRemboursementLe",
  "remboursementVerifieLe",
];

const actions: Record<EtatRetour, VueRetour["action"]> = {
  a_declarer: { etape: "declareLe", libelle: "Déclaré au vendeur" },
  a_envoyer: { etape: "envoyeLe", libelle: "Marquer envoyé" },
  attente_remboursement: { etape: "emailRemboursementLe", libelle: "E-mail reçu" },
  a_verifier: { etape: "remboursementVerifieLe", libelle: "Vérifié sur mon compte" },
  termine: { etape: "archiver", libelle: "Archiver" },
  archive: { etape: "desarchiver", libelle: "Désarchiver" },
};

const libellesUrgence: Record<Urgence, string> = {
  en_retard: "En retard",
  urgent: "Urgent",
  bientot: "Bientôt",
  plus_tard: "Plus tard",
  sans_echeance: "Sans échéance",
};

const court = (d: DateCalendaire) => formaterDate(d, "court");
const jourMois = (d: DateCalendaire) => court(d).slice(0, 5);
const avecJour = (d: DateCalendaire) => formaterDate(d, "avecJour");
/** « −5,00 € », « +2,00 € » : le signe moins typographique du design. */
const signe = (c: Centimes, devise: string) =>
  c < 0 ? formaterMontant(c, devise).replace("-", "−") : `+${formaterMontant(c, devise)}`;

/** La commande avec ce retour-ci (le retour fourni prime sur celui que la commande a chargé). */
function avecRetour(c: Commande, r: Retour): Commande {
  return { ...c, retours: [...c.retours.filter((x) => x.id !== r.id), r] };
}

interface Analyse {
  etat: EtatRetour;
  /** Date qui fixe l'urgence (avant report, par prudence) ; null sans échéance. */
  cible: DateCalendaire | null;
  urgence: Urgence;
  jours: number | null;
  echeance: VueRetour["echeance"];
}

function analyser(
  r: Retour,
  c: Commande,
  vendeur: Vendeur,
  transporteurs: Map<string, Transporteur> | null,
  aujourdhui: DateCalendaire,
  reglages: Reglages,
): Analyse & { attendu: Centimes } {
  const faits = versFaits(avecRetour(c, r), vendeur);
  const rf = faits.retours.find((x) => x.id === r.id)!;
  const etat = etatRetour(rf);
  const seuils = vendeur.delaisRappelJours ?? reglages.delaisRappelJours;
  const attendu = montantAttendu(rf, faits.articles).montant;
  const transport = [r.transporteurId ? transporteurs?.get(r.transporteurId)?.nom : null, r.numeroSuivi]
    .filter(Boolean)
    .join(" ");
  const avecTransport = (texte: string) => [texte, transport].filter(Boolean).join(" · ");
  const sans = (titre: string, urgenceTexte: string, ligne: string): Analyse => ({
    etat,
    cible: null,
    urgence: "sans_echeance",
    jours: null,
    echeance: { titre, urgence: "sans_echeance", urgenceTexte, ligne },
  });
  const date = (
    cible: DateCalendaire,
    titre: string,
    ligne: string,
    texte?: (u: Urgence, j: number) => string,
  ) => {
    const u = calculerUrgence(cible, aujourdhui, seuils);
    const j = ecartEnJours(aujourdhui, cible);
    const urgenceTexte = texte
      ? texte(u, j)
      : u === "en_retard"
        ? `En retard · ${-j} j`
        : `${libellesUrgence[u]} · ${j} j`;
    return { etat, cible, urgence: u, jours: j, echeance: { titre, urgence: u, urgenceTexte, ligne } };
  };

  let analyse: Analyse;
  if (etat === "a_declarer") {
    const limites = rf.articles.flatMap((ligne) => {
      const a = faits.articles.find((x) => x.id === ligne.articleId);
      const l = a ? dateLimiteArticle(a, faits, { ignorerRetours: true }) : null;
      return l?.etat === "definie" ? [l] : [];
    });
    const limite = plusProche(...limites.map((l) => l.date));
    const cible = plusProche(...limites.map((l) => l.dateRappel));
    const mode = r.modeRetour ? `Mode prévu : ${libellesModes[r.modeRetour]}` : null;
    if (!limite || !cible) analyse = sans("À déclarer", "À déclarer", mode ?? "");
    else {
      const prudence = cible !== limite ? `Par prudence (limite légale : ${avecJour(limite)})` : null;
      analyse = date(cible, `Avant le ${avecJour(cible)}`, [prudence, mode].filter(Boolean).join(" · "));
    }
  } else if (etat === "a_envoyer") {
    const envoi = dateLimiteEnvoi(rf, faits.politique)!;
    const declare = jourMois(rf.declareLe!);
    const origine =
      envoi.origine === "saisie"
        ? "Date limite d'envoi indiquée par le vendeur"
        : envoi.origine === "vendeur"
          ? `Délai du vendeur pour envoyer (${vendeur.delaiEnvoiJours} jours après déclaration du ${declare})`
          : `Délai légal pour envoyer (14 jours après déclaration du ${declare})`;
    analyse = date(envoi.date, `À envoyer avant le ${avecJour(envoi.date)}`, origine);
  } else if (etat === "attente_remboursement") {
    const attendue = dateRemboursementAttendue(rf, faits.politique)!;
    const origine = origineRemboursement(rf, faits.politique, vendeur);
    analyse = date(attendue, `Au plus tard le ${avecJour(attendue)}`, avecTransport(origine));
  } else if (etat === "a_verifier") {
    const echeance = ajouterJours(rf.emailRemboursementLe!, reglages.delaiVerificationJours);
    const ligne = avecTransport(`E-mail de remboursement reçu le ${avecJour(rf.emailRemboursementLe!)}`);
    analyse =
      ecartEnJours(echeance, aujourdhui) >= 0
        ? {
            etat,
            cible: echeance,
            urgence: "en_retard",
            jours: ecartEnJours(aujourdhui, echeance),
            echeance: {
              titre: `À vérifier depuis le ${avecJour(echeance)}`,
              urgence: "en_retard",
              urgenceTexte: "À vérifier",
              ligne,
            },
          }
        : date(
            echeance,
            `À vérifier avant le ${avecJour(echeance)}`,
            ligne,
            (_u, j) => `À vérifier · ${j} j`,
          );
  } else {
    const constate = rf.montantConstate;
    const m = (c2: Centimes) => formaterMontant(c2, c.devise);
    if (etat === "termine") {
      const ligne =
        constate !== null && constate === attendu && rf.montantAnnonce === attendu
          ? `${m(attendu)} attendus, annoncés et constatés`
          : constate !== null
            ? `${m(constate)} constatés sur le compte`
            : "";
      analyse = sans(`Remboursement vérifié le ${court(rf.remboursementVerifieLe!)}`, "Terminé", ligne);
    } else {
      const ligne = rf.remboursementVerifieLe
        ? `Terminé le ${avecJour(rf.remboursementVerifieLe)} · ${m(constate ?? attendu)} vérifiés`
        : "";
      analyse = sans("Retour archivé (lecture seule)", "Archivé", ligne);
    }
  }
  return { ...analyse, attendu };
}

/** Origine de la date de remboursement attendue (retour envoyé) : « Remboursement légal (14 jours après déclaration du 24/11) ». */
export function origineRemboursement(
  rf: RetourFaits,
  politique: CommandeFaits["politique"],
  vendeur: Vendeur,
): string {
  const attendue = dateRemboursementAttendue(rf, politique);
  if (rf.declareLe && attendue === ajouterJours(rf.declareLe, 14))
    return `Remboursement légal (14 jours après déclaration du ${jourMois(rf.declareLe)})`;
  if (rf.envoyeLe && attendue === rf.envoyeLe)
    return `Remboursement légal (à l'envoi du ${jourMois(rf.envoyeLe)})`;
  return `Délai de remboursement du vendeur (${vendeur.delaiRemboursementJours} jours après l'envoi)`;
}

/** « Veste coupe-vent de trail + 1 autre · RET-1 » : articles d'un retour, avec ou sans leur variante. */
export function designations(r: Retour, c: Commande, avecVariante: boolean): string {
  const noms = r.articles.map((l) => {
    const a = c.articles.find((x) => x.id === l.articleId);
    if (!a) return "Article retiré";
    return avecVariante && a.variante ? `${a.designation} — ${a.variante}` : a.designation;
  });
  const autres = noms.length - 1;
  const texte = `${noms[0] ?? ""}${autres > 0 ? ` + ${autres} ${autres > 1 ? "autres" : "autre"}` : ""}`;
  return r.numeroRetour ? `${texte} · ${r.numeroRetour}` : texte;
}

/** Fiche d'un retour : échéance de l'étape en cours, action principale, étapes, montants. */
export function vueRetour(
  r: Retour,
  c: Commande,
  vendeur: Vendeur,
  transporteurs: Map<string, Transporteur>,
  aujourdhui: DateCalendaire,
  reglages: Reglages,
): VueRetour {
  const a = analyser(r, c, vendeur, transporteurs, aujourdhui, reglages);
  const premiereManquante = ordreEtapes.find((e) => r[e] === null);
  const etapes = ordreEtapes.map((etape) => {
    const date = r[etape];
    let valeur = "—";
    if (date) valeur = court(date);
    else if (a.etat !== "archive" && etape === premiereManquante) {
      valeur =
        a.etat === "a_verifier"
          ? "À vérifier"
          : a.etat === "attente_remboursement" && a.urgence === "en_retard"
            ? "En retard"
            : "À faire";
    }
    return { etape, libelle: libellesEtapes[etape].long, valeur, fait: date !== null };
  });

  const m = (x: Centimes) => formaterMontant(x, c.devise);
  const faits = versFaits(avecRetour(c, r), vendeur).retours.find((x) => x.id === r.id)!;
  const ecarts = ecartsMontants(faits, a.attendu);
  const fini = a.etat === "termine" || a.etat === "archive";
  let lignes: VueRetour["montants"]["lignes"];
  if (fini) {
    lignes = [
      r.montantConstateCentimes !== null
        ? { libelle: "Constaté sur le compte", valeur: m(r.montantConstateCentimes) }
        : { libelle: "Montant attendu", valeur: m(a.attendu) },
    ];
  } else if (r.montantAnnonceCentimes !== null || r.montantConstateCentimes !== null) {
    lignes = [{ libelle: "Attendu", valeur: m(a.attendu) }];
    if (r.montantAnnonceCentimes !== null)
      lignes.push({ libelle: "Annoncé", valeur: m(r.montantAnnonceCentimes) });
    if (r.montantConstateCentimes !== null)
      lignes.push({ libelle: "Constaté sur le compte", valeur: m(r.montantConstateCentimes) });
  } else lignes = [{ libelle: "Montant attendu", valeur: m(a.attendu) }];
  const ecart =
    r.montantConstateCentimes !== null
      ? ecarts.constateMoinsAttendu
      : fini
        ? null
        : ecarts.annonceMoinsAttendu;

  return {
    titre: designations(r, c, false),
    sousTitre: [vendeur.nom, c.numero].filter(Boolean).join(" · "),
    etat: a.etat,
    echeance: a.echeance,
    action: actions[a.etat],
    etapes,
    montants: { lignes, ecart: ecart === null ? null : `Écart : ${signe(ecart, c.devise)}` },
  };
}

/** Libellé court de l'état d'un retour (« Retour lié · À déclarer », filtres). */
export const libellesEtatRetour: Record<EtatRetour, string> = {
  a_declarer: "À déclarer",
  a_envoyer: "À envoyer",
  attente_remboursement: "Remboursement attendu",
  a_verifier: "À vérifier",
  termine: "Terminé",
  archive: "Archivé",
};

export interface VueCarteRetour {
  etat: EtatRetour;
  titre: string;
  articles: string;
  montant: string;
  etapes: { libelle: string; fait: boolean }[];
  urgence: Urgence;
  puce: string;
  ecart: string | null;
  /** Rang d'urgence puis date cible : ordre de la liste. */
  tri: readonly [number, string];
}

const rangs: Record<Urgence, number> = {
  en_retard: 0,
  urgent: 1,
  bientot: 2,
  plus_tard: 3,
  sans_echeance: 4,
};

/** Carte de la liste des retours (retours.html). */
export function vueCarteRetour(
  r: Retour,
  c: Commande,
  vendeur: Vendeur,
  aujourdhui: DateCalendaire,
  reglages: Reglages,
): VueCarteRetour {
  const a = analyser(r, c, vendeur, null, aujourdhui, reglages);
  const j = a.jours;
  const puces: Record<EtatRetour, string> = {
    a_declarer: j === null ? "À déclarer" : `À déclarer · ${j} j`,
    a_envoyer: `À envoyer · ${j} j`,
    attente_remboursement:
      a.urgence === "en_retard" ? `En retard · ${-(j ?? 0)} j` : `Remboursement · ${j} j`,
    a_verifier: "À vérifier",
    termine: "Terminé",
    archive: "Archivé",
  };
  const faits = versFaits(avecRetour(c, r), vendeur).retours.find((x) => x.id === r.id)!;
  const ecarts = ecartsMontants(faits, a.attendu);
  const ecart = r.montantConstateCentimes !== null ? ecarts.constateMoinsAttendu : ecarts.annonceMoinsAttendu;
  return {
    etat: a.etat,
    titre: vendeur.nom,
    articles: designations(r, c, true),
    montant: formaterMontant(a.attendu, c.devise),
    etapes: ordreEtapes.map((e) => ({ libelle: libellesEtapes[e].court, fait: r[e] !== null })),
    urgence: a.urgence,
    puce: puces[a.etat],
    ecart:
      ecart === null || a.etat === "termine" || a.etat === "archive"
        ? null
        : `Écart : ${signe(ecart, c.devise)}`,
    tri: [rangs[a.urgence], a.cible ?? "9999-12-31"],
  };
}

/**
 * Articles qu'un retour peut contenir, et plafond de chacun : quantité achetée moins celles des autres retours (tous,
 * archivés compris, comme le contrôle de la base). Seuls les articles reçus se retournent.
 */
export function candidatsRetour(c: Commande, retourId: string | null): { id: string; plafond: number }[] {
  return c.articles.flatMap((a) => {
    const ailleurs = c.retours
      .filter((r) => r.id !== retourId)
      .flatMap((r) => r.articles)
      .filter((l) => l.articleId === a.id)
      .reduce((n, l) => n + l.quantite, 0);
    const dansCeRetour =
      c.retours.find((r) => r.id === retourId)?.articles.some((l) => l.articleId === a.id) ?? false;
    const plafond = a.quantite - ailleurs;
    return (a.statut === "recu" || dansCeRetour) && plafond > 0 ? [{ id: a.id, plafond }] : [];
  });
}
