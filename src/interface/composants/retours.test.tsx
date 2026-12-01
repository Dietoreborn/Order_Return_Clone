// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CarteDeRetour } from "./CarteDeRetour";
import { ElementATraiter } from "./ElementATraiter";
import { EtapesDeRetour, type Etape } from "./EtapesDeRetour";
import { MontantsDeRetour } from "./MontantsDeRetour";

afterEach(cleanup);
const composant = (nom: string) => document.querySelector(`[data-composant="${nom}"]`);

const etapes: Etape[] = [
  { etape: "declareLe", libelle: "Déclaré au vendeur", valeur: "01/12/2026", fait: true, date: "2026-12-01" },
  { etape: "envoyeLe", libelle: "Envoyé", valeur: "À faire", fait: false, date: null },
  {
    etape: "emailRemboursementLe",
    libelle: "E-mail de remboursement reçu",
    valeur: "—",
    fait: false,
    date: null,
  },
  { etape: "remboursementVerifieLe", libelle: "Remboursement vérifié", valeur: "—", fait: false, date: null },
];

describe("composants du lot 3 (design/composants.html, retours.html)", () => {
  it("étapes de retour : l'étape en cours se coche à la date du jour, une date faite se corrige ou s'efface", async () => {
    const surMarquer = vi.fn();
    const user = userEvent.setup();
    render(
      <EtapesDeRetour
        titre="Étapes du retour"
        etapes={etapes}
        libelleAction="Marquer envoyé"
        aujourdhui="2026-12-17"
        surMarquer={surMarquer}
      />,
    );
    expect(composant("etapes-de-retour")?.getAttribute("data-variante")).toBe("en-cours");
    await user.click(screen.getByRole("button", { name: "Marquer envoyé" }));
    expect(surMarquer).toHaveBeenLastCalledWith("envoyeLe", "2026-12-17");
    const date = screen.getByLabelText("Date : Déclaré au vendeur");
    fireEvent.change(date, { target: { value: "2026-11-30" } });
    expect(surMarquer).toHaveBeenLastCalledWith("declareLe", "2026-11-30");
    fireEvent.change(date, { target: { value: "" } });
    expect(surMarquer).toHaveBeenLastCalledWith("declareLe", null);
    expect(screen.getByText("01/12/2026")).toBeTruthy();
  });

  it("étapes en lecture seule : ni bouton ni date modifiable", () => {
    render(
      <EtapesDeRetour
        titre="Étapes"
        etapes={etapes}
        libelleAction="Marquer envoyé"
        aujourdhui="2026-12-17"
        lectureSeule
        surMarquer={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByLabelText("Date : Déclaré au vendeur")).toBeNull();
  });

  it("montants : écart signalé par couleur, libellé et icône", () => {
    render(
      <MontantsDeRetour
        lignes={[
          { libelle: "Attendu", valeur: "54,90 €" },
          { libelle: "Annoncé", valeur: "49,90 €" },
        ]}
        ecart="Écart : −5,00 €"
      />,
    );
    const m = composant("montants-de-retour")!;
    expect(m.getAttribute("data-variante")).toBe("avec-ecart");
    expect(m.textContent).toContain("Écart : −5,00 €");
    expect(m.querySelector(".bg-warning svg")).not.toBeNull();
  });

  it("carte de retour : étapes faites, en cours, à venir ; puce et écart", () => {
    render(
      <CarteDeRetour
        vers="/retours/r1"
        titre="Atelier Nord"
        articles="Chemise en flanelle"
        montant="54,90 €"
        etapes={[
          { libelle: "Déclaré", fait: true },
          { libelle: "Envoyé", fait: true },
          { libelle: "E-mail", fait: true },
          { libelle: "Vérifié", fait: false },
        ]}
        urgence="en_retard"
        puce="À vérifier"
        ecart="Écart : −5,00 €"
      />,
    );
    const carte = screen.getByRole("link", { name: /Atelier Nord/ });
    expect(carte.getAttribute("href")).toBe("/retours/r1");
    expect(carte.querySelector('[aria-current="step"]')?.textContent).toContain("Vérifié");
    expect(carte.textContent).toContain("Écart : −5,00 €");
  });

  it("élément à traiter : action principale et lien secondaire", async () => {
    const surClic = vi.fn();
    const user = userEvent.setup();
    render(
      <ElementATraiter
        urgence="urgent"
        date="sam. 19/12/2026"
        puce="Urgent · dans 2 jours"
        titre="Déclarer le retour"
        sousTitre="Altitude Running · Veste coupe-vent de trail"
        detail="129,90 € · Par prudence (limite légale : lun. 21/12/2026)"
        vers="/retours/r1"
        action={{ libelle: "Déclaré au vendeur", surClic }}
        secondaire={{ libelle: "Portail de retour", href: "https://altitude-running.exemple/retours" }}
      />,
    );
    expect(composant("element-a-traiter")?.getAttribute("data-variante")).toBe("urgent");
    await user.click(screen.getByRole("button", { name: "Déclaré au vendeur" }));
    expect(surClic).toHaveBeenCalled();
    expect(screen.getByRole("link", { name: /Portail de retour/ }).getAttribute("href")).toBe(
      "https://altitude-running.exemple/retours",
    );
    expect(screen.getByRole("link", { name: /Déclarer le retour/ }).getAttribute("href")).toBe("/retours/r1");
  });
});
