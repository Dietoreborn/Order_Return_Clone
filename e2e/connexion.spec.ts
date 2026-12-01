import { expect, test } from "@playwright/test";
import { compteDemonstration } from "../src/app/compte-demonstration";

test("connexion : refus d'un mauvais mot de passe, puis « À traiter » en page d'accueil", async ({
  page,
}) => {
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
  await expect(page.getByRole("heading", { level: 1, name: "À traiter" })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/");
  // Premier lancement : aucune commande.
  await expect(page.locator('[data-composant="etat-vide"]')).toContainText(
    "Ne manquez plus aucune date limite",
  );
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "À traiter" }),
  ).toHaveAttribute("aria-current", "page");
});

test("une adresse protégée renvoie à la connexion", async ({ page }) => {
  await page.goto("/commandes");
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
