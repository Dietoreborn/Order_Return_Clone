// Captures des écrans des lots 1 à 4 (plan, 7.5) en 402 × 874 et 375 × 812, clair et sombre, à côté des captures des
// maquettes rendues par le même Chromium. Comparaison à l'œil (pas de comparaison au pixel : polices différentes).
// Contrôle automatique : aucun débordement horizontal ni libellé de bouton ou d'étiquette tronqué (critère 4).
import { expect, test, type Page } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { figerDateDesMaquettes, ouvrirOnglet, seConnecter } from "./aide";
import { chargerCommandesDemonstration, chargerDemonstration } from "./donnees-demonstration";

const formats = [
  { nom: "402", width: 402, height: 874 },
  { nom: "375", width: 375, height: 812 },
] as const;
const dossier = "test-results/captures-lot-1";

async function verifierSansDebordement(page: Page) {
  const debordements = await page.evaluate(() => {
    const trop = (e: Element) => e.scrollWidth > e.clientWidth + 1;
    const page = document.scrollingElement!;
    const libelles = [...document.querySelectorAll("button, label, a, h1, h2")]
      .filter(
        (e) => !e.closest(".truncate") && !e.classList.contains("truncate") && e.clientWidth > 0 && trop(e),
      )
      .map((e) => e.textContent?.trim());
    return { page: page.scrollWidth > window.innerWidth, libelles };
  });
  expect(debordements).toEqual({ page: false, libelles: [] });
}

for (const format of formats) {
  for (const sombre of [false, true]) {
    const theme = sombre ? "sombre" : "clair";
    test.describe(`écrans ${format.nom} ${theme}`, () => {
      test.use({
        viewport: { width: format.width, height: format.height },
        colorScheme: sombre ? "dark" : "light",
      });

      test("Vendeurs, Vendeur, formulaires, Transporteurs, Plus", async ({ page }) => {
        await seConnecter(page);
        const ids = await chargerDemonstration(page);
        const ecrans: [string, string, string][] = [
          ["vendeurs", "/vendeurs", "ligne-de-vendeur"],
          ["vendeur", `/vendeurs/${ids["Altitude Running"]}`, "en-tete-compact"],
          ["vendeur-formulaire", `/vendeurs/${ids["Altitude Running"]}/modifier`, "en-tete-de-feuille"],
          ["transporteurs", "/transporteurs", "ligne-de-transporteur"],
          [
            "transporteur-formulaire",
            `/transporteurs/${ids["transporteur:Colissimo"]}/modifier`,
            "en-tete-de-feuille",
          ],
          ["plus", "/plus", "liste-groupee"],
        ];
        for (const [nom, adresse, composant] of ecrans) {
          // Navigation interne : le dépôt mémoire vit dans la page, un rechargement le viderait.
          await page.evaluate((a) => {
            history.pushState({}, "", a);
            dispatchEvent(new PopStateEvent("popstate"));
          }, adresse);
          await expect(page.locator(`[data-composant="${composant}"]`).first()).toBeVisible();
          if (nom === "transporteur-formulaire")
            await page.getByLabel("Numéro d'essai").fill("6A12345678901");
          await verifierSansDebordement(page);
          await page.screenshot({ path: `${dossier}/${nom}-${format.nom}-${theme}.png`, fullPage: true });
        }

        // Onglet « JSON IA » (plan, section 6), puis formulaire pré-rempli avec l'aperçu des changements.
        await page.evaluate((a) => {
          history.pushState({}, "", a);
          dispatchEvent(new PopStateEvent("popstate"));
        }, `/vendeurs/${ids["Altitude Running"]}/modifier`);
        await page.getByRole("radio", { name: "JSON IA" }).click();
        await page.getByLabel("Réponse JSON").fill('{"type": "commande", "version_schema": 1}');
        await page.getByRole("button", { name: "Vérifier et pré-remplir" }).click();
        await expect(page.locator('[data-composant="liste-erreurs-validation"]')).toBeVisible();
        await verifierSansDebordement(page);
        await page.screenshot({
          path: `${dossier}/vendeur-json-ia-${format.nom}-${theme}.png`,
          fullPage: true,
        });
        await page.getByLabel("Réponse JSON").fill(
          JSON.stringify({
            type: "vendeur",
            version_schema: 1,
            nom: "Altitude Running",
            politique: { delai_retour_jours: 30, modes_retour: ["point_relais", "magasin"] },
            transporteur_habituel: "Chronopost",
            source_politique: { url: "https://www.altitude-running.exemple/cgv", consultee_le: "2026-11-30" },
          }),
        );
        await page.getByRole("button", { name: "Vérifier et pré-remplir" }).click();
        await expect(page.locator('[data-composant="apercu-des-changements"]')).toBeVisible();
        await verifierSansDebordement(page);
        await page.screenshot({
          path: `${dossier}/vendeur-pre-rempli-${format.nom}-${theme}.png`,
          fullPage: true,
        });
      });
    });
  }
}

