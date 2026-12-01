// Onglet « JSON IA » du formulaire vendeur (plan, section 6) : prompt copié avec l'adresse, réponse collée, vérifiée,
// formulaire pré-rempli puis relu avant « Enregistrer ».
import { expect, test, type Page } from "@playwright/test";
import { seConnecter } from "./aide";
import { chargerDemonstration } from "./donnees-demonstration";

const exemple = {
  type: "vendeur",
  version_schema: 1,
  nom: "Altitude Running",
  site_web: "https://altitude-running.exemple",
  domaine: "altitude-running.exemple",
  nature: "boutique",
  politique: {
    delai_retour_jours: 14,
    depart_delai: "reception_complete",
    droit_retractation_legal: true,
    retour_gratuit: true,
    cout_retour: null,
    modes_retour: ["point_relais", "bureau_de_poste"],
    delai_envoi_jours: null,
    delai_remboursement_jours: 10,
  },
  liens: {
    portail_retour: "https://altitude-running.exemple/retours",
    service_client_email: "contact@altitude-running.exemple",
    service_client_telephone: null,
    service_client_page: "https://altitude-running.exemple/contact",
  },
  transporteur_habituel: "Colissimo",
  notes: null,
  source_politique: {
    url: "https://altitude-running.exemple/conditions-de-retour",
    consultee_le: "2026-11-28",
  },
};

const aujourdhui = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

/** Navigation par l'interface : un rechargement viderait l'adaptateur mémoire (session et données). */
async function ouvrirVendeurs(page: Page) {
  await page
    .getByRole("navigation", { name: "Navigation principale" })
    .getByRole("link", { name: "Plus" })
    .click();
  await page.getByRole("link", { name: /Vendeurs/ }).click();
  await expect(page).toHaveURL(/\/vendeurs$/);
}
async function ongletJsonIa(page: Page) {
  await page
    .getByRole("radiogroup", { name: "Mode de saisie" })
    .getByRole("radio", { name: "JSON IA" })
    .click();
  await expect(page.locator('[data-composant="etapes-json-ia"]')).toBeVisible();
}
async function nouveauVendeur(page: Page) {
  await ouvrirVendeurs(page);
  await page
    .locator('[data-composant="en-tete-compact"]')
    .getByRole("link", { name: "Ajouter un vendeur" })
    .click();
  await ongletJsonIa(page);
}
async function modifierVendeur(page: Page, nom: string) {
  await ouvrirVendeurs(page);
  await page.getByRole("link", { name: new RegExp(nom) }).click();
  await page.getByRole("link", { name: "Modifier" }).click();
  await ongletJsonIa(page);
}
async function verifier(page: Page, reponse: string) {
  await page.getByLabel("Réponse JSON").fill(reponse);
  await page.getByRole("button", { name: "Vérifier et pré-remplir" }).click();
}

