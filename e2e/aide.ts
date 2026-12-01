import { expect, type Page } from "@playwright/test";
import { compteDemonstration } from "../src/app/compte-demonstration";

/** Connexion avec le compte de l'adaptateur mémoire ; l'application s'ouvre sur la Sonde (lot 0). */
export async function seConnecter(page: Page) {
  await page.goto("/connexion");
  await page.getByLabel("E-mail").fill(compteDemonstration.email);
  await page.getByLabel("Mot de passe").fill(compteDemonstration.motDePasse);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/sonde$/);
}