// Lot 2 : Commandes, Commande (trois états), formulaire, feuille « Ajouter », Réglages, au jeudi 17/12/2026.
for (const format of formats) {
  for (const sombre of [false, true]) {
    const theme = sombre ? "sombre" : "clair";
    test.describe(`lot 2, écrans ${format.nom} ${theme}`, () => {
      test.use({
        viewport: { width: format.width, height: format.height },
        colorScheme: sombre ? "dark" : "light",
      });

      test("Commandes, Commande, formulaire, Ajouter, Réglages", async ({ page }) => {
        await figerDateDesMaquettes(page);
        await seConnecter(page);
        const ids = await chargerCommandesDemonstration(page, await chargerDemonstration(page));
        const aller = async (adresse: string, composant: string) => {
          await page.evaluate((a) => {
            history.pushState({}, "", a);
            dispatchEvent(new PopStateEvent("popstate"));
          }, adresse);
          await expect(page.locator(`[data-composant="${composant}"]`).first()).toBeVisible();
        };
        const capturer = async (nom: string) => {
          await verifierSansDebordement(page);
          await page.screenshot({
            path: `${dossier.replace("lot-1", "lot-2")}/${nom}-${format.nom}-${theme}.png`,
            fullPage: true,
          });
        };
        await ouvrirOnglet(page, "Commandes");
        await expect(page.locator('[data-composant="carte-de-commande"]').first()).toBeVisible();
        await capturer("commandes");
        await aller(`/commandes/${ids["AR-48213"]}`, "bloc-echeance-detaille");
        await capturer("commande-recue-reportee");
        await aller(`/commandes/${ids["PLC-118873"]}`, "bloc-echeance-detaille");
        await capturer("commande-place-de-marche");
        await aller(`/commandes/${ids["ML-77120"]}`, "bloc-echeance-detaille");
        await capturer("commande-partiellement-recue");
        await aller(`/commandes/${ids["AR-48213"]}/modifier`, "en-tete-de-feuille");
        await capturer("commande-formulaire");
        await aller("/reglages", "en-tete-compact");
        await capturer("reglages");
        await aller("/commandes", "carte-de-commande");
        await page
          .getByRole("navigation", { name: "Navigation principale" })
          .getByRole("button", { name: "Ajouter" })
          .click();
        await expect(page.getByRole("dialog", { name: "Ajouter" })).toBeVisible();
        await capturer("ajouter");
      });
    });
  }
}

/** Même contrôle avec DejaVu Sans, plus large, police des serveurs Ubuntu de l'intégration continue. */
async function verifierAvecPoliceLarge(page: Page) {
  await page.addStyleTag({ content: '* { font-family: "DejaVu Sans" !important; }' });
  await page.evaluate(() => document.fonts.ready);
  await verifierSansDebordement(page);
  await page.evaluate(() =>
    document.querySelectorAll("style").forEach((e) => {
      if (e.textContent?.includes("DejaVu Sans")) e.remove();
    }),
  );
}

