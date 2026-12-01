// Lot 2 : commandes, articles, colis et réceptions (plan, section 8, critères 1 à 6), avec le jeu de démonstration
// des maquettes vu le jeudi 17/12/2026.
import { expect, test } from "@playwright/test";
import { figerDateDesMaquettes, ouvrirOnglet, seConnecter } from "./aide";
import { chargerCommandesDemonstration, chargerDemonstration } from "./donnees-demonstration";

test.describe("Commandes : la liste", () => {
  test.beforeEach(async ({ page }) => {
    await figerDateDesMaquettes(page);
    await seConnecter(page);
  });

  test("sans commande : état vide avec « Ajouter une commande »", async ({ page }) => {
    await ouvrirOnglet(page, "Commandes");
    await expect(page).toHaveURL(/\/commandes$/);
    await expect(page.getByRole("heading", { level: 1, name: "Commandes" })).toBeVisible();
    await expect(page.locator('[data-composant="etat-vide"]')).toContainText("Aucune commande");
    await expect(
      page.locator('[data-composant="etat-vide"]').getByRole("link", { name: "Ajouter une commande" }),
    ).toBeVisible();
  });

  test("la liste reproduit commandes.html : ordre, textes, puces, alerte de délai dépassé", async ({
    page,
  }) => {
    const ids = await chargerDemonstration(page);
    await chargerCommandesDemonstration(page, ids);
    await ouvrirOnglet(page, "Commandes");
    await expect(page.getByText("1 commande a dépassé son délai de retour")).toBeVisible();
    const cartes = page.locator('[data-composant="carte-de-commande"]');
    await expect(cartes).toHaveCount(10);
    const attendu = [
      ["Électro Discount", "49,99 €", "Clavier sans fil", "23/11/2026 · Reçue · 1 colis", "En retard · 8 j"],
      [
        "Altitude Running",
        "189,90 €",
        "Veste coupe-vent de trail — Homme + 1 autre",
        "28/11/2026 · Reçue · 1 colis",
        "Urgent · lun. 21/12 (2 j)",
      ],
      [
        "Placéo",
        "64,90 €",
        "Sac à dos de randonnée 20 L",
        "04/12/2026 · Reçue · 1 colis",
        "Bientôt · mar. 22/12 (5 j)",
      ],
      [
        "Placéo · vendu par Cycles Rhône Pro",
        "108,89 €",
        "Lampe frontale 900 lumens + 1 autre",
        "30/11/2026 · Reçue · 2 colis",
        "Plus tard · ven. 01/01 (15 j)",
      ],
      [
        "Maison Lune",
        "158,00 €",
        "Housse de couette 240 × 220 cm + 1 autre",
        "10/12/2026 · Partiellement reçue · 2 colis",
        "Sans échéance",
      ],
      [
        "Occaz'Market · vendu par Julien R.",
        "180,00 €",
        "Montre GPS d'occasion",
        "08/12/2026 · Reçue · 0 colis",
        "Sans échéance",
      ],
    ];
    for (const [i, textes] of attendu.entries()) {
      // Les quatre premières par leur rang ; les commandes sans échéance (rang variable) par leur texte.
      const carte = i < 4 ? cartes.nth(i) : cartes.filter({ hasText: textes[3]! });
      for (const texte of textes) await expect(carte).toContainText(texte);
    }
    await expect(cartes.nth(0).locator('[data-composant="puce-echeance"]')).toHaveAttribute(
      "data-variante",
      "en_retard",
    );
    await page.getByRole("radio", { name: "Archivées" }).click();
    await expect(cartes).toHaveCount(1);
    await expect(cartes.first()).toContainText("Gilet d'hydratation 5 L");
  });
});

