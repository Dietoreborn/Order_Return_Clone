import { describe, expect, it } from "vitest";
import { lireRetourImporte } from "./import-retour";

/** Exemple de la section 6.4 du plan. */
const exemple = {
  type: "retour",
  version_schema: 1,
  commande: { numero: "AR-48213", vendeur: "Altitude Running" },
  numero_retour: "RET-48213-1",
  motif: "Taille trop grande",
  mode_retour: "point_relais",
  articles: [{ designation: "Veste coupe-vent de trail — Homme", reference: "VCV-H-M-BN", quantite: 1 }],
  etapes: { declare_le: "2026-12-18", envoye_le: null, email_remboursement_le: null },
  colis_retour: {
    transporteur: "Mondial Relay",
    numero_suivi: "48291077",
    url_etiquette: "https://suivi.transporteur.exemple/etiquette/48291077",
    date_limite_envoi: "2027-01-01",
  },
  montant_annonce: null,
  devise: "EUR",
  notes: null,
};
const avec = (modif: (o: Record<string, unknown> & typeof exemple) => void) => {
  const copie = structuredClone(exemple) as Record<string, unknown> & typeof exemple;
  modif(copie);
  return copie;
};

describe("lireRetourImporte (plan, 6.3 et 6.5)", () => {
  it("lit l'exemple : commande à rapprocher, articles, valeurs de formulaire", () => {
    expect(lireRetourImporte(exemple)).toEqual({
      ok: true,
      commande: { numero: "AR-48213", vendeur: "Altitude Running" },
      articles: [{ designation: "Veste coupe-vent de trail — Homme", reference: "VCV-H-M-BN", quantite: 1 }],
      transporteur: "Mondial Relay",
      devise: "EUR",
      valeurs: {
        numeroRetour: "RET-48213-1",
        motif: "Taille trop grande",
        modeRetour: "point_relais",
        declareLe: "2026-12-18",
        numeroSuivi: "48291077",
        urlEtiquette: "https://suivi.transporteur.exemple/etiquette/48291077",
        dateLimiteEnvoi: "2027-01-01",
      },
      remarques: null,
    });
  });

  it("montant annoncé et e-mail de remboursement ; commande et colis absents", () => {
    const r = lireRetourImporte(
      avec((o) => {
        o.commande = null as never;
        o.colis_retour = null as never;
        o.montant_annonce = 54.9 as never;
        o.etapes.email_remboursement_le = "2026-12-20" as never;
      }),
    );
    expect(r).toMatchObject({
      ok: true,
      commande: { numero: null, vendeur: null },
      transporteur: null,
      valeurs: { montantAnnonce: "54,90", emailRemboursementLe: "2026-12-20" },
    });
  });

  it("liste toutes les erreurs, en français, avec le nom des champs", () => {
    const r = lireRetourImporte(
      avec((o) => {
        o.mode_retour = "laposte";
        o.articles[0]!.quantite = 1.5;
        o.etapes.declare_le = "18/12/2026";
        o.colis_retour.url_etiquette = "etiquette";
        o.montant_annonce = "54,90" as never;
      }),
    );
    expect(r).toEqual({
      ok: false,
      erreurs: [
        "Mode de retour : valeur inconnue « laposte » ; valeurs possibles : point_relais, bureau_de_poste, magasin, enlevement",
        "Article 1 — Quantité : nombre entier supérieur à 0 attendu",
        "Déclaré au vendeur le : date attendue au format AAAA-MM-JJ, par exemple 2026-12-17",
        "Étiquette ou QR code : adresse attendue, commençant par https:// ou http://",
        "Montant annoncé : nombre attendu avec un point, par exemple 24.90",
      ],
    });
  });

  it("au moins un article", () => {
    expect(lireRetourImporte(avec((o) => (o.articles = [])))).toEqual({
      ok: false,
      erreurs: ["Articles : au moins un article attendu"],
    });
  });
});
