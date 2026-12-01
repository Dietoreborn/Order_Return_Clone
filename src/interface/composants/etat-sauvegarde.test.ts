import { describe, expect, it } from "vitest";
import { resumerSauvegarde } from "./etat-sauvegarde";

const a = (iso: string) => Date.parse(iso);
const maintenant = a("2026-12-17T09:00:00Z"); // jeudi 17/12/2026, 10:00 à Paris

describe("resumerSauvegarde", () => {
  it("signale l'absence de sauvegarde", () =>
    expect(resumerSauvegarde(null, maintenant)).toEqual({
      texte: "Dernière sauvegarde : aucune pour l'instant",
      enRetard: true,
    }));

  it("donne l'heure de Paris d'une copie du jour (heure d'hiver)", () =>
    expect(resumerSauvegarde({ faitLe: "2026-12-17T03:17:00+00:00", statut: "reussie" }, maintenant)).toEqual(
      {
        texte: "Dernière sauvegarde : aujourd'hui à 04:17",
        enRetard: false,
      },
    ));

  it("dit « hier » pour la veille à Paris", () =>
    expect(resumerSauvegarde({ faitLe: "2026-12-16T03:17:00Z", statut: "reussie" }, maintenant).texte).toBe(
      "Dernière sauvegarde : hier à 04:17",
    ));

  it("tient compte du changement de jour à Paris, pas en temps universel", () =>
    expect(resumerSauvegarde({ faitLe: "2026-12-16T23:30:00Z", statut: "reussie" }, maintenant).texte).toBe(
      "Dernière sauvegarde : aujourd'hui à 00:30",
    ));

  it("donne la date au format 08/12/2026 au-delà de la veille, et passe en retard", () =>
    expect(resumerSauvegarde({ faitLe: "2026-12-14T03:17:00Z", statut: "reussie" }, maintenant)).toEqual({
      texte: "Dernière sauvegarde : le 14/12/2026 à 04:17",
      enRetard: true,
    }));

  it("passe en retard au-delà de 48 heures, pas avant", () => {
    expect(
      resumerSauvegarde({ faitLe: "2026-12-15T10:00:00Z", statut: "reussie" }, maintenant).enRetard,
    ).toBe(false);
    expect(
      resumerSauvegarde({ faitLe: "2026-12-15T08:59:00Z", statut: "reussie" }, maintenant).enRetard,
    ).toBe(true);
  });

  it("donne l'heure de Paris en heure d'été", () =>
    expect(
      resumerSauvegarde({ faitLe: "2026-07-01T02:17:00Z", statut: "reussie" }, a("2026-07-01T08:00:00Z"))
        .texte,
    ).toBe("Dernière sauvegarde : aujourd'hui à 04:17"));

  it("signale une copie échouée comme un retard", () =>
    expect(resumerSauvegarde({ faitLe: "2026-12-17T03:17:00Z", statut: "echouee" }, maintenant)).toEqual({
      texte: "Dernière sauvegarde échouée : aujourd'hui à 04:17",
      enRetard: true,
    }));
});