test.describe("Commande : la fiche", () => {
  test.beforeEach(async ({ page }) => {
    await figerDateDesMaquettes(page);
    await seConnecter(page);
    const ids = await chargerDemonstration(page);
    await chargerCommandesDemonstration(page, ids);
    await ouvrirOnglet(page, "Commandes");
  });

  const ouvrir = async (page: import("@playwright/test").Page, titre: string) => {
    await page.locator('[data-composant="carte-de-commande"]', { hasText: titre }).first().click();
    await expect(page).toHaveURL(/\/commandes\/[^/]+$/);
  };
  const bloc = (page: import("@playwright/test").Page) =>
    page.locator('[data-composant="bloc-echeance-detaille"]');

  test("critère 2 : reçue le 05/12, délai légal reporté du samedi au lundi, avec son origine", async ({
    page,
  }) => {
    await ouvrir(page, "Altitude Running");
    await expect(page.getByRole("heading", { level: 1, name: "AR-48213" })).toBeVisible();
    await expect(page.getByText("Boutique · altitude-running.exemple")).toBeVisible();
    await expect(page.getByText("Passée le sam. 28/11/2026 · 189,90 € (livraison offerte)")).toBeVisible();
    for (const texte of [
      "Date limite de retour",
      "lun. 21/12/2026",
      "Urgent · dans 2 jours",
      "reportée du samedi 19/12 au lundi 21/12 (week-end)",
      "Origine : Délai légal (14 jours après réception)",
      "Par prudence, les rappels visent le samedi 19/12",
    ])
      await expect(bloc(page)).toContainText(texte);
    await expect(page.locator('[data-composant="jalon-segmente"]')).toHaveAttribute(
      "data-variante",
      "3-sur-4",
    );
    await expect(page.getByText("Réf. VCV-H-M-BN · Qté 1 · Reçu le 05/12/2026")).toBeVisible();
    await expect(page.getByText("Reçu le sam. 05/12/2026 · 2 articles")).toBeVisible();
    await expect(page.getByText(/14 jours après réception complète ; retour gratuit/)).toBeVisible();
  });

  test("critère 3 : « Suivre le colis » et « Code de retrait » ouvrent les bonnes adresses", async ({
    page,
  }) => {
    await ouvrir(page, "Altitude Running");
    await expect(page.getByRole("link", { name: /Suivre le colis/ })).toHaveAttribute(
      "href",
      "https://suivi.transporteur.exemple/6A12345678901",
    );
    await page.getByRole("link", { name: "Commandes" }).first().click();
    await ouvrir(page, "Maison Lune");
    const taies = page.locator('[data-composant="carte-de-colis"]', { hasText: "48291034" });
    await expect(taies.getByRole("link", { name: /Suivre le colis/ })).toHaveAttribute(
      "href",
      "https://suivi.transporteur.exemple/48291034?cp=69003",
    );
    await expect(taies.getByRole("link", { name: /Code de retrait/ })).toHaveAttribute(
      "href",
      "https://suivi.transporteur.exemple/retrait/48291034",
    );
  });

  test("colis attendu marqué reçu aujourd'hui, puis annulé ; partiellement reçue sans échéance", async ({
    page,
  }) => {
    await ouvrir(page, "Maison Lune");
    await expect(bloc(page)).toContainText("Délai légal pas encore commencé : 1 article attendu");
    await expect(bloc(page)).toContainText("Date du vendeur à titre indicatif : 13/01/2027");
    const taies = page.locator('[data-composant="carte-de-colis"]', { hasText: "48291034" });
    await expect(taies).toContainText("Attendu · livraison prévue ven. 18/12/2026 · 1 article");
    await taies.getByRole("button", { name: "Marquer reçu" }).click();
    await expect(page.getByText("Colis reçu le 17/12/2026")).toBeVisible();
    await expect(taies).toContainText("Reçu le jeu. 17/12/2026");
    await expect(bloc(page)).toContainText("Échéance la plus proche");
    await page
      .locator('[data-composant="message-ephemere"]')
      .getByRole("button", { name: "Annuler" })
      .click();
    await expect(taies).toContainText("Attendu · livraison prévue");
    await expect(bloc(page)).toContainText("Délai légal pas encore commencé");
  });

  test("critère 6 : corriger une date de réception recalcule aussitôt la date limite", async ({ page }) => {
    await ouvrir(page, "Clavier sans fil");
    await expect(bloc(page)).toContainText("Délai dépassé");
    await expect(bloc(page)).toContainText("mer. 09/12/2026");
    await page.getByLabel("Date de réception : Clavier sans fil").fill("2026-12-01");
    await expect(bloc(page)).toContainText("mar. 15/12/2026");
    await expect(bloc(page)).toContainText("En retard · 2 j");
  });

  test("critère 4 : « Je garde tout » retire l'échéance", async ({ page }) => {
    await ouvrir(page, "Sac à dos de randonnée 20 L");
    await page.getByRole("button", { name: "Je garde tout" }).click();
    await expect(bloc(page)).toContainText("Sans échéance");
    await expect(bloc(page)).toContainText("Tout conservé : plus de rappel");
    await expect(page.getByRole("button", { name: "Je garde tout" })).toHaveCount(0);
  });

  test("« Je garde tout » avec un article déjà en retour : seul l'autre est conservé", async ({ page }) => {
    await ouvrir(page, "Altitude Running");
    await page.getByRole("button", { name: "Je garde tout" }).click();
    const ligne = (t: string) => page.locator('[data-composant="ligne-d-article"]', { hasText: t });
    await expect(ligne("Collant long de course")).toContainText("Conservé");
    await expect(ligne("Veste coupe-vent de trail")).toContainText("À retourner");
    await expect(page.getByRole("button", { name: "Je garde tout" })).toHaveCount(0);
  });

  test("archiver puis désarchiver ; critère 5 : la suppression liste ce qui part avec la commande", async ({
    page,
  }) => {
    await ouvrir(page, "Altitude Running");
    await page.getByRole("button", { name: "Archiver" }).click();
    await expect(bloc(page)).toContainText("Commande archivée — lecture seule");
    await expect(page.locator('[data-composant="badge-statut"]').first()).toHaveText("Archivée");
    await expect(page.getByRole("link", { name: "Modifier" })).toHaveCount(0);
    await page.getByRole("button", { name: "Désarchiver" }).click();
    await expect(bloc(page)).toContainText("Date limite de retour");
    await page.getByRole("button", { name: "Supprimer" }).click();
    const dialogue = page.getByRole("alertdialog");
    await expect(dialogue).toContainText("Supprimer AR-48213 ?");
    await expect(dialogue).toContainText("1 colis (Colissimo 6A12345678901)");
    await expect(dialogue).toContainText("2 articles");
    await dialogue.getByRole("button", { name: "Supprimer" }).click();
    await expect(page).toHaveURL(/\/commandes$/);
    await expect(page.locator('[data-composant="carte-de-commande"]')).toHaveCount(9);
  });

  test("place de marché à deux colis : délai du vendeur, échéance la plus proche", async ({ page }) => {
    await ouvrir(page, "vendu par Cycles Rhône Pro");
    await expect(page.getByText("Placéo · vendu par Cycles Rhône Pro")).toBeVisible();
    await expect(bloc(page)).toContainText("Échéance la plus proche");
    await expect(bloc(page)).toContainText("ven. 01/01/2027");
    await expect(bloc(page)).toContainText(
      "Origine : Délai du vendeur (30 jours après réception de chaque article)",
    );
    await expect(page.locator('[data-composant="carte-de-colis"]')).toHaveCount(2);
  });
});

