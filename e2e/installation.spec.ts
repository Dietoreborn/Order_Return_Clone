import { expect, test } from "@playwright/test";

test("la page déclare un manifeste français et enregistre un service worker", async ({ page, request }) => {
  await page.goto("/");
  const lien = page.locator("link[rel=manifest]");
  await expect(lien).toHaveCount(1);

  const pret = await page.evaluate(() =>
    Promise.race([
      navigator.serviceWorker.ready.then(() => true),
      new Promise<boolean>((resoudre) => setTimeout(() => resoudre(false), 10_000)),
    ]),
  );
  expect(pret).toBe(true);

  const adresse = await lien.getAttribute("href");
  expect(adresse).not.toBeNull();
  const reponse = await request.get(adresse ?? "");
  expect(reponse.ok()).toBe(true);
  expect((await reponse.text()).replace(/\s/g, "")).toContain('"lang":"fr"');
});

test("la page porte les balises d'installation iOS", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute("content", "yes");
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute("content", "Butoir");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", /180x180\.png$/);
  await expect(page.locator('meta[name="theme-color"]')).toHaveCount(2);
});
