import { describe, expect, it } from "vitest";
import { droitLegalParDefaut, formulaireVendeurVide, schemaVendeur, versFormulaireVendeur } from "./vendeur";

const altitude = {
  ...formulaireVendeurVide(),
  nom: "  Altitude Running ",
  siteWeb: "https://www.Altitude-Running.exemple/fr",
  delaiRetourJours: "14",
  departDelai: "reception_complete",
  retourGratuit: "oui",
  modesRetour: ["point_relais", "bureau_de_poste"],
  delaiRemboursementJours: "10",
};

const erreurs = (valeurs: unknown) => {
  const r = schemaVendeur.safeParse(valeurs);
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
};

describe("schemaVendeur", () => {
  it("lit la politique d'Altitude Running et normalise le domaine depuis le site (D4)", () =>
    expect(schemaVendeur.parse(altitude)).toEqual({
      nom: "Altitude Running",
      siteWeb: "https://www.Altitude-Running.exemple/fr",
      domaine: "altitude-running.exemple",
      nature: "boutique",
      delaiRetourJours: 14,
      departDelai: "reception_complete",
      droitRetractationLegal: true,
      retourGratuit: true,
      coutRetourCentimes: null,
      modesRetour: ["point_relais", "bureau_de_poste"],
      delaiEnvoiJours: null,
      delaiRemboursementJours: 10,
      lienPortailRetour: null,
      serviceClientEmail: null,
      serviceClientTelephone: null,
      serviceClientPage: null,
      transporteurHabituelId: null,
      delaisRappelJours: null,
      notes: null,
      politiqueSourceUrl: null,
      politiqueVerifieeLe: null,
    }));

  it("préfère le domaine saisi, normalisé", () =>
    expect(schemaVendeur.parse({ ...altitude, domaine: "WWW.Boutique.exemple/" }).domaine).toBe(
      "boutique.exemple",
    ));

  it("convertit le coût de retour en centimes, virgule ou point", () => {
    expect(
      schemaVendeur.parse({ ...altitude, retourGratuit: "non", coutRetour: "4,90" }).coutRetourCentimes,
    ).toBe(490);
    expect(schemaVendeur.parse({ ...altitude, retourGratuit: "", coutRetour: "6.5" })).toMatchObject({
      retourGratuit: null,
      coutRetourCentimes: 650,
    });
  });

  it("lit les seuils de rappel propres au vendeur", () =>
    expect(
      schemaVendeur.parse({ ...altitude, seuilBientot: "10", seuilUrgent: "3" }).delaisRappelJours,
    ).toEqual([10, 3]));

  it("lit la source de la politique et sa date de vérification", () =>
    expect(
      schemaVendeur.parse({
        ...altitude,
        politiqueSourceUrl: "https://altitude-running.exemple/retours",
        politiqueVerifieeLe: "2026-11-28",
      }),
    ).toMatchObject({
      politiqueSourceUrl: "https://altitude-running.exemple/retours",
      politiqueVerifieeLe: "2026-11-28",
    }));

  it("refuse avec des messages en français", () => {
    expect(erreurs({ ...altitude, nom: "  " })).toEqual({ nom: "Le nom est obligatoire." });
    expect(erreurs({ ...altitude, departDelai: "" })).toEqual({
      departDelai: "Indiquez le point de départ du délai.",
    });
    expect(erreurs({ ...altitude, delaiRetourJours: "14,5" })).toEqual({
      delaiRetourJours: "Nombre de jours entier, positif ou nul.",
    });
    expect(erreurs({ ...altitude, coutRetour: "gratuit" })).toEqual({
      coutRetour: "Montant invalide (exemple : 4,90).",
    });
    expect(erreurs({ ...altitude, coutRetour: "-2" })).toEqual({
      coutRetour: "Montant invalide (exemple : 4,90).",
    });
    expect(erreurs({ ...altitude, serviceClientEmail: "service@" })).toEqual({
      serviceClientEmail: "Adresse e-mail invalide.",
    });
    expect(erreurs({ ...altitude, seuilBientot: "10" })).toEqual({
      seuilUrgent: "Indiquez les deux seuils, ou aucun.",
    });
    expect(erreurs({ ...altitude, seuilBientot: "2", seuilUrgent: "7" })).toEqual({
      seuilBientot: "Le seuil « Bientôt » doit dépasser le seuil « Urgent ».",
    });
    expect(erreurs({ ...altitude, seuilBientot: "7", seuilUrgent: "0" })).toEqual({
      seuilUrgent: "Nombre de jours supérieur à 0.",
    });
    expect(erreurs({ ...altitude, politiqueVerifieeLe: "28/11/2026" })).toEqual({
      politiqueVerifieeLe: "Date invalide (format AAAA-MM-JJ).",
    });
  });
});

describe("droit légal proposé selon la nature", () => {
  it("est proposé à faux pour un particulier seulement (E3)", () => {
    expect(droitLegalParDefaut("particulier")).toBe(false);
    expect(droitLegalParDefaut("boutique")).toBe(true);
    expect(droitLegalParDefaut("vendeur_tiers")).toBe(true);
  });
});

describe("versFormulaireVendeur", () => {
  it("redonne des valeurs de formulaire qui se relisent à l'identique", () => {
    const saisi = schemaVendeur.parse({
      ...altitude,
      retourGratuit: "non",
      coutRetour: "4,90",
      seuilBientot: "10",
      seuilUrgent: "3",
      politiqueVerifieeLe: "2026-11-28",
    });
    const formulaire = versFormulaireVendeur(saisi);
    expect(formulaire).toMatchObject({
      coutRetour: "4,90",
      retourGratuit: "non",
      seuilBientot: "10",
      seuilUrgent: "3",
    });
    expect(schemaVendeur.parse(formulaire)).toEqual(saisi);
  });
  it("traite un retour gratuit inconnu et l'absence de valeurs", () => {
    const saisi = schemaVendeur.parse({ ...formulaireVendeurVide(), nom: "Placéo" });
    expect(versFormulaireVendeur(saisi)).toEqual({ ...formulaireVendeurVide(), nom: "Placéo" });
  });
});
