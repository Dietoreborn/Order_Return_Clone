// Lot 3 : retours et remboursements (plan, section 8, critères 1 à 4), avec le jeu de démonstration des maquettes
// vu le jeudi 17/12/2026.
import { expect, test, type Page } from "@playwright/test";
import { figerDateDesMaquettes, seConnecter } from "./aide";
import { chargerCommandesDemonstration, chargerDemonstration } from "./donnees-demonstration";

async function ouvrirRetours(page: Page) {
  await page
    .getByRole("navigation", { name: "Navigation principale" })
    .getByRole("link", { name: "Retours" })
    .click();
  await expect(page).toHaveURL(/\/retours$/);
}

test.describe("Retours : la liste", () => {
  test("sans retour : état vide", async ({ page }) => {
    await seConnecter(page);
    await ouvrirRetours(page);
    await expect(page.getByRole("heading", { level: 1, name: "Retours" })).toBeVisible();
    await expect(page.locator('[data-composant="etat-vide"]')).toContainText("Aucun retour en cours");
  });

  test("la liste reproduit retours.html : ordre, étapes, puces, écart ; terminés à part", async ({
    page,
  }) => {
    await figerDateDesMaquettes(page);
    await seConnecter(page);
    await chargerCommandesDemonstration(page, await chargerDemonstration(page));
    await ouvrirRetours(page);
    await expect(page.getByText("2 retours demandent une action en retard")).toBeVisible();
    const cartes = page.locator('[data-composant="carte-de-retour"]');
    await expect(cartes).toHaveCount(4);
    const attendu = [
      ["Électro Discount", "Écouteurs sans fil à réduction de bruit — Noir", "59,99 €", "En retard · 9 j"],
      ["Atelier Nord", "Chemise en flanelle — M — Vert forêt", "54,90 €", "À vérifier", "Écart : −5,00 €"],
      [
        "Altitude Running",
        "Veste coupe-vent de trail — Homme — M — Bleu nuit",
        "129,90 €",
        "À déclarer · 2 j",
      ],
      ["Atelier Nord", "Pull col roulé en laine mérinos · RET-55102-1", "89,00 €", "À envoyer · 14 j"],
    ];
    for (const [i, textes] of attendu.entries())
      for (const t of textes) await expect(cartes.nth(i)).toContainText(t);
    await expect(cartes.nth(1).locator('[aria-current="step"]')).toContainText("Vérifié");
    await page.getByRole("radio", { name: "Terminés" }).click();
    await expect(cartes).toHaveCount(1);
    await expect(cartes.first()).toContainText("Gilet d'hydratation 5 L");
    await expect(cartes.first()).toContainText("Terminé");
    await page.getByRole("radio", { name: "Archivés" }).click();
    await expect(page.locator('[data-composant="etat-vide"]')).toContainText("Aucun retour archivé");
  });
});

