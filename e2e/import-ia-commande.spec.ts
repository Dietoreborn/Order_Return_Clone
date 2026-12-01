// Onglet « JSON IA » du formulaire de commande (plan, sections 6 et 7.6 ; lot 4, critères 2 à 5) : prompt copié,
// réponse collée, vérifiée, formulaire pré-rempli puis relu avant « Enregistrer ».
import { expect, test, type Page } from "@playwright/test";
import { figerDateDesMaquettes, ouvrirOnglet, seConnecter } from "./aide";
import { chargerCommandesDemonstration, chargerDemonstration } from "./donnees-demonstration";

/** Réponse d'IA fictive pour un e-mail de commande Altitude Running (domaines en .exemple, H14). */
const reponse = {
  type: "commande",
  version_schema: 1,
  site: { nom: "Altitude Running", domaine: "altitude-running.exemple" },
  vendeur: { nom: "Altitude Running", domaine: "altitude-running.exemple" },
  numero: "AR-50117",
  lien: null,
  date_commande: "2026-12-15",
  montant_total: 89.8,
  frais_livraison: 0,
  devise: "EUR",
  date_limite_retour_annoncee: null,
  articles: [
    { designation: "Gants de trail", reference: "GT-L", variante: "L", quantite: 1, prix_unitaire: 29.9 },
    { designation: "Bonnet thermique", reference: "BT-U", variante: null, quantite: 2, prix_unitaire: 29.95 },
  ],
  colis: [
    {
      transporteur: "Colissimo",
      numero_suivi: "6A98765432109",
      url_retrait: null,
      date_expedition: "2026-12-16",
      date_livraison_prevue: "2026-12-18",
      date_livraison: null,
      articles: ["GT-L", "BT-U"],
    },
  ],
  notes: null,
  remarques: "L'e-mail ne donne pas de lien vers la commande.",
};
const json = (o: unknown) => "Voici la fiche :\n```json\n" + JSON.stringify(o, null, 2) + "\n```";
const enregistrer = (page: Page) =>
  page.locator('[data-composant="en-tete-de-feuille"]').getByRole("button", { name: "Enregistrer" });

async function verifier(page: Page, texte: string) {
  await page.getByLabel("Réponse JSON").fill(texte);
  await page.getByRole("button", { name: "Vérifier et pré-remplir" }).click();
}

