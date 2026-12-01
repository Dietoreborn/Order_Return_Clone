import { describe, expect, it } from "vitest";
import { apercuDesChangements, rapprocherTransporteur, rapprocherVendeur } from "./rapprochement";

const vendeurs = [
  { id: "v1", nom: "Altitude Running", domaine: "altitude-running.exemple", archiveLe: null },
  { id: "v2", nom: "Électro Discount", domaine: null, archiveLe: "2026-10-01T08:00:00Z" },
];
const transporteurs = [
  { id: "t1", nom: "Colissimo", motifNumero: "^[0-9][A-Z][0-9]{11}$", archiveLe: null },
  { id: "t2", nom: "Mondial Relay", motifNumero: "^[0-9]{8}$", archiveLe: null },
];

describe("rapprocherVendeur (plan, 6.6)", () => {
  it("par domaine normalisé d'abord", () =>
    expect(rapprocherVendeur("Autre nom", "https://www.Altitude-Running.exemple/retours", vendeurs)).toEqual({
      trouve: vendeurs[0],
      par: "domaine",
      archive: false,
    }));
  it("puis par nom, sans casse ni accents, archivés compris", () =>
    expect(rapprocherVendeur("electro discount", null, vendeurs)).toEqual({
      trouve: vendeurs[1],
      par: "nom",
      archive: true,
    }));
  it("sinon inconnu", () =>
    expect(rapprocherVendeur("Placéo", "placeo.exemple", vendeurs)).toEqual({
      inconnu: { nom: "Placéo", domaine: "placeo.exemple" },
    }));
});

describe("rapprocherTransporteur (plan, 6.6)", () => {
  it("par nom normalisé", () =>
    expect(rapprocherTransporteur("MONDIAL-RELAY", null, transporteurs)).toEqual({
      trouve: transporteurs[1],
      par: "nom",
    }));
  it("puis par le motif du numéro de suivi", () =>
    expect(rapprocherTransporteur("La Poste", "6A12345678901", transporteurs)).toEqual({
      trouve: transporteurs[0],
      par: "motif",
    }));
  it("sinon inconnu, ou aucun si rien n'est indiqué", () => {
    expect(rapprocherTransporteur("Chronopost", null, transporteurs)).toEqual({
      inconnu: { nom: "Chronopost" },
    });
    expect(rapprocherTransporteur(null, null, transporteurs)).toEqual({ aucun: true });
  });
});

describe("apercuDesChangements (plan, 6.6)", () => {
  const actuel = { nom: "Altitude Running", delai: "30", modes: ["magasin"], notes: "à garder" };
  it("ne liste que les champs indiqués qui changent ; rien n'est effacé", () =>
    expect(
      apercuDesChangements(actuel, { nom: "Altitude Running", delai: "14", modes: ["magasin"] }),
    ).toEqual([{ champ: "delai", avant: "30", apres: "14" }]));
  it("compare les listes par leur contenu, et ignore les valeurs vides", () =>
    expect(apercuDesChangements(actuel, { modes: ["point_relais"], notes: "" })).toEqual([
      { champ: "modes", avant: ["magasin"], apres: ["point_relais"] },
    ]));
});
