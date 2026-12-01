import { describe, expect, it } from "vitest";
import { d, politique, recu, retour } from "./fabriques.test-utils";
import {
  dateLegaleRemboursement,
  dateLimiteEnvoi,
  dateRemboursementAttendue,
  ecartsMontants,
  etatRetour,
  montantAttendu,
} from "./retours";

const declare = retour("r", { declareLe: d("2026-12-01") });

describe("dateLimiteEnvoi", () => {
  it("T8a : 14 jours après la déclaration sans délai du vendeur", () =>
    expect(dateLimiteEnvoi(declare, politique())).toEqual({ date: "2026-12-15", origine: "legale" }));
  it("T8b : selon le délai d'envoi du vendeur", () =>
    expect(dateLimiteEnvoi(declare, politique({ delaiEnvoiJours: 30 }))).toEqual({
      date: "2026-12-31",
      origine: "vendeur",
    }));
  it("la date saisie l'emporte (validité de l'étiquette)", () =>
    expect(
      dateLimiteEnvoi(
        { ...declare, dateLimiteEnvoiSaisie: d("2026-12-10") },
        politique({ delaiEnvoiJours: 30 }),
      ),
    ).toEqual({ date: "2026-12-10", origine: "saisie" }));
  it("n'existe pas avant la déclaration", () => expect(dateLimiteEnvoi(retour("r"), politique())).toBeNull());
});

describe("remboursement", () => {
  it("T8c : au plus tard 14 jours après la déclaration, une fois le colis envoyé", () =>
    expect(dateLegaleRemboursement({ ...declare, envoyeLe: d("2026-12-03") })).toBe("2026-12-15"));
  it("T8d : la date légale suit un envoi tardif ; la date attendue ajoute le délai annoncé", () => {
    const r = { ...declare, envoyeLe: d("2026-12-20") };
    expect(dateLegaleRemboursement(r)).toBe("2026-12-20");
    expect(dateRemboursementAttendue(r, politique({ delaiRemboursementJours: 10 }))).toBe("2026-12-30");
  });
  it("sans délai annoncé, la date attendue est la date légale", () =>
    expect(dateRemboursementAttendue({ ...declare, envoyeLe: d("2026-12-03") }, politique())).toBe(
      "2026-12-15",
    ));
  it("n'existe pas tant que le retour n'est pas déclaré et envoyé", () => {
    expect(dateLegaleRemboursement(declare)).toBeNull();
    expect(dateLegaleRemboursement(retour("r", { envoyeLe: d("2026-12-03") }))).toBeNull();
    expect(dateRemboursementAttendue(declare, politique({ delaiRemboursementJours: 10 }))).toBeNull();
  });
});

describe("montantAttendu (T30)", () => {
  const articles = [
    recu("a", "2026-12-05", { prixUnitaire: 12990 }),
    recu("b", "2026-12-05", { quantite: 3, prixUnitaire: 1250 }),
    recu("c", "2026-12-05"),
  ];
  const lignes = [
    { articleId: "a", quantite: 1 },
    { articleId: "b", quantite: 2 },
  ];
  it("additionne quantité retournée × prix unitaire", () =>
    expect(montantAttendu(retour("r", { articles: lignes }), articles)).toEqual({
      montant: 15490,
      complet: true,
    }));
  it("prend le montant saisi quand il existe", () =>
    expect(montantAttendu(retour("r", { articles: lignes, montantAttenduSaisi: 15000 }), articles)).toEqual({
      montant: 15000,
      complet: true,
    }));
  it("signale un prix manquant", () =>
    expect(
      montantAttendu(retour("r", { articles: [...lignes, { articleId: "c", quantite: 1 }] }), articles),
    ).toEqual({ montant: 15490, complet: false }));
  it("signale un article introuvable", () =>
    expect(montantAttendu(retour("r", { articles: [{ articleId: "x", quantite: 1 }] }), articles)).toEqual({
      montant: 0,
      complet: false,
    }));
});

describe("ecartsMontants", () => {
  it("T30 : annoncé 149,90 € pour 150,00 € attendus", () =>
    expect(ecartsMontants(retour("r", { montantAnnonce: 14990 }), 15000)).toEqual({
      annonceMoinsAttendu: -10,
      constateMoinsAnnonce: null,
      constateMoinsAttendu: null,
    }));
  it("T32 : annoncé 49,90 € pour 54,90 € attendus ; un écart nul n'est pas signalé", () =>
    expect(ecartsMontants(retour("r", { montantAnnonce: 4990, montantConstate: 4990 }), 5490)).toEqual({
      annonceMoinsAttendu: -500,
      constateMoinsAnnonce: null,
      constateMoinsAttendu: -500,
    }));
});

describe("etatRetour", () => {
  it.each([
    [{}, "a_declarer"],
    [{ declareLe: d("2026-12-01") }, "a_envoyer"],
    [{ declareLe: d("2026-12-01"), envoyeLe: d("2026-12-03") }, "attente_remboursement"],
    [{ envoyeLe: d("2026-12-03"), emailRemboursementLe: d("2026-12-10") }, "a_verifier"],
    [{ emailRemboursementLe: d("2026-12-10"), remboursementVerifieLe: d("2026-12-15") }, "termine"],
    [{ remboursementVerifieLe: d("2026-12-15"), archiveLe: "2026-12-16T08:00:00Z" }, "archive"],
  ])("%o → %s", (faits, etat) => expect(etatRetour(retour("r", faits))).toBe(etat));
});
