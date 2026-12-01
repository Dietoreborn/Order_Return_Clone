import { describe, expect, it } from "vitest";
import { lireCommandeImportee } from "./import-commande";

/** Exemple de la section 6.4 du plan (AR-48213), avec un colis livré (D4). */
const exemple = {
  type: "commande",
  version_schema: 1,
  site: { nom: "Altitude Running", domaine: "altitude-running.exemple" },
  vendeur: { nom: "Altitude Running", domaine: "altitude-running.exemple" },
  numero: "AR-48213",
  lien: null,
  date_commande: "2026-11-28",
  montant_total: 189.9,
  frais_livraison: 0,
  devise: "EUR",
  date_limite_retour_annoncee: null,
  articles: [
    {
      designation: "Veste coupe-vent de trail — Homme",
      reference: "VCV-H-M-BN",
      variante: "M — Bleu nuit",
      quantite: 1,
      prix_unitaire: 129.9,
    },
    {
      designation: "Collant long de course",
      reference: "CLC-M",
      variante: "M",
      quantite: 1,
      prix_unitaire: 60.0,
    },
  ],
  colis: [
    {
      transporteur: "Colissimo",
      numero_suivi: "6A12345678901",
      url_retrait: null,
      date_expedition: "2026-12-02",
      date_livraison_prevue: "2026-12-05",
      date_livraison: null,
      articles: ["VCV-H-M-BN", "CLC-M"],
    },
  ],
  notes: null,
  remarques: "Pas de lien vers la commande dans l'e-mail.",
};
const avec = (modif: (o: Record<string, unknown> & typeof exemple) => void) => {
  const copie = structuredClone(exemple) as Record<string, unknown> & typeof exemple;
  modif(copie);
  return copie;
};
const erreurs = (objet: unknown) => {
  const r = lireCommandeImportee(objet);
  return r.ok ? [] : r.erreurs;
};

describe("lireCommandeImportee (plan, 6.3 et 6.5)", () => {
  it("lit l'exemple AR-48213 : site, vendeur, en-tête en texte de formulaire, articles, colis", () => {
    expect(lireCommandeImportee(exemple)).toEqual({
      ok: true,
      site: { nom: "Altitude Running", domaine: "altitude-running.exemple" },
      vendeur: { nom: "Altitude Running", domaine: "altitude-running.exemple" },
      entete: {
        numero: "AR-48213",
        dateCommande: "2026-11-28",
        montantTotal: "189,90",
        fraisLivraison: "0,00",
        devise: "EUR",
      },
      articles: [
        {
          designation: "Veste coupe-vent de trail — Homme",
          reference: "VCV-H-M-BN",
          variante: "M — Bleu nuit",
          quantite: "1",
          prixUnitaire: "129,90",
        },
        {
          designation: "Collant long de course",
          reference: "CLC-M",
          variante: "M",
          quantite: "1",
          prixUnitaire: "60,00",
        },
      ],
      colis: [
        {
          transporteur: "Colissimo",
          numeroSuivi: "6A12345678901",
          dateExpedition: "2026-12-02",
          dateLivraisonPrevue: "2026-12-05",
          articles: ["VCV-H-M-BN", "CLC-M"],
        },
      ],
      remarques: "Pas de lien vers la commande dans l'e-mail.",
    });
  });

  it("vendeur nul : il reprend le site ; devise nulle : EUR ; quantité nulle : 1 ; liens Markdown réduits", () => {
    const r = lireCommandeImportee(
      avec((o) => {
        o.vendeur = null as never;
        o.devise = null as never;
        o.articles[0]!.quantite = null as never;
        o.lien =
          "[https://altitude-running.exemple/c/48213](https://altitude-running.exemple/c/48213)" as never;
        o.colis = [];
      }),
    );
    expect(r).toMatchObject({
      ok: true,
      vendeur: { nom: "Altitude Running", domaine: "altitude-running.exemple" },
      entete: { devise: "EUR", lien: "https://altitude-running.exemple/c/48213" },
      colis: [],
    });
    expect(r.ok && r.articles[0]!.quantite).toBe("1");
  });

  it("colis livré (D4) : la date de livraison est lue", () => {
    const r = lireCommandeImportee(avec((o) => (o.colis[0]!.date_livraison = "2026-12-05" as never)));
    expect(r.ok && r.colis[0]!.dateLivraison).toBe("2026-12-05");
  });

  it("liste toutes les erreurs, en français, avec le nom des champs (critère 3)", () => {
    expect(
      erreurs(
        avec((o) => {
          o.site.nom = "" as never;
          o.date_commande = "28/11/2026";
          o.montant_total = "189,90" as never;
          o.articles[1]!.prix_unitaire = "soixante" as never;
          o.articles[1]!.quantite = 0;
          o.articles[0]!.designation = null as never;
          o.devise = "euros";
          o.colis[0]!.url_retrait = "retrait.exemple/qr" as never;
        }),
      ),
    ).toEqual([
      "Site — Nom : obligatoire",
      "Date de commande : date attendue au format AAAA-MM-JJ, par exemple 2026-12-17",
      "Total : nombre attendu avec un point, par exemple 24.90",
      "Devise : code à trois lettres attendu, par exemple EUR",
      "Article 1 — Désignation : obligatoire",
      "Article 2 — Quantité : nombre entier supérieur à 0 attendu",
      "Article 2 — Prix unitaire : nombre attendu, par exemple 24.90",
      "Colis 1 — Code de retrait : adresse attendue, commençant par https:// ou http://",
    ]);
  });

  it("date de commande et articles obligatoires", () => {
    expect(
      erreurs(
        avec((o) => {
          o.date_commande = null as never;
          o.articles = [];
        }),
      ),
    ).toEqual(["Date de commande : obligatoire", "Articles : au moins un article attendu"]);
    expect(erreurs(avec((o) => (o.articles = "deux vestes" as never)))).toEqual([
      "Articles : liste attendue",
    ]);
  });
});