test.describe("Vendeur : import par IA", () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await seConnecter(page);
  });

  test("création : prompt avec l'adresse, réponse collée, formulaire pré-rempli, transporteur créé, enregistré", async ({
    page,
  }) => {
    await nouveauVendeur(page);
    await expect(
      page.locator('[data-composant="en-tete-de-feuille"]').getByRole("button", { name: "Enregistrer" }),
    ).toBeDisabled();
    await page
      .getByLabel("Adresse du site du vendeur")
      .fill("https://altitude-running.exemple/conditions-de-retour");
    await page.getByRole("button", { name: "Copier le prompt" }).click();
    await expect(page.getByRole("button", { name: "Prompt copié" })).toBeVisible();
    const prompt = await page.evaluate(() => navigator.clipboard.readText());
    expect(prompt).toMatch(/^Tu remplis la fiche d'un vendeur en ligne/);
    expect(prompt).toContain("\n\nVendeur : https://altitude-running.exemple/conditions-de-retour\n\n");
    expect(prompt).toContain("trouve toi-même, sur le même site, les pages qui parlent des retours");
    expect(prompt).toContain(`(nous sommes le ${aujourdhui()})`);
    expect(prompt).toContain("vendeurs : aucun ; transporteurs : aucun.");
    expect(prompt.trimEnd().endsWith("}")).toBe(true);

    await page.evaluate(
      (t) => navigator.clipboard.writeText(t),
      "Voici la fiche :\n```json\n" + JSON.stringify(exemple, null, 2) + "\n```",
    );
    await page.getByRole("button", { name: "Coller" }).click();
    await expect(page.getByLabel("Réponse JSON")).toHaveValue(/"type": "vendeur"/);
    await page.getByRole("button", { name: "Vérifier et pré-remplir" }).click();

    await expect(page.getByText("Pré-rempli par l'IA · Source vérifiée le 28/11/2026")).toBeVisible();
    await expect(page.getByLabel("Nom du vendeur")).toHaveValue("Altitude Running");
    await expect(
      page.locator('[data-composant="champ"][data-variante="pre-rempli-ia"]').first(),
    ).toBeVisible();
    await expect(
      page
        .getByRole("radiogroup", { name: "Point de départ du délai" })
        .getByRole("radio", { name: "Réception complète" }),
    ).toHaveAttribute("aria-checked", "true");
    const indicateur = page.locator('[data-composant="indicateur-de-rapprochement"]');
    await expect(indicateur).toContainText("Transporteur inconnu : Colissimo");
    await indicateur.getByRole("button", { name: "Créer" }).click();
    await expect(indicateur).toContainText("Transporteur reconnu : Colissimo");

    await page
      .locator('[data-composant="en-tete-de-feuille"]')
      .getByRole("button", { name: "Enregistrer" })
      .click();
    await expect(page).toHaveURL(/\/vendeurs\/[^/]+$/);
    await expect(page.getByText("14 jours après réception complète")).toBeVisible();
    await expect(page.getByText("Retour gratuit (point relais ou bureau de poste)")).toBeVisible();
    await expect(page.getByText("Colissimo")).toBeVisible();
  });

  test("erreurs : texte sans JSON, JSON illisible, mauvais type, montant avec une virgule", async ({
    page,
  }) => {
    await nouveauVendeur(page);
    const erreurs = page.locator('[data-composant="liste-erreurs-validation"][data-variante="json"]');
    await verifier(page, "Je ne peux pas consulter ce site.");
    await expect(erreurs).toContainText("Aucun objet JSON trouvé dans la réponse.");
    await verifier(page, '{\n  "type": "vendeur"\n  "nom": "X"\n}');
    await expect(erreurs).toContainText("JSON illisible, ligne 3, colonne 3");
    await verifier(page, JSON.stringify({ ...exemple, type: "commande" }));
    await expect(erreurs).toContainText("Ce JSON décrit une commande, pas un vendeur");
    await verifier(
      page,
      JSON.stringify({
        ...exemple,
        politique: { ...exemple.politique, retour_gratuit: false, cout_retour: "24,90" },
      }),
    );
    await expect(erreurs).toContainText("Coût du retour : nombre attendu avec un point, par exemple 24.90");
    await expect(page.getByLabel("Nom du vendeur")).toBeHidden();
  });

  test("vendeur déjà enregistré : signalé, avec un lien vers sa fiche", async ({ page }) => {
    await chargerDemonstration(page);
    await nouveauVendeur(page);
    await page.getByRole("button", { name: "Copier le prompt" }).click();
    const prompt = await page.evaluate(() => navigator.clipboard.readText());
    expect(prompt).toContain("transporteurs : Chronopost; Colis Privé; Colissimo; Mondial Relay.");
    await verifier(page, JSON.stringify(exemple));
    await expect(
      page.getByText(/« Altitude Running » est déjà enregistré \(reconnu par son domaine\)/),
    ).toBeVisible();
    await expect(page.locator('[data-composant="indicateur-de-rapprochement"]')).toContainText(
      "Transporteur reconnu : Colissimo",
    );
    await page.getByRole("button", { name: "Ouvrir la fiche" }).click();
    await expect(page).toHaveURL(/\/vendeurs\/[^/]+$/);
    await expect(page.getByRole("heading", { level: 1, name: "Altitude Running" })).toBeVisible();
  });

  test("modification : aperçu « Ce que l'IA change », un champ nul n'efface rien", async ({ page }) => {
    await chargerDemonstration(page);
    await modifierVendeur(page, "Altitude Running");
    await expect(page.getByLabel("Adresse du site du vendeur")).toHaveValue(
      "https://www.altitude-running.exemple",
    );
    await verifier(
      page,
      JSON.stringify({
        type: "vendeur",
        version_schema: 1,
        nom: "Altitude Running",
        politique: { delai_retour_jours: 30, delai_remboursement_jours: null },
        liens: { portail_retour: null },
        source_politique: { url: "https://www.altitude-running.exemple/cgv", consultee_le: "2026-11-30" },
      }),
    );
    const apercu = page.locator('[data-composant="apercu-des-changements"]');
    await expect(apercu).toContainText("Ce que l'IA change");
    await expect(apercu).toContainText("Délai de retour :14 jours30 jours");
    await expect(apercu).toContainText("Vérifiée le :28/11/202630/11/2026");
    await expect(apercu).not.toContainText("Nom du vendeur");
    await expect(page.getByLabel("Portail de retour")).toHaveValue(
      "https://www.altitude-running.exemple/retours",
    );
    await page
      .locator('[data-composant="en-tete-de-feuille"]')
      .getByRole("button", { name: "Enregistrer" })
      .click();
    await expect(page.getByText("30 jours après réception complète")).toBeVisible();
    await expect(page.getByText("Sous 10 jours")).toBeVisible();
  });
});
