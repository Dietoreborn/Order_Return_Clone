// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApercuDesChangements } from "./ApercuDesChangements";
import { Champ } from "./Champ";
import { EtapesJsonIa } from "./EtapesJsonIa";
import { IndicateurDeRapprochement } from "./IndicateurDeRapprochement";

const composant = (nom: string) => document.querySelector(`[data-composant="${nom}"]`);

function pressePapiers(p: Partial<Clipboard>) {
  Object.defineProperty(navigator, "clipboard", { value: p, configurable: true });
}
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("EtapesJsonIa (etapes-json-ia)", () => {
  const proprietes = {
    consigne: "Donnez-le à votre IA.",
    genererPrompt: () => "PROMPT",
    erreurs: [] as string[],
    surVerifier: vi.fn(),
  };

  it("copie le prompt et l'annonce ; vérification inactive tant que la réponse est vide", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    pressePapiers({ writeText });
    render(<EtapesJsonIa {...proprietes} />);
    expect(composant("etapes-json-ia")).not.toBeNull();
    expect(
      (screen.getByRole("button", { name: "Vérifier et pré-remplir" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    await user.click(screen.getByRole("button", { name: "Copier le prompt" }));
    expect(writeText).toHaveBeenCalledWith("PROMPT");
    expect(screen.getByRole("button", { name: "Prompt copié" })).toBeTruthy();
  });

  it("sans presse-papiers, affiche le prompt à copier à la main", async () => {
    const user = userEvent.setup();
    pressePapiers({ writeText: vi.fn().mockRejectedValue(new Error("refus")) });
    render(<EtapesJsonIa {...proprietes} />);
    await user.click(screen.getByRole("button", { name: "Copier le prompt" }));
    expect(screen.getByText("Copie impossible")).toBeTruthy();
    expect((screen.getByLabelText("Prompt à copier") as HTMLTextAreaElement).value).toBe("PROMPT");
  });

  it("colle la réponse puis la transmet à la vérification", async () => {
    const surVerifier = vi.fn();
    const user = userEvent.setup();
    pressePapiers({ readText: vi.fn().mockResolvedValue('{"type":"vendeur"}') });
    render(<EtapesJsonIa {...proprietes} surVerifier={surVerifier} />);
    await user.click(screen.getByRole("button", { name: "Coller" }));
    expect((screen.getByLabelText("Réponse JSON") as HTMLTextAreaElement).value).toBe('{"type":"vendeur"}');
    await user.click(screen.getByRole("button", { name: "Vérifier et pré-remplir" }));
    expect(surVerifier).toHaveBeenCalledWith('{"type":"vendeur"}');
  });

  it("collage refusé : explique comment coller à la main", async () => {
    const user = userEvent.setup();
    pressePapiers({ readText: vi.fn().mockRejectedValue(new Error("refus")) });
    render(<EtapesJsonIa {...proprietes} />);
    await user.click(screen.getByRole("button", { name: "Coller" }));
    expect(screen.getByText(/Collage refusé par le navigateur/)).toBeTruthy();
  });

  it("liste toutes les erreurs du JSON", () => {
    render(<EtapesJsonIa {...proprietes} erreurs={["Type : champ manquant", "Nature : obligatoire"]} />);
    const alerte = screen.getByRole("alert");
    expect(alerte.getAttribute("data-variante")).toBe("json");
    expect(alerte.textContent).toContain("Erreurs dans le JSON");
    expect(alerte.textContent).toContain("Nature : obligatoire");
  });
});

describe("rapprochement, aperçu et champ pré-rempli", () => {
  it("indicateur : reconnu, ou inconnu avec « Créer »", async () => {
    const surClic = vi.fn();
    const user = userEvent.setup();
    render(
      <IndicateurDeRapprochement
        lignes={[
          { statut: "reconnu", libelle: "Transporteur", nom: "Colissimo" },
          {
            statut: "inconnu",
            libelle: "Transporteur",
            nom: "Chronopost",
            action: { libelle: "Créer", surClic },
          },
        ]}
      />,
    );
    expect(composant("indicateur-de-rapprochement")?.textContent).toContain(
      "Transporteur reconnu : Colissimo",
    );
    await user.click(screen.getByRole("button", { name: "Créer" }));
    expect(surClic).toHaveBeenCalled();
  });

  it("aperçu : avant barré, après en gras", () => {
    render(
      <ApercuDesChangements
        changements={[{ champ: "d", libelle: "Délai de retour", avant: "30 jours", apres: "14 jours" }]}
      />,
    );
    const apercu = composant("apercu-des-changements");
    expect(apercu?.textContent).toContain("Ce que l'IA change");
    expect(apercu?.querySelector(".line-through")?.textContent).toBe("30 jours");
  });

  it("champ pré-rempli : variante pre-rempli-ia et pastille", () => {
    render(<Champ id="nom" libelle="Nom du vendeur" preRempli defaultValue="Altitude Running" />);
    expect(composant("champ")?.getAttribute("data-variante")).toBe("pre-rempli-ia");
    expect(screen.getByText("Pré-rempli par l'IA")).toBeTruthy();
    expect(screen.getByLabelText("Nom du vendeur").className).toContain("bg-ai-filled");
  });
});
