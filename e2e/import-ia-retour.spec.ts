// Onglet « JSON IA » du formulaire de retour (plan, section 6 ; lot 4, D6) : depuis une commande, le prompt porte son
// contexte ; depuis « Ajouter », la commande est retrouvée dans le document.
import { expect, test, type Page } from "@playwright/test";
import { figerDateDesMaquettes, ouvrirOnglet, seConnecter } from "./aide";
import { chargerCommandesDemonstration, chargerDemonstration } from "./donnees-demonstration";

const reponse = {
  type: "retour",
  version_schema: 1,
  commande: { numero: "AR-48213", vendeur: "Altitude Running" },
  numero_retour: "RET-48213-2",
  motif: "Trop long",
  mode_retour: "point_relais",
  articles: [{ designation: "Collant long de course", reference: null, quantite: 1 }],
  etapes: { declare_le: "2026-12-17", envoye_le: null, email_remboursement_le: null },
  colis_retour: {
    transporteur: "Mondial Relay",
    numero_suivi: "48291077",
    url_etiquette: "https://suivi.transporteur.exemple/etiquette/48291077",
    date_limite_envoi: null,
  },
  montant_annonce: null,
  devise: "EUR",
  notes: null,
  remarques: null,
};
const json = (o: unknown) => "```json\n" + JSON.stringify(o, null, 2) + "\n```";
const enregistrer = (page: Page) =>
  page.locator('[data-composant="en-tete-de-feuille"]').getByRole("button", { name: "Enregistrer" });
async function verifier(page: Page, texte: string) {
  await page.getByLabel("Réponse JSON").fill(texte);
  await page.getByRole("button", { name: "Vérifier et pré-remplir" }).click();
}

test.describe("Retour : import par IA", () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await figerDateDesMaquettes(page);
    await seConnecter(page);
    await chargerCommandesDemonstration(page, await chargerDemonstration(page));
  });

  test("depuis une commande : prompt avec son contexte, article coché, transporteur reconnu", async ({
    page,
  }) => {
    await ouvrirOnglet(page, "Commandes");
    await page
      .locator('[data-composant="carte-de-commande"]', { hasText: "Altitude Running" })
      .first()
      .click();
    await page.getByRole("link", { name: "Créer un retour" }).click();
    await expect(page.getByRole("radio", { name: "Manuel" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("radio", { name: "JSON IA" }).click();
    await page.getByRole("button", { name: "Copier le prompt" }).click();
    const prompt = await page.evaluate(() => navigator.clipboard.readText());
    expect(prompt).toMatch(/^Tu remplis la fiche d'un retour d'articles/);
    // La veste est déjà dans un retour : seul le collant reste retournable.
    expect(prompt).toContain(
      "Commande concernée : AR-48213 chez Altitude Running ; articles : Collant long de course",
    );
    expect(prompt).not.toContain("Veste coupe-vent de trail — Homme (");

    await verifier(page, json(reponse));
    await expect(page.getByText("Pré-rempli par l'IA : relisez avant d'enregistrer.")).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /Collant long de course/ })).toBeChecked();
    await expect(page.getByLabel("Numéro de retour")).toHaveValue("RET-48213-2");
    await expect(page.locator('[data-composant="indicateur-de-rapprochement"]')).toContainText(
      /Transporteur du colis retour reconnu\s:\sMondial Relay/,
    );
    await enregistrer(page).click();
    await expect(page).toHaveURL(/\/retours\/[^/]+$/);
    await expect(page.getByText("Trop long")).toBeVisible();
  });

  test("depuis « Ajouter » : la commande est retrouvée par son numéro et son vendeur", async ({ page }) => {
    await page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("button", { name: "Ajouter" })
      .click();
    await page.getByRole("dialog", { name: "Ajouter" }).getByRole("link", { name: "Retour" }).click();
    await page.getByRole("radio", { name: "JSON IA" }).click();
    const erreurs = page.locator('[data-composant="liste-erreurs-validation"][data-variante="json"]');
    await verifier(page, json({ ...reponse, commande: { numero: "XX-1", vendeur: "Altitude Running" } }));
    await expect(erreurs).toContainText(
      "Commande XX-1 chez Altitude Running introuvable parmi les commandes en cours",
    );

    await verifier(
      page,
      json({
        ...reponse,
        commande: { numero: "PLC-119402", vendeur: "Placéo" },
        articles: [{ designation: "Sac à dos de randonnée 20 L", reference: null, quantite: 1 }],
      }),
    );
    await expect(page.getByText(/Commande PLC-119402/)).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /Sac à dos de randonnée 20 L/ })).toBeChecked();
    await enregistrer(page).click();
    await expect(page).toHaveURL(/\/retours\/[^/]+$/);
  });
});