test.describe("Retour : la fiche", () => {
  test.beforeEach(async ({ page }) => {
    await figerDateDesMaquettes(page);
    await seConnecter(page);
    await chargerCommandesDemonstration(page, await chargerDemonstration(page));
    await ouvrirRetours(page);
  });
  const ouvrir = async (page: Page, texte: string) => {
    await page.locator('[data-composant="carte-de-retour"]', { hasText: texte }).click();
    await expect(page).toHaveURL(/\/retours\/[^/]+$/);
  };
  const bloc = (page: Page) => page.locator('[data-composant="bloc-echeance-detaille"]');

  test("critères 2 et 3 : déclarer, puis envoyer ; chaque étape affiche la date limite suivante et son origine", async ({
    page,
  }) => {
    await ouvrir(page, "Veste coupe-vent");
    await expect(page.getByText("Altitude Running · AR-48213")).toBeVisible();
    await expect(bloc(page)).toContainText("Avant le sam. 19/12/2026");
    await expect(bloc(page)).toContainText("Urgent · 2 j");
    await expect(bloc(page)).toContainText(
      "Par prudence (limite légale : lun. 21/12/2026) · Mode prévu : point relais",
    );
    await bloc(page).getByRole("button", { name: "Déclaré au vendeur" }).click();
    await expect(page.getByText("Déclaré au vendeur le 17/12/2026")).toBeVisible();
    await expect(bloc(page)).toContainText("À envoyer avant le jeu. 31/12/2026");
    await expect(bloc(page)).toContainText("Délai légal pour envoyer (14 jours après déclaration du 17/12)");
    await bloc(page).getByRole("button", { name: "Marquer envoyé" }).click();
    await expect(bloc(page)).toContainText("Remboursement attendu");
    await expect(bloc(page)).toContainText("Au plus tard le jeu. 31/12/2026");
    await expect(bloc(page)).toContainText("Remboursement légal (14 jours après déclaration du 17/12)");
    const etapes = page.locator('[data-composant="etapes-de-retour"]');
    await expect(etapes).toContainText("17/12/2026");
    await page
      .locator('[data-composant="message-ephemere"]')
      .getByRole("button", { name: "Annuler" })
      .click();
    await expect(bloc(page)).toContainText("À envoyer avant");
  });

  test("critère 4 (démonstration) : l'écart entre l'annoncé et l'attendu est signalé ; vérifier termine le retour", async ({
    page,
  }) => {
    await ouvrir(page, "Chemise en flanelle");
    await expect(bloc(page)).toContainText("À vérifier depuis le mar. 15/12/2026");
    const montants = page.locator('[data-composant="montants-de-retour"]');
    await expect(montants).toContainText("Attendu54,90 €");
    await expect(montants).toContainText("Annoncé49,90 €");
    await expect(montants).toContainText("Écart : −5,00 €");
    await expect(montants).toContainText("Frais de retour annoncés : 4,90 €");
    await bloc(page).getByRole("button", { name: "Vérifié sur mon compte" }).click();
    await expect(bloc(page)).toContainText("Remboursement vérifié le 17/12/2026");
    await expect(bloc(page)).toContainText("Terminé");
  });

  test("colis retour : suivi et étiquette ; envoyer depuis la liste des étapes", async ({ page }) => {
    await ouvrir(page, "Pull col roulé");
    const colis = page.locator('[data-composant="carte-de-colis"]');
    await expect(colis).toContainText("Colis retour · Mondial Relay · 57302918");
    await expect(colis.getByRole("link", { name: /Suivre le colis/ })).toHaveAttribute(
      "href",
      "https://suivi.transporteur.exemple/57302918?cp=69003",
    );
    await expect(colis.getByRole("link", { name: /Étiquette de retour/ })).toHaveAttribute(
      "href",
      "https://suivi.transporteur.exemple/etiquette/57302918",
    );
    await expect(bloc(page)).toContainText(
      "Délai du vendeur pour envoyer (30 jours après déclaration du 01/12)",
    );
    await page
      .locator('[data-composant="etapes-de-retour"]')
      .getByRole("button", { name: "Marquer envoyé" })
      .click();
    await expect(bloc(page)).toContainText("Remboursement attendu");
  });

  test("terminé : archiver en lecture seule, désarchiver ; supprimer un retour", async ({ page }) => {
    await page.getByRole("radio", { name: "Terminés" }).click();
    await ouvrir(page, "Gilet d'hydratation");
    await expect(bloc(page)).toContainText("75,00 € attendus, annoncés et constatés");
    await bloc(page).getByRole("button", { name: "Archiver" }).click();
    await expect(bloc(page)).toContainText("Retour archivé (lecture seule)");
    await expect(bloc(page)).toContainText("Terminé le ven. 20/11/2026 · 75,00 € vérifiés");
    await expect(page.getByRole("link", { name: "Modifier" })).toHaveCount(0);
    await bloc(page).getByRole("button", { name: "Désarchiver" }).click();
    await expect(bloc(page)).toContainText("Remboursement vérifié le 20/11/2026");
    await page.getByRole("button", { name: "Supprimer" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Supprimer" }).click();
    await expect(page).toHaveURL(/\/retours$/);
    await page.getByRole("radio", { name: "Terminés" }).click();
    await expect(page.locator('[data-composant="etat-vide"]')).toContainText("Aucun retour terminé");
  });
});

test.describe("Retour : le formulaire", () => {
  let ids: Record<string, string>;
  test.beforeEach(async ({ page }) => {
    await figerDateDesMaquettes(page);
    await seConnecter(page);
    ids = await chargerCommandesDemonstration(page, await chargerDemonstration(page));
  });
  const aller = (page: Page, adresse: string) =>
    page.evaluate((a) => {
      history.pushState({}, "", a);
      dispatchEvent(new PopStateEvent("popstate"));
    }, adresse);
  const bloc = (page: Page) => page.locator('[data-composant="bloc-echeance-detaille"]');
  const ligne = (page: Page, texte: string) =>
    page.locator('[data-composant="ligne-d-article"]', { hasText: texte });

  test("critères 1 et 4 : un article sur deux, depuis la commande ; montant annoncé différent signalé", async ({
    page,
  }) => {
    await aller(page, `/commandes/${ids["PLC-118873"]}`);
    await expect(bloc(page)).toBeVisible();
    // Échéance la plus proche : la lampe (reçue le 02/12, 30 jours du vendeur).
    await expect(bloc(page).locator("p").nth(1)).toHaveText("ven. 01/01/2027");
    await bloc(page).getByRole("link", { name: "Créer un retour" }).click();
    await expect(page).toHaveURL(/\/retours\/nouveau\?commande=/);
    await expect(page.getByText("Commande PLC-118873 · Cycles Rhône Pro")).toBeVisible();
    // Deux articles reçus : aucun n'est présélectionné ; l'enregistrement sans choix est refusé.
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.locator('[data-composant="liste-erreurs-validation"]')).toContainText(
      "Choisissez au moins un article à retourner.",
    );
    await page.getByRole("checkbox", { name: /Lampe frontale 900 lumens/ }).check();
    await expect(page.getByText("Laissez vide pour le montant calculé : 79,00 €.")).toBeVisible();
    await page.getByLabel("Montant annoncé").fill("74,00");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page).toHaveURL(/\/retours\/[^/]+$/);
    await expect(page.locator('[data-composant="montants-de-retour"]')).toContainText("Écart : −5,00 €");

    await page
      .getByRole("link", { name: /PLC-118873/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/commandes\/[^/]+$/);
    // La lampe part en retour : la commande garde la date limite de l'article restant (batterie, reçue le 09/12).
    await expect(bloc(page).locator("p").nth(1)).toHaveText("ven. 08/01/2027");
    await expect(ligne(page, "Lampe frontale")).toContainText("À retourner");
    await expect(ligne(page, "Batterie de rechange")).toContainText("Reçu");
    await expect(page.getByRole("heading", { name: "Retour lié · À déclarer" })).toBeVisible();
    await expect(page.getByText("Lampe frontale 900 lumens · 79,00 € attendus")).toBeVisible();
    // La batterie reste retournable : le bouton demeure, et le formulaire ne propose plus qu'elle.
    await bloc(page).getByRole("link", { name: "Créer un retour" }).click();
    await expect(page.getByRole("checkbox")).toHaveCount(1);
    await expect(page.getByRole("checkbox", { name: /Batterie de rechange/ })).toBeChecked();
  });

  test("depuis « Ajouter » : choix de la commande, article unique présélectionné, puis modification", async ({
    page,
  }) => {
    await page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("button", { name: "Ajouter" })
      .click();
    await page.getByRole("dialog", { name: "Ajouter" }).getByRole("link", { name: "Retour" }).click();
    await expect(page).toHaveURL(/\/retours\/nouveau$/);
    const choix = page.getByRole("combobox", { name: "Commande concernée" });
    await choix.click();
    // Une commande sans article reçu (AR-49001) n'est pas proposée.
    await expect(page.getByRole("option", { name: /AR-49001/ })).toHaveCount(0);
    await choix.fill("PLC-119402");
    await page.getByRole("option", { name: /PLC-119402/ }).click();
    await expect(page.getByRole("checkbox", { name: /Sac à dos de randonnée 20 L/ })).toBeChecked();
    await page.getByLabel("Motif").fill("Trop petit");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page).toHaveURL(/\/retours\/[^/]+$/);
    await expect(page.getByText("Trop petit")).toBeVisible();

    await page.getByRole("link", { name: "Modifier" }).click();
    await expect(page).toHaveURL(/\/modifier$/);
    await expect(page.getByLabel("Motif")).toHaveValue("Trop petit");
    await page.getByLabel("Envoyé le").fill("2026-12-16");
    await expect(
      page.getByText("« Déclaré au vendeur » sera coché à la même date que l'envoi."),
    ).toBeVisible();
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page).toHaveURL(/\/retours\/[^/]+$/);
    await expect(page.getByRole("textbox", { name: "Date : Déclaré au vendeur" })).toHaveValue("2026-12-16");
    await expect(page.getByRole("textbox", { name: "Date : Envoyé" })).toHaveValue("2026-12-16");
  });

  test("liste des commandes : filtres « À retourner » et « Retours en cours »", async ({ page }) => {
    await aller(page, "/commandes");
    const cartes = page.locator('[data-composant="carte-de-commande"]');
    await expect(cartes.first()).toBeVisible();
    await page.getByRole("radio", { name: "À retourner" }).click();
    await expect(cartes).toHaveCount(2);
    await expect(
      page.locator('[data-composant="carte-de-commande"]', { hasText: "Altitude Running" }),
    ).toHaveCount(1);
    await expect(
      page.locator('[data-composant="carte-de-commande"]', { hasText: "Atelier Nord" }),
    ).toHaveCount(1);
    await page.getByRole("radio", { name: "Retours en cours" }).click();
    await expect(cartes).toHaveCount(2);
    await expect(
      page.locator('[data-composant="carte-de-commande"]', { hasText: "Électro Discount" }),
    ).toHaveCount(1);
    await expect(
      page.locator('[data-composant="carte-de-commande"]', { hasText: "Atelier Nord" }),
    ).toHaveCount(1);
  });

  test("supprimer une commande annonce ses retours", async ({ page }) => {
    await aller(page, `/commandes/${ids["AR-48213"]}`);
    await page.getByRole("button", { name: "Supprimer" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("1 retour et leurs dates");
  });
});
