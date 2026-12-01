import { expect, test } from "@playwright/test";
import { seConnecter } from "./aide";

test.describe("Plus", () => {
  test("l'onglet Plus donne les référentiels, le compte et la sauvegarde ; la déconnexion ramène à la connexion", async ({
    page,
  }) => {
    await seConnecter(page);
    const onglets = page.getByRole("navigation", { name: "Navigation principale" });
    await expect(onglets).toHaveAttribute("data-composant", "barre-d-onglets");
    await expect(onglets.locator('[aria-disabled="true"]')).toHaveCount(0);
    await onglets.getByRole("link", { name: "Plus" }).click();
    await expect(page).toHaveURL(/\/plus$/);
    await expect(page.getByRole("heading", { level: 1, name: "Plus" })).toBeVisible();
    await expect(onglets.getByRole("link", { name: "Plus" })).toHaveAttribute("aria-current", "page");
    await expect(page.locator('[data-composant="liste-groupee"]').first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Vendeurs/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Transporteurs/ })).toBeVisible();
    await expect(page.getByText("moi@exemple.fr")).toBeVisible();
    await expect(page.getByText(/Dernière sauvegarde/)).toBeVisible();
    await expect(page.getByText(/À propos · Butoir v\d+\.\d+\.\d+/)).toBeVisible();
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(page).toHaveURL(/\/connexion$/);
  });

  test("une adresse inconnue affiche « Page introuvable »", async ({ page }) => {
    await seConnecter(page);
    await page.goto("/nulle-part");
    await expect(page.getByRole("heading", { name: "Page introuvable" })).toBeVisible();
  });
});

