import { expect, type Page } from "@playwright/test";
import { compteDemonstration } from "../src/app/compte-demonstration";

/** Connexion avec le compte de l'adaptateur mémoire ; l'application s'ouvre sur « À traiter » (lot 3). */
export async function seConnecter(page: Page) {
  await page.goto("/connexion");
  await page.getByLabel("E-mail").fill(compteDemonstration.email);
  await page.getByLabel("Mot de passe").fill(compteDemonstration.motDePasse);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "À traiter" })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/");
}

/** Date des maquettes (jeudi 17/12/2026, 9 h 41 à Paris) : les échéances affichées sont celles du design. */
export async function figerDateDesMaquettes(page: Page) {
  await page.clock.setFixedTime(new Date("2026-12-17T09:41:00+01:00"));
}

/** Navigation par l'interface : un rechargement viderait l'adaptateur mémoire (session et données). */
export async function ouvrirOnglet(page: Page, onglet: "Commandes" | "Plus") {
  await page
    .getByRole("navigation", { name: "Navigation principale" })
    .getByRole("link", { name: onglet })
    .click();
}