test.describe("Commande : import par IA", () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await figerDateDesMaquettes(page);
    await seConnecter(page);
    await chargerCommandesDemonstration(page, await chargerDemonstration(page));
    await ouvrirOnglet(page, "Commandes");
    await page.getByRole("link", { name: "Ajouter une commande" }).first().click();
    await expect(page.locator('[data-composant="etapes-json-ia"]')).toBeVisible();
  });

  test("création : prompt copié, réponse collée, formulaire pré-rempli et relu, enregistré", async ({
    page,
  }) => {
    await expect(enregistrer(page)).toBeDisabled();
    await page.getByRole("button", { name: "Copier le prompt" }).click();
    const prompt = await page.evaluate(() => navigator.clipboard.readText());
    expect(prompt).toMatch(/^Tu remplis la fiche d'une commande passée en ligne/);
    expect(prompt).toContain("(nous sommes le 2026-12-17)");
    expect(prompt).toContain("Altitude Running");
    expect(prompt.endsWith("Document fourni :\n")).toBe(true);

    await page.evaluate((t) => navigator.clipboard.writeText(t), json(reponse));
    await page.getByRole("button", { name: "Coller" }).click();
    await page.getByRole("button", { name: "Vérifier et pré-remplir" }).click();

    await expect(page.getByText("Pré-rempli par l'IA : relisez avant d'enregistrer.")).toBeVisible();
    await expect(page.getByText("L'e-mail ne donne pas de lien vers la commande.")).toBeVisible();
    const indicateur = page.locator('[data-composant="indicateur-de-rapprochement"]');
    await expect(indicateur).toContainText(/Site reconnu\s:\sAltitude Running/);
    await expect(indicateur).toContainText(/Colis 1 — Transporteur reconnu\s:\sColissimo/);
    await expect(page.getByLabel("Numéro de commande")).toHaveValue("AR-50117");
    await expect(
      page.locator('[data-composant="champ"][data-variante="pre-rempli-ia"]').first(),
    ).toBeVisible();
    await expect(page.getByLabel("Désignation").nth(1)).toHaveValue("Bonnet thermique");

    await enregistrer(page).click();
    await expect(page).toHaveURL(/\/commandes\/[^/]+$/);
    await expect(page.locator('[data-composant="ligne-d-article"]')).toHaveCount(2);
    await expect(page.getByText("Colissimo · ")).toBeVisible();
  });

  test("critères 2 et 3 : mauvais type refusé ; toutes les erreurs listées avec le nom des champs", async ({
    page,
  }) => {
    const erreurs = page.locator('[data-composant="liste-erreurs-validation"][data-variante="json"]');
    await verifier(page, json({ type: "retour", version_schema: 1 }));
    await expect(erreurs).toContainText("Ce JSON décrit un retour, pas une commande");
    await verifier(
      page,
      json({
        ...reponse,
        date_commande: "15/12/2026",
        articles: [
          { ...reponse.articles[0], prix_unitaire: "29,90" },
          { designation: null, quantite: 0 },
        ],
      }),
    );
    await expect(erreurs).toContainText("Date de commande : date attendue au format AAAA-MM-JJ");
    await expect(erreurs).toContainText("Article 1 — Prix unitaire : nombre attendu avec un point");
    await expect(erreurs).toContainText("Article 2 — Désignation : obligatoire");
    await expect(erreurs).toContainText("Article 2 — Quantité : nombre entier supérieur à 0 attendu");
  });

  test("critère 4 : vendeur inconnu, « Créer ce vendeur » pré-rempli ; transporteur inconnu à créer", async ({
    page,
  }) => {
    await verifier(
      page,
      json({
        ...reponse,
        site: { nom: "Trail Market", domaine: "trail-market.exemple" },
        vendeur: null,
        colis: [{ ...reponse.colis[0], transporteur: "DPD", numero_suivi: "09876543210987" }],
      }),
    );
    const indicateur = page.locator('[data-composant="indicateur-de-rapprochement"]');
    await expect(indicateur).toContainText(/Site inconnu\s:\sTrail Market/);
    await indicateur.getByRole("button", { name: "Créer ce vendeur" }).click();
    const feuille = page.getByRole("dialog", { name: "Nouveau vendeur" });
    await expect(feuille.getByLabel("Nom du vendeur")).toHaveValue("Trail Market");
    await expect(feuille.getByLabel("Site web")).toHaveValue("https://trail-market.exemple");
    await feuille.getByRole("button", { name: "Créer le vendeur" }).click();
    await expect(indicateur).toContainText(/Site reconnu\s:\sTrail Market/);
    await expect(page.getByText(/« Trail Market » n'a pas encore de politique de retour/)).toBeVisible();

    await expect(indicateur).toContainText(/Colis 1 — Transporteur inconnu\s:\sDPD/);
    await indicateur.getByRole("button", { name: "Créer ce transporteur" }).click();
    await expect(indicateur).toContainText(/Colis 1 — Transporteur reconnu\s:\sDPD/);

    await enregistrer(page).click();
    await expect(page).toHaveURL(/\/commandes\/[^/]+$/);
    await expect(page.getByText("DPD · ")).toBeVisible();
  });
});

test.describe("Commande : modification par import IA (critère 5, D5)", () => {
  test("l'aperçu liste ce qui change ; une valeur nulle n'efface rien ; rien n'est enregistré avant « Enregistrer »", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await figerDateDesMaquettes(page);
    await seConnecter(page);
    await chargerCommandesDemonstration(page, await chargerDemonstration(page));
    await ouvrirOnglet(page, "Commandes");
    await page
      .locator('[data-composant="carte-de-commande"]', { hasText: "Altitude Running" })
      .first()
      .click();
    await expect(page.getByRole("heading", { name: "AR-48213" })).toBeVisible();
    await page.getByRole("link", { name: "Modifier" }).click();
    // En modification, le formulaire s'ouvre sur « Manuel ».
    await expect(page.getByRole("radio", { name: "Manuel" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("radio", { name: "JSON IA" }).click();
    await verifier(
      page,
      json({
        ...reponse,
        numero: null,
        date_commande: "2026-11-28",
        montant_total: null,
        frais_livraison: null,
        date_limite_retour_annoncee: "2027-01-13",
        articles: [
          {
            designation: "Collant long de course",
            reference: null,
            variante: null,
            quantite: 1,
            prix_unitaire: null,
          },
        ],
        colis: [],
        remarques: null,
      }),
    );
    const apercu = page.locator('[data-composant="apercu-des-changements"]');
    await expect(apercu).toContainText(/Date limite annoncée\s:\s*vide\s*13\/01\/2027/);
    await expect(apercu).not.toContainText("Numéro de commande");
    await expect(apercu).not.toContainText("Article ajouté");
    await expect(page.getByLabel("Numéro de commande")).toHaveValue("AR-48213");
    await expect(page.getByLabel("Montant total")).toHaveValue("189,90");

    await enregistrer(page).click();
    await expect(page).toHaveURL(/\/commandes\/[^/]+$/);
    await expect(page.locator('[data-composant="bloc-echeance-detaille"]')).toContainText("mer. 13/01/2027");
    await expect(page.locator('[data-composant="ligne-d-article"]')).toHaveCount(2);
  });
});
