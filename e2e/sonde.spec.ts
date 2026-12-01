import { expect, test } from "@playwright/test";
import { compteDemonstration } from "../src/app/compte-demonstration";

test("connexion puis enregistrement du code postal sur la sonde", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/connexion$/);
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();
  await expect(page.getByText(/inscri/i)).toHaveCount(0);

  await page.getByLabel("E-mail").fill(compteDemonstration.email);
  await page.getByLabel("Mot de passe").fill("mauvais-mot-de-passe");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("alert")).toHaveText("E-mail ou mot de passe incorrect.");

  await page.getByLabel("Mot de passe").fill(compteDemonstration.motDePasse);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/sonde$/);
  await expect(page.getByText("Dernière sauvegarde : aucune pour l'instant")).toBeVisible();

  await page.getByLabel("Code postal de livraison").fill("69003");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Enregistré" })).toBeVisible();
  await expect(page.getByLabel("Code postal de livraison")).toHaveValue("69003");
});

test("une adresse protégée renvoie à la connexion", async ({ page }) => {
  await page.goto("/sonde");
  await expect(page).toHaveURL(/\/connexion$/);
});

test("hors connexion, l'application s'ouvre et le signale", async ({ page, context }) => {
  await page.goto("/connexion");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();
  await expect(page.getByText("Hors connexion")).toBeVisible();
});
