import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// La session cloud fournit son propre Chromium (CLAUDE.md) ; l'intégration continue installe le sien.
const chromiumDeLaSession = "/opt/pw-browsers/chromium";
const executablePath = !process.env.CI && existsSync(chromiumDeLaSession) ? chromiumDeLaSession : undefined;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:4173",
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    trace: "off",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], ...(executablePath ? { launchOptions: { executablePath } } : {}) },
    },
  ],
  webServer: {
    command: "npm run build && npm run preview",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // Adaptateur mémoire, même si un fichier .env configure Supabase.
    env: { VITE_SUPABASE_URL: "", VITE_SUPABASE_PUBLISHABLE_KEY: "" },
  },
});
