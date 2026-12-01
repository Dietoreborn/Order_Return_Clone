import { describe, expect, it } from "vitest";
import { lireVendeurImporte } from "./import-vendeur";

/** Exemple de la section 6.4 du plan. */
const exemple = {
  type: "vendeur",
  version_schema: 1,
  nom: "Altitude Running",
  site_web: "https://altitude-running.exemple",
  domaine: "altitude-running.exemple",
  nature: "boutique",
  politique: {
    delai_retour_jours: 14,
    depart_delai: "reception_complete",
    droit_retractation_legal: true,
    retour_gratuit: true,
    cout_retour: null,
    modes_retour: ["point_relais", "bureau_de_poste"],
    delai_envoi_jours: null,
    delai_remboursement_jours: 10,
  },
  liens: {
    portail_retour: "https://altitude-running.exemple/retours",
    service_client_email: "contact@altitude-running.exemple",
    service_client_telephone: null,
    service_client_page: "https://altitude-running.exemple/contact",
  },
  transporteur_habituel: "Colissimo",
  notes: null,
  source_politique: {
    url: "https://altitude-running.exemple/conditions-de-retour",
    consultee_le: "2026-11-28",
  },
};

const avec = (modif: (o: typeof exemple) => void) => {
  const copie = structuredClone(exemple);
  modif(copie);
  return copie;
};
const erreurs = (objet: unknown) => {
  const r = lireVendeurImporte(objet);
  return r.ok ? [] : r.erreurs;
};