// Lot 3 : À traiter, Retours, Retour, formulaire de retour, Réglages, Simulation, au jeudi 17/12/2026.
for (const format of formats) {
  for (const sombre of [false, true]) {
    const theme = sombre ? "sombre" : "clair";
    test.describe(`lot 3, écrans ${format.nom} ${theme}`, () => {
      test.use({
        viewport: { width: format.width, height: format.height },
        colorScheme: sombre ? "dark" : "light",
      });

      test("À traiter, Retours, Retour, formulaire, Réglages, Simulation", async ({ page }) => {
        await figerDateDesMaquettes(page);
        await seConnecter(page);
        const ids = await chargerCommandesDemonstration(page, await chargerDemonstration(page));
        const aller = async (adresse: string, composant: string) => {
          await page.evaluate((a) => {
            history.pushState({}, "", a);
            dispatchEvent(new PopStateEvent("popstate"));
          }, adresse);
          await expect(page.locator(`[data-composant="${composant}"]`).first()).toBeVisible();
        };
        const capturer = async (nom: string) => {
          await verifierSansDebordement(page);
          await verifierAvecPoliceLarge(page);
          await page.screenshot({
            path: `${dossier.replace("lot-1", "lot-3")}/${nom}-${format.nom}-${theme}.png`,
            fullPage: true,
          });
        };
        // Les données sont chargées après l'ouverture de l'accueil : un passage par une autre page les relit.
        await aller("/commandes", "carte-de-commande");
        await aller("/", "element-a-traiter");
        await capturer("a-traiter");
        await page.getByRole("button", { name: /Plus tard/ }).click();
        await capturer("a-traiter-plus-tard");
        await aller("/retours", "carte-de-retour");
        await capturer("retours");
        await aller(`/retours/${ids["retour:AR-48213"]}`, "bloc-echeance-detaille");
        await capturer("retour-a-declarer");
        await aller(`/retours/${ids["retour:AN-54877"]}`, "montants-de-retour");
        await capturer("retour-a-verifier");
        await aller(`/retours/nouveau?commande=${ids["PLC-118873"]}`, "en-tete-de-feuille");
        await capturer("retour-formulaire");
        await aller(`/commandes/${ids["AR-48213"]}`, "bloc-echeance-detaille");
        await capturer("commande-avec-retour");
        await aller("/reglages", "en-tete-compact");
        await expect(page.getByLabel("Seuil « Bientôt »")).toHaveValue("7");
        await capturer("reglages");
        await aller("/simulation", "en-tete-compact");
        await expect(page.locator('[data-composant="element-a-traiter"]').first()).toBeVisible();
        await capturer("simulation");
      });
    });
  }
}