test.describe("Vendeurs", () => {
  test.beforeEach(async ({ page }) => {
    await seConnecter(page);
    await page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("link", { name: "Plus" })
      .click();
    await page.getByRole("link", { name: /Vendeurs/ }).click();
    await expect(page).toHaveURL(/\/vendeurs$/);
  });

  test("critère 1 : créer « Altitude Running » avec sa politique et la retrouver", async ({ page }) => {
    await expect(page.locator('[data-composant="etat-vide"]')).toContainText("Aucun vendeur");
    await page
      .locator('[data-composant="en-tete-compact"]')
      .getByRole("link", { name: "Ajouter un vendeur" })
      .click();
    await expect(page).toHaveURL(/\/vendeurs\/nouveau$/);
    await expect(page.locator('[data-composant="en-tete-de-feuille"]')).toContainText("Nouveau vendeur");
    await expect(page.getByRole("navigation", { name: "Navigation principale" })).toHaveCount(0);

    await page.getByLabel("Nom du vendeur").fill("Altitude Running");
    await page.getByLabel("Site web").fill("https://www.altitude-running.exemple");
    await page.getByLabel("Délai de retour").fill("14");
    await page
      .getByRole("radiogroup", { name: "Point de départ du délai" })
      .getByRole("radio", { name: "Réception complète" })
      .click();
    await page
      .getByRole("radiogroup", { name: "Retour gratuit" })
      .getByRole("radio", { name: "Oui" })
      .click();
    await page.getByRole("button", { name: "Point relais" }).click();
    await page.getByRole("button", { name: "Bureau de poste" }).click();
    await page.getByLabel("Délai de remboursement").fill("10");
    for (const nom of [
      "champ",
      "controle-segmente",
      "puces-choix-multiples",
      "interrupteur",
      "selecteur-recherche",
    ]) {
      await expect(page.locator(`[data-composant="${nom}"]`).first()).toBeVisible();
    }
    await page.getByRole("button", { name: "Enregistrer" }).click();

    await expect(page).toHaveURL(/\/vendeurs\/[0-9a-f-]+$/);
    await expect(page.locator('[data-composant="en-tete-compact"]')).toContainText("Altitude Running");
    await expect(page.getByText("Boutique · altitude-running.exemple")).toBeVisible();
    await expect(page.getByText("14 jours après réception complète")).toBeVisible();
    await expect(page.getByText("Retour gratuit (point relais ou bureau de poste)")).toBeVisible();
    await expect(page.getByText("Sous 10 jours")).toBeVisible();

    await page.getByRole("link", { name: "Vendeurs" }).click();
    const ligne = page.locator('[data-composant="ligne-de-vendeur"]');
    await expect(ligne).toHaveCount(1);
    await expect(ligne).toContainText("AR");
    await expect(ligne).toContainText("14 jours après réception complète · retour gratuit");
  });

  test("critère 2 : archiver un vendeur puis le réactiver", async ({ page }) => {
    await page
      .locator('[data-composant="en-tete-compact"]')
      .getByRole("link", { name: "Ajouter un vendeur" })
      .click();
    await page.getByLabel("Nom du vendeur").fill("Placéo");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await page.getByRole("button", { name: "Archiver" }).click();
    await expect(page.locator('[data-composant="bandeau"]')).toContainText("Vendeur archivé");

    await page.getByRole("link", { name: "Vendeurs" }).click();
    await expect(page.locator('[data-composant="ligne-de-vendeur"]')).toHaveCount(0);
    await page.getByRole("button", { name: "Archivés" }).click();
    await page.getByRole("link", { name: /Placéo/ }).click();
    await page.getByRole("button", { name: "Réactiver" }).click();
    await page.getByRole("link", { name: "Vendeurs" }).click();
    await expect(page.locator('[data-composant="ligne-de-vendeur"]')).toContainText("Placéo");
  });

  test("le formulaire liste les erreurs en français et mène au champ ; un particulier n'a pas de droit légal proposé", async ({
    page,
  }) => {
    await page
      .locator('[data-composant="en-tete-compact"]')
      .getByRole("link", { name: "Ajouter un vendeur" })
      .click();
    await page.getByLabel("Délai de retour").fill("30");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    const liste = page.locator('[data-composant="liste-erreurs-validation"]');
    await expect(liste).toContainText("2 erreurs à corriger");
    await expect(liste).toContainText("Le nom est obligatoire.");
    await expect(liste).toContainText("Indiquez le point de départ du délai.");
    await liste.getByRole("link", { name: "Nom du vendeur" }).click();
    await expect(page.getByLabel("Nom du vendeur")).toBeFocused();

    const droit = page.getByRole("switch", { name: "Droit de rétractation légal" });
    await expect(droit).toHaveAttribute("aria-checked", "true");
    await page
      .getByRole("radiogroup", { name: "Nature" })
      .getByRole("radio", { name: "Particulier" })
      .click();
    await expect(droit).toHaveAttribute("aria-checked", "false");
  });

  test("la recherche filtre la liste sans tenir compte des accents", async ({ page }) => {
    for (const nom of ["Placéo", "Maison Lune"]) {
      await page
        .locator('[data-composant="en-tete-compact"]')
        .getByRole("link", { name: "Ajouter un vendeur" })
        .click();
      await page.getByLabel("Nom du vendeur").fill(nom);
      await page.getByRole("button", { name: "Enregistrer" }).click();
      await page.getByRole("link", { name: "Vendeurs" }).click();
    }
    await page.getByRole("searchbox", { name: "Rechercher un vendeur" }).fill("placeo");
    await expect(page.locator('[data-composant="ligne-de-vendeur"]')).toHaveCount(1);
    await page.getByRole("searchbox", { name: "Rechercher un vendeur" }).fill("zzz");
    await expect(page.getByText("Aucun résultat pour « zzz »")).toBeVisible();
  });
});

