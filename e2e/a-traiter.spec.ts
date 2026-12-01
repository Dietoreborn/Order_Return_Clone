// Lot 3 : écran « À traiter », page d'accueil (a-traiter.html), avec le jeu de démonstration vu le jeudi 17/12/2026.
import { expect, test, type Page } from "@playwright/test";
import { figerDateDesMaquettes, ouvrirOnglet, seConnecter } from "./aide";
import { chargerCommandesDemonstration, chargerDemonstration } from "./donnees-demonstration";

async function ouvrirATraiter(page: Page) {
  await page
    .getByRole("navigation", { name: "Navigation principale" })
    .getByRole("link", { name: /À traiter/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "À traiter" })).toBeVisible();
}
const section = (page: Page, nom: string) => page.getByRole("region", { name: nom, exact: true });

test.describe("À traiter", () => {
  test.beforeEach(async ({ page }) => {
    await figerDateDesMaquettes(page);
    await seConnecter(page);
    await chargerCommandesDemonstration(page, await chargerDemonstration(page));
    // Les données chargées après l'ouverture : un passage par une autre page relit le dépôt.
    await ouvrirOnglet(page, "Commandes");
    await ouvrirATraiter(page);
  });

  test("critère 5 : En retard 3, Urgent 2, Bientôt 1, Colis attendus 2, Plus tard 2 repliée, pastille 5", async ({
    page,
  }) => {
    await expect(page.getByText("Jeudi 17 décembre 2026")).toBeVisible();
    for (const [nom, n] of [
      ["En retard", 3],
      ["Urgent", 2],
      ["Bientôt", 1],
    ] as const) {
      await expect(section(page, nom).getByRole("heading", { level: 2 })).toHaveText(`${nom} (${n})`);
      await expect(section(page, nom).locator('[data-composant="element-a-traiter"]')).toHaveCount(n);
    }
    await expect(section(page, "Colis attendus").locator('[data-composant="carte-de-colis"]')).toHaveCount(2);
    const plusTard = section(page, "Plus tard");
    await expect(plusTard.getByRole("button", { name: /Plus tard \(2\)/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(plusTard.locator('[data-composant="element-a-traiter"]')).toHaveCount(0);
    await plusTard.getByRole("button", { name: /Plus tard/ }).click();
    await expect(plusTard.locator('[data-composant="element-a-traiter"]')).toHaveCount(2);
    await expect(
      page
        .getByRole("navigation", { name: "Navigation principale" })
        .getByRole("link", { name: /À traiter/ }),
    ).toContainText("5");
  });

  test("« Je garde tout » sur le collant : message éphémère, l'élément disparaît, « Annuler » le rétablit", async ({
    page,
  }) => {
    const urgent = section(page, "Urgent");
    const collant = urgent.locator('[data-composant="element-a-traiter"]', {
      hasText: "Collant long de course",
    });
    await collant.getByRole("button", { name: "Je garde tout" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Collant long de course conservé" }),
    ).toBeVisible();
    await expect(urgent.locator('[data-composant="element-a-traiter"]')).toHaveCount(1);
    await page.getByRole("button", { name: "Annuler" }).click();
    await expect(urgent.locator('[data-composant="element-a-traiter"]')).toHaveCount(2);
  });

  test("« Déclaré au vendeur » sur la veste : l'élément devient « Envoyer le retour »", async ({ page }) => {
    await section(page, "Urgent")
      .locator('[data-composant="element-a-traiter"]', { hasText: "Déclarer le retour" })
      .getByRole("button", { name: "Déclaré au vendeur" })
      .click();
    await expect(page.getByRole("status").filter({ hasText: "Retour déclaré" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Déclarer le retour" })).toHaveCount(0);
    // Envoi sous 14 jours (délai légal) : l'élément passe dans « Plus tard », repliée.
    const plusTard = section(page, "Plus tard");
    await plusTard.getByRole("button", { name: /Plus tard \(3\)/ }).click();
    await expect(
      plusTard.locator('[data-composant="element-a-traiter"]', { hasText: "Veste coupe-vent de trail" }),
    ).toContainText("Envoyer le retour");
  });

  test("colis attendu : « Marquer reçu » ; commande sans suivi : « Ajouter le suivi » ouvre la commande", async ({
    page,
  }) => {
    const colis = section(page, "Colis attendus");
    await colis.getByRole("button", { name: "Marquer reçu" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Colis reçu le 17/12/2026" })).toBeVisible();
    await expect(colis.locator('[data-composant="carte-de-colis"]')).toHaveCount(1);
    await colis.getByRole("link", { name: "Ajouter le suivi" }).click();
    await expect(page).toHaveURL(/\/commandes\/[^/]+\/modifier$/);
  });
});

test.describe("Réglages, simulation, fiche du vendeur", () => {
  test.beforeEach(async ({ page }) => {
    await figerDateDesMaquettes(page);
    await seConnecter(page);
    await chargerCommandesDemonstration(page, await chargerDemonstration(page));
    await ouvrirOnglet(page, "Plus");
  });

  test("critère 6 : des seuils de 10 et 6 jours font passer le sac Placéo en « Urgent » (pastille 6)", async ({
    page,
  }) => {
    await page.getByRole("link", { name: /Réglages/ }).click();
    await expect(page.getByLabel("Seuil « Bientôt »")).toHaveValue("7");
    await page.getByLabel("Seuil « Bientôt »").fill("2");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Le seuil « Bientôt » doit dépasser le seuil « Urgent ».")).toBeVisible();
    await page.getByLabel("Seuil « Bientôt »").fill("10");
    await page.getByLabel("Seuil « Urgent »").fill("6");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Enregistré")).toBeVisible();
    await ouvrirATraiter(page);
    await expect(section(page, "Urgent").getByRole("heading", { level: 2 })).toHaveText("Urgent (3)");
    await expect(section(page, "Urgent")).toContainText("Sac à dos de randonnée 20 L");
    await expect(section(page, "Bientôt")).toHaveCount(0);
    await expect(
      page
        .getByRole("navigation", { name: "Navigation principale" })
        .getByRole("link", { name: /À traiter/ }),
    ).toContainText("6");
  });

  test("simulation au mardi 22/12/2026 : lecture seule, sans rien enregistrer", async ({ page }) => {
    await page.getByRole("link", { name: /Simulation/ }).click();
    await expect(page).toHaveURL(/\/simulation$/);
    await expect(page.getByLabel("Date fictive")).toHaveValue("2026-12-17");
    await page.getByLabel("Date fictive").fill("2026-12-22");
    await expect(section(page, "En retard").getByRole("heading", { level: 2 })).toHaveText("En retard (5)");
    await expect(section(page, "Urgent").getByRole("heading", { level: 2 })).toHaveText("Urgent (1)");
    await expect(page.getByRole("button", { name: "Je garde tout" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Marquer reçu" })).toHaveCount(0);
    // La pastille reste celle du jour réel.
    await expect(
      page
        .getByRole("navigation", { name: "Navigation principale" })
        .getByRole("link", { name: /À traiter/ }),
    ).toContainText("5");
  });

  test("fiche du vendeur : nombre de commandes, archivées comprises (vendeur-detail.html)", async ({
    page,
  }) => {
    await page.getByRole("link", { name: /Vendeurs/ }).click();
    await page.getByRole("link", { name: /Altitude Running/ }).click();
    await expect(page.getByText("Boutique · altitude-running.exemple · 3 commandes")).toBeVisible();
  });
});