// Lot 4 : états « JSON IA » des formulaires de commande et de retour, au jeudi 17/12/2026.
const reponseCommande = {
  type: "commande",
  version_schema: 1,
  site: { nom: "Trail Market", domaine: "trail-market.exemple" },
  vendeur: null,
  numero: "TM-20931",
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
for (const format of formats) {
  for (const sombre of [false, true]) {
    const theme = sombre ? "sombre" : "clair";
    test.describe(`lot 4, écrans ${format.nom} ${theme}`, () => {
      test.use({
        viewport: { width: format.width, height: format.height },
        colorScheme: sombre ? "dark" : "light",
      });

      test("JSON IA : commande (création, erreurs, pré-rempli, modification) et retour", async ({ page }) => {
        await figerDateDesMaquettes(page);
        await seConnecter(page);
        const ids = await chargerCommandesDemonstration(page, await chargerDemonstration(page));
        const aller = async (adresse: string, composant: string) => {
          await page.evaluate((a) => {
            history.pushState({}, "", a);
            dispatchEvent(new PopStateEvent("popstate"));
          }, adresse);
          await expect(page.locator(`[data-composant="${composant}"]`).first()).toBeVisible();
        };
        const capturer = async (nom: string) => {
          await verifierSansDebordement(page);
          await verifierAvecPoliceLarge(page);
          await page.screenshot({
            path: `${dossier.replace("lot-1", "lot-4")}/${nom}-${format.nom}-${theme}.png`,
            fullPage: true,
          });
        };
        const verifier = async (texte: string) => {
          await page.getByLabel("Réponse JSON").fill(texte);
          await page.getByRole("button", { name: "Vérifier et pré-remplir" }).click();
        };
        await aller("/commandes/nouvelle", "etapes-json-ia");
        await capturer("commande-json-ia");
        await verifier(JSON.stringify({ ...reponseCommande, type: "retour" }));
        await expect(page.locator('[data-composant="liste-erreurs-validation"]')).toBeVisible();
        await capturer("commande-mauvais-type");
        await verifier(
          JSON.stringify({ ...reponseCommande, date_commande: "15/12/2026", montant_total: "89,80" }),
        );
        await capturer("commande-erreurs-json");
        await verifier(JSON.stringify(reponseCommande));
        await expect(page.locator('[data-composant="indicateur-de-rapprochement"]')).toBeVisible();
        await capturer("commande-vendeur-inconnu");

        await aller(`/commandes/${ids["AR-48213"]}/modifier`, "en-tete-de-feuille");
        await page.getByRole("radio", { name: "JSON IA" }).click();
        await verifier(
          JSON.stringify({
            ...reponseCommande,
            site: { nom: "Altitude Running", domaine: "altitude-running.exemple" },
            numero: null,
            date_commande: "2026-11-28",
            montant_total: null,
            frais_livraison: null,
            date_limite_retour_annoncee: "2027-01-13",
            articles: [{ designation: "Collant long de course", quantite: 1 }],
            colis: [],
            remarques: null,
          }),
        );
        await expect(page.locator('[data-composant="apercu-des-changements"]')).toBeVisible();
        await capturer("commande-modification-apercu");

        await aller(`/retours/nouveau?commande=${ids["AR-48213"]}`, "en-tete-de-feuille");
        await page.getByRole("radio", { name: "JSON IA" }).click();
        await capturer("retour-json-ia");
        await verifier(
          JSON.stringify({
            type: "retour",
            version_schema: 1,
            commande: { numero: "AR-48213", vendeur: "Altitude Running" },
            numero_retour: "RET-48213-2",
            motif: "Trop long",
            mode_retour: "point_relais",
            articles: [{ designation: "Collant long de course", quantite: 1 }],
            etapes: { declare_le: "2026-12-17" },
            colis_retour: { transporteur: "Mondial Relay", numero_suivi: "48291077" },
          }),
        );
        await expect(page.getByText("Pré-rempli par l'IA : relisez avant d'enregistrer.")).toBeVisible();
        await capturer("retour-pre-rempli");
      });
    });
  }
}

// Les maquettes chargent Tailwind depuis jsdelivr : seulement à la demande (npm run captures), pas dans la CI.
test.describe("maquettes", () => {
  test.skip(!process.env.CAPTURES, "captures des maquettes : npm run captures");
  test.use({ viewport: { width: 1200, height: 1000 } });
  for (const maquette of [
    "vendeurs",
    "vendeur-detail",
    "vendeur-formulaire",
    "transporteurs",
    "transporteur-formulaire",
    "plus",
    "commandes",
    "commande-detail",
    "commande-formulaire",
    "ajouter",
    "reglages",
    "a-traiter",
    "retours",
    "retour-detail",
    "retour-formulaire",
    "simulation",
  ]) {
    test(maquette, async ({ page }) => {
      await page.goto(pathToFileURL(`design/ecrans/${maquette}.html`).href);
      const cadres = page.locator("figure .iphone");
      await expect(cadres.first()).toBeVisible();
      await page.waitForTimeout(500); // le script Tailwind de la maquette applique les styles après le chargement
      await cadres.first().screenshot({ path: `${dossier}/maquette-${maquette}-clair.png` });
      if ((await cadres.count()) > 1)
        await cadres.nth(1).screenshot({ path: `${dossier}/maquette-${maquette}-sombre.png` });
    });
  }
});
