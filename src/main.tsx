import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./interface/theme/theme.css";
import { creerDepot } from "./app/composition";
import { lireConfiguration } from "./app/configuration";
import { FournisseurDepot } from "./app/depot-contexte";
import { creerRouteur } from "./app/routeur";
import { suivreThemeSysteme } from "./app/theme";

const racine = document.getElementById("racine");
if (!racine) throw new Error("Élément #racine introuvable");

suivreThemeSysteme(document.documentElement, window.matchMedia("(prefers-color-scheme: dark)"));

const configuration = lireConfiguration(import.meta.env);
const depot = creerDepot(configuration);
// Adaptateur mémoire seulement (développement, tests de bout en bout) : les tests y chargent le jeu de démonstration.
if (configuration.mode === "memoire") window.__butoirDepot = depot;
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true }, mutations: { retry: 0 } },
});
const routeur = creerRouteur({ depot, queryClient });

createRoot(racine).render(
  <StrictMode>
    <FournisseurDepot depot={depot}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={routeur} />
      </QueryClientProvider>
    </FournisseurDepot>
  </StrictMode>,
);