describe("lireVendeurImporte (plan, 6.3)", () => {
  it("convertit l'exemple 6.4 en valeurs du formulaire, sans les champs nuls", () =>
    expect(lireVendeurImporte(exemple)).toEqual({
      ok: true,
      valeurs: {
        nom: "Altitude Running",
        siteWeb: "https://altitude-running.exemple",
        domaine: "altitude-running.exemple",
        nature: "boutique",
        delaiRetourJours: "14",
        departDelai: "reception_complete",
        droitRetractationLegal: true,
        retourGratuit: "oui",
        modesRetour: ["point_relais", "bureau_de_poste"],
        delaiRemboursementJours: "10",
        lienPortailRetour: "https://altitude-running.exemple/retours",
        serviceClientEmail: "contact@altitude-running.exemple",
        serviceClientPage: "https://altitude-running.exemple/contact",
        politiqueSourceUrl: "https://altitude-running.exemple/conditions-de-retour",
        politiqueVerifieeLe: "2026-11-28",
      },
      transporteurHabituel: "Colissimo",
      remarques: null,
    }));

  it("convertit un coût en euros, retour gratuit « non », et tolère les nombres écrits en texte", () => {
    const r = lireVendeurImporte(
      avec((o) => {
        o.politique.retour_gratuit = false;
        (o.politique as Record<string, unknown>).cout_retour = 4.9;
        (o.politique as Record<string, unknown>).delai_envoi_jours = "7";
      }),
    );
    expect(r.ok && [r.valeurs.retourGratuit, r.valeurs.coutRetour, r.valeurs.delaiEnvoiJours]).toEqual([
      "non",
      "4,90",
      "7",
    ]);
  });

  it("une liste de modes vide, des blocs absents ou nuls ne produisent aucune valeur", () => {
    const r = lireVendeurImporte({
      type: "vendeur",
      version_schema: 1,
      nom: " Placéo ",
      politique: { modes_retour: [] },
      liens: null,
    });
    expect(r).toEqual({ ok: true, valeurs: { nom: "Placéo" }, transporteurHabituel: null, remarques: null });
  });

  it("réponse réelle d'une IA (Amazon, 30/11/2026) : liens Markdown de l'interface de l'IA réduits à l'adresse", () =>
    expect(
      lireVendeurImporte({
        type: "vendeur",
        version_schema: 1,
        nom: "Amazon",
        site_web: "[https://amazon.fr](https://amazon.fr)",
        domaine: "amazon.fr",
        nature: null,
        politique: { delai_retour_jours: null, modes_retour: [], cout_retour: null },
        liens: { portail_retour: "<https://www.amazon.fr/retours>", service_client_page: null },
        transporteur_habituel: null,
        notes: "Voir [la page d'aide](https://www.amazon.fr/aide) pour le détail.",
        source_politique: null,
      }),
    ).toEqual({
      ok: true,
      valeurs: {
        nom: "Amazon",
        siteWeb: "https://amazon.fr",
        domaine: "amazon.fr",
        lienPortailRetour: "https://www.amazon.fr/retours",
        notes: "Voir [la page d'aide](https://www.amazon.fr/aide) pour le détail.",
      },
      transporteurHabituel: null,
      remarques: null,
    }));

  it("messages de la section 6.5, par champ", () => {
    expect(erreurs(avec((o) => ((o.politique as Record<string, unknown>).cout_retour = "24,90")))).toEqual([
      "Coût du retour : nombre attendu avec un point, par exemple 24.90",
    ]);
    expect(erreurs(avec((o) => ((o.politique as Record<string, unknown>).cout_retour = "gratuit")))).toEqual([
      "Coût du retour : nombre attendu, par exemple 24.90",
    ]);
    expect(erreurs(avec((o) => ((o.politique as Record<string, unknown>).cout_retour = 4.999)))).toEqual([
      "Coût du retour : deux décimales au plus, par exemple 24.90",
    ]);
    expect(erreurs(avec((o) => (o.source_politique.consultee_le = "28/11/2026")))).toEqual([
      "Vérifiée le : date attendue au format AAAA-MM-JJ, par exemple 2026-12-17",
    ]);
    expect(erreurs(avec((o) => (o.source_politique.consultee_le = "2026-02-30")))).toEqual([
      "Vérifiée le : date attendue au format AAAA-MM-JJ, par exemple 2026-12-17",
    ]);
    expect(erreurs(avec((o) => (o.nature = "magasin")))).toEqual([
      "Nature : valeur inconnue « magasin » ; valeurs possibles : boutique, place_de_marche, vendeur_tiers, particulier",
    ]);
    expect(erreurs(avec((o) => (o.politique.modes_retour = ["point_relais", "drive"])))).toEqual([
      "Modes de retour : valeur inconnue « drive » ; valeurs possibles : point_relais, bureau_de_poste, magasin, enlevement",
    ]);
    expect(erreurs(avec((o) => ((o as Record<string, unknown>).nom = null)))).toEqual([
      "Nom du vendeur : obligatoire",
    ]);
    expect(
      erreurs(avec((o) => ((o.politique as Record<string, unknown>).delai_retour_jours = "14 jours"))),
    ).toEqual(["Délai de retour : nombre entier de jours attendu, par exemple 14"]);
    expect(erreurs(avec((o) => (o.politique.delai_remboursement_jours = -3)))).toEqual([
      "Délai de remboursement : nombre entier de jours attendu, par exemple 14",
    ]);
    expect(erreurs(avec((o) => ((o.politique as Record<string, unknown>).retour_gratuit = "oui")))).toEqual([
      "Retour gratuit : true ou false attendu",
    ]);
    expect(erreurs(avec((o) => ((o.liens as Record<string, unknown>).portail_retour = 12)))).toEqual([
      "Portail de retour : texte attendu",
    ]);
    expect(erreurs(avec((o) => ((o as Record<string, unknown>).politique = "14 jours")))).toEqual([
      "Politique de retour : objet attendu",
    ]);
  });

  it("collecte toutes les erreurs, pas seulement la première", () =>
    expect(
      erreurs(
        avec((o) => {
          o.nature = "magasin";
          o.source_politique.consultee_le = "hier";
        }),
      ),
    ).toHaveLength(2));
});