test.describe("Commande : le formulaire Manuel", () => {
  test.beforeEach(async ({ page }) => {
    await figerDateDesMaquettes(page);
    await seConnecter(page);
    await chargerDemonstration(page);
    await ouvrirOnglet(page, "Commandes");
    await page.getByRole("link", { name: "Ajouter une commande" }).first().click();
    await expect(page).toHaveURL(/\/commandes\/nouvelle$/);
    // L'ajout s'ouvre sur « JSON IA » (lot 4, comme le design) : ces tests passent à la saisie manuelle.
    await expect(page.getByRole("radio", { name: "JSON IA" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("radio", { name: "Manuel" }).click();
  });

  const choisir = async (page: import("@playwright/test").Page, libelle: string, texte: string) => {
    const champ = page.getByRole("combobox", { name: libelle });
    await champ.fill(texte);
    await page.getByRole("option", { name: texte, exact: true }).click();
  };

  test("critère 1 : saisir AR-48213 (deux articles, un colis, transporteur reconnu au numéro)", async ({
    page,
  }) => {
    await choisir(page, "Site", "Altitude Running");
    await page.getByLabel("Numéro de commande").fill("AR-48213");
    await page.getByLabel("Date de commande").fill("2026-11-28");
    await page.getByLabel("Montant total").fill("189,90");
    await page.getByLabel("Frais de livraison").fill("0");
    await page.locator("#articles-0-designation").fill("Veste coupe-vent de trail — Homme");
    await page.locator("#articles-0-reference").fill("VCV-H-M-BN");
    await page.locator("#articles-0-variante").fill("M — Bleu nuit");
    await page.locator("#articles-0-prixUnitaire").fill("129,90");
    await page.getByRole("button", { name: "Ajouter un article" }).click();
    await page.locator("#articles-1-designation").fill("Collant long de course");
    await page.locator("#articles-1-reference").fill("CLC-M");
    await page.locator("#articles-1-prixUnitaire").fill("60");
    await page.getByRole("button", { name: "Ajouter un colis" }).click();
    await page.locator("#colis-0-numeroSuivi").fill("6A12345678901");
    await expect(page.getByText("Colis 1 · Colissimo (reconnu)")).toBeVisible();
    await expect(page.getByText("Transporteur proposé d'après le numéro de suivi.")).toBeVisible();
    await page
      .locator('[data-composant="en-tete-de-feuille"]')
      .getByRole("button", { name: "Enregistrer" })
      .click();

    await expect(page).toHaveURL(/\/commandes\/[^/]+$/);
    await expect(page.getByRole("heading", { level: 1, name: "AR-48213" })).toBeVisible();
    await expect(page.getByText("Passée le sam. 28/11/2026 · 189,90 € (livraison offerte)")).toBeVisible();
    await expect(page.getByText("Articles (2)")).toBeVisible();
    const carte = page.locator('[data-composant="carte-de-colis"]');
    await expect(carte).toContainText("Colissimo · 6A12345678901");
    await expect(carte).toContainText("2 articles");
    await expect(page.locator('[data-composant="bloc-echeance-detaille"]')).toContainText(
      "Délai légal pas encore commencé : 2 articles attendus",
    );
  });

  test("un vendeur se crée sans quitter le formulaire", async ({ page }) => {
    await page.getByRole("combobox", { name: "Site" }).fill("Trail Market");
    await page.getByRole("button", { name: "Créer « Trail Market »" }).click();
    await expect(page.getByLabel("Nom du vendeur")).toHaveValue("Trail Market");
    await page.getByLabel("Site web").fill("https://trail-market.exemple");
    await page.getByRole("button", { name: "Créer le vendeur" }).click();
    await expect(page.getByRole("combobox", { name: "Site" })).toHaveValue("Trail Market");
  });

  test("toutes les erreurs sont listées, chacune mène à son champ", async ({ page }) => {
    await page
      .locator('[data-composant="en-tete-de-feuille"]')
      .getByRole("button", { name: "Enregistrer" })
      .click();
    const liste = page.locator('[data-composant="liste-erreurs-validation"]');
    await expect(liste).toContainText("2 erreurs à corriger");
    await expect(liste).toContainText("Site : Choisissez le site de la commande.");
    await expect(liste).toContainText("Article 1 — Désignation : La désignation est obligatoire.");
    await liste.getByRole("link", { name: "Article 1 — Désignation" }).click();
    await expect(page.locator("#articles-0-designation")).toBeFocused();
  });

  test("abandonner demande confirmation quand des champs ont été saisis", async ({ page }) => {
    await page.getByLabel("Numéro de commande").fill("X-1");
    await page.getByRole("button", { name: "Annuler" }).click();
    const dialogue = page.getByRole("alertdialog");
    await expect(dialogue).toContainText("Abandonner les modifications ?");
    await dialogue.getByRole("button", { name: "Continuer l'édition" }).click();
    await expect(page.getByLabel("Numéro de commande")).toHaveValue("X-1");
    await page.getByRole("button", { name: "Annuler" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Abandonner" }).click();
    await expect(page).toHaveURL(/\/commandes$/);
  });
});

test("Commande : modifier depuis la fiche, puis scinder une ligne", async ({ page }) => {
  await figerDateDesMaquettes(page);
  await seConnecter(page);
  await chargerCommandesDemonstration(page, await chargerDemonstration(page));
  await ouvrirOnglet(page, "Commandes");
  await page.locator('[data-composant="carte-de-commande"]', { hasText: "Clavier sans fil" }).click();
  await page.getByRole("link", { name: "Modifier" }).click();
  await expect(page).toHaveURL(/\/modifier$/);
  await page.getByLabel("Numéro de commande").fill("ED-90211-B");
  await page.locator("#articles-0-quantite").fill("3");
  await page
    .locator('[data-composant="en-tete-de-feuille"]')
    .getByRole("button", { name: "Enregistrer" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "ED-90211-B" })).toBeVisible();
  await page.getByRole("button", { name: "Scinder" }).click();
  await page.getByLabel("Quantité de la nouvelle ligne").fill("1");
  await page.locator('[role="dialog"]').getByRole("button", { name: "Scinder" }).click();
  await expect(page.getByText("Articles (2)")).toBeVisible();
  await expect(page.getByText("Qté 2 · Reçu le 25/11/2026")).toBeVisible();
  await expect(page.getByText("Qté 1 · Reçu le 25/11/2026")).toBeVisible();
});

test("feuille « Ajouter » : commande, retour, vendeur et transporteur", async ({ page }) => {
  await seConnecter(page);
  const onglets = page.getByRole("navigation", { name: "Navigation principale" });
  await onglets.getByRole("button", { name: "Ajouter" }).click();
  const feuille = page.getByRole("dialog", { name: "Ajouter" });
  await expect(feuille).toBeVisible();
  await expect(feuille.getByRole("link", { name: "Retour" })).toHaveAttribute("href", "/retours/nouveau");
  await feuille.getByRole("link", { name: "Commande" }).click();
  await expect(page).toHaveURL(/\/commandes\/nouvelle$/);
  await expect(page.getByRole("dialog", { name: "Ajouter" })).toHaveCount(0);
  await page.getByRole("button", { name: "Annuler" }).click();
  await onglets.getByRole("button", { name: "Ajouter" }).click();
  await page.getByRole("dialog", { name: "Ajouter" }).getByRole("link", { name: "Vendeur" }).click();
  await expect(page).toHaveURL(/\/vendeurs\/nouveau$/);
  await page.getByRole("button", { name: "Annuler" }).click();
  await onglets.getByRole("button", { name: "Ajouter" }).click();
  await page.getByRole("dialog", { name: "Ajouter" }).getByRole("link", { name: "Transporteur" }).click();
  await expect(page).toHaveURL(/\/transporteurs\/nouveau$/);
});

test("Réglages : le code postal enregistré est celui des liens de suivi", async ({ page }) => {
  await figerDateDesMaquettes(page);
  await seConnecter(page);
  await chargerCommandesDemonstration(page, await chargerDemonstration(page));
  await ouvrirOnglet(page, "Plus");
  await page.getByRole("link", { name: /Réglages/ }).click();
  await expect(page).toHaveURL(/\/reglages$/);
  const champ = page.getByLabel("Code postal de livraison");
  await expect(champ).toHaveValue("69003");
  await champ.fill("750");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Cinq chiffres, par exemple 69003.")).toBeVisible();
  await champ.fill("75011");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Enregistré")).toBeVisible();
  await ouvrirOnglet(page, "Commandes");
  await page.locator('[data-composant="carte-de-commande"]', { hasText: "Maison Lune" }).click();
  await expect(
    page
      .locator('[data-composant="carte-de-colis"]', { hasText: "48291034" })
      .getByRole("link", { name: /Suivre le colis/ }),
  ).toHaveAttribute("href", "https://suivi.transporteur.exemple/48291034?cp=75011");
});