test.describe("Transporteurs", () => {
  const modele = "https://suivi.transporteur.exemple/{numero}?cp={code_postal}";

  test.beforeEach(async ({ page }) => {
    await seConnecter(page);
  });

  async function ouvrirTransporteurs(page: import("@playwright/test").Page) {
    await page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("link", { name: "Plus" })
      .click();
    await page.getByRole("link", { name: /Transporteurs/ }).click();
    await expect(page).toHaveURL(/\/transporteurs$/);
  }

  test("critère 3 : « Tester le lien » ouvre l'adresse avec le numéro et le code postal remplacés", async ({
    page,
    context,
  }) => {
    await page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("link", { name: "Plus" })
      .click();
    await page.getByRole("link", { name: /Réglages/ }).click();
    await page.getByLabel("Code postal de livraison").fill("69003");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Enregistré")).toBeVisible();

    await ouvrirTransporteurs(page);
    await expect(page.locator('[data-composant="etat-vide"]')).toContainText("Aucun transporteur");
    await page
      .locator('[data-composant="en-tete-compact"]')
      .getByRole("link", { name: "Ajouter un transporteur" })
      .click();
    await expect(page).toHaveURL(/\/transporteurs\/nouveau$/);
    await page.getByLabel("Nom", { exact: true }).fill("Mondial Relay");
    await page.getByLabel("Modèle d'adresse de suivi").fill(modele);
    await page.getByLabel("Motif du numéro").fill("^[0-9][A-Z][0-9]{11}$");
    await page.getByLabel("Numéro d'essai").fill("6A12345678901");
    await expect(page.getByText("reconnu", { exact: true })).toBeVisible();

    const lien = page.getByRole("link", { name: "Tester le lien" });
    const attendu = "https://suivi.transporteur.exemple/6A12345678901?cp=69003";
    await expect(lien).toHaveAttribute("href", attendu);
    await context.route("https://suivi.transporteur.exemple/**", (route) =>
      route.fulfill({ status: 200, contentType: "text/html", body: "<p>Suivi</p>" }),
    );
    const [fenetre] = await Promise.all([page.waitForEvent("popup"), lien.click()]);
    await expect(fenetre).toHaveURL(attendu);
    await fenetre.close();

    await page.getByLabel("Numéro d'essai").fill("XX");
    await expect(page.getByText("non reconnu")).toBeVisible();

    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page).toHaveURL(/\/transporteurs$/);
    const ligne = page.locator('[data-composant="ligne-de-transporteur"]');
    await expect(ligne).toContainText("Mondial Relay");
    await expect(ligne).toContainText("Exige le code postal");
  });

  test("un modèle sans {numero} est refusé ; sans code postal connu, l'essai le signale", async ({
    page,
  }) => {
    await ouvrirTransporteurs(page);
    await page
      .locator('[data-composant="en-tete-compact"]')
      .getByRole("link", { name: "Ajouter un transporteur" })
      .click();
    await page.getByLabel("Nom", { exact: true }).fill("Colissimo");
    await page.getByLabel("Modèle d'adresse de suivi").fill(modele);
    await page.getByLabel("Numéro d'essai").fill("6A12345678901");
    await expect(page.getByText("Le modèle demande un code postal")).toBeVisible();
    await page.getByLabel("Modèle d'adresse de suivi").fill("https://suivi.transporteur.exemple/suivi");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.locator('[data-composant="liste-erreurs-validation"]')).toContainText(
      "Le modèle doit contenir {numero}",
    );
  });

  test("modifier, archiver et réactiver un transporteur", async ({ page }) => {
    await ouvrirTransporteurs(page);
    await page
      .locator('[data-composant="en-tete-compact"]')
      .getByRole("link", { name: "Ajouter un transporteur" })
      .click();
    await page.getByLabel("Nom", { exact: true }).fill("Chronopost");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await page.getByRole("link", { name: /Chronopost/ }).click();
    await expect(page.locator('[data-composant="en-tete-de-feuille"]')).toContainText("Chronopost");
    await page.getByLabel("Nom", { exact: true }).fill("Chronopost Express");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.locator('[data-composant="ligne-de-transporteur"]')).toContainText(
      "Chronopost Express",
    );

    await page.getByRole("link", { name: /Chronopost Express/ }).click();
    await page.getByRole("button", { name: "Archiver" }).click();
    await expect(page).toHaveURL(/\/transporteurs$/);
    await expect(page.locator('[data-composant="ligne-de-transporteur"]')).toHaveCount(0);
    await page.getByRole("button", { name: "Archivés" }).click();
    await page.getByRole("link", { name: /Chronopost Express/ }).click();
    await page.getByRole("button", { name: "Réactiver" }).click();
    await expect(page.locator('[data-composant="ligne-de-transporteur"]')).toContainText(
      "Chronopost Express",
    );
  });
});
