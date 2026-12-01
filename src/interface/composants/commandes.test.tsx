// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BadgeStatut } from "./BadgeStatut";
import { BlocEcheanceDetaille } from "./BlocEcheanceDetaille";
import { CarteDeColis } from "./CarteDeColis";
import { CarteDeCommande } from "./CarteDeCommande";
import { CaseRecu } from "./CaseRecu";
import { JalonSegmente } from "./JalonSegmente";
import { LigneDArticle } from "./LigneDArticle";
import { PuceEcheance } from "./PuceEcheance";

afterEach(cleanup);
const composant = (nom: string) => document.querySelector(`[data-composant="${nom}"]`);

describe("composants du lot 2 (design/composants.html)", () => {
  it("puce d'échéance : couleur, libellé et icône ensemble, pour chaque urgence", () => {
    render(<PuceEcheance urgence="urgent" texte="Urgent · dans 2 jours" />);
    const puce = composant("puce-echeance")!;
    expect(puce.getAttribute("data-variante")).toBe("urgent");
    expect(puce.className).toContain("bg-urgency-urgent");
    expect(puce.textContent).toBe("Urgent · dans 2 jours");
    expect(puce.querySelector("svg")).not.toBeNull();
    cleanup();
    render(<PuceEcheance urgence="sans_echeance" texte="Sans échéance" />);
    expect(composant("puce-echeance")!.className).toContain("bg-urgency-none");
  });

  it("badge de statut", () => {
    render(<BadgeStatut ton="recu" libelle="Reçue" />);
    expect(composant("badge-statut")!.className).toContain("bg-success");
    expect(screen.getByText("Reçue")).toBeTruthy();
  });

  it("jalon segmenté : 3 segments sur 4 remplis, repère de report, avancement annoncé", () => {
    render(<JalonSegmente urgence="urgent" progression={12 / 14} report texte="Reçue le 05/12" />);
    const jalon = composant("jalon-segmente")!;
    expect(jalon.getAttribute("data-variante")).toBe("3-sur-4");
    expect(screen.getByRole("img", { name: "Délai écoulé : 3 sur 4, reporté" })).toBeTruthy();
    expect(jalon.querySelectorAll(".bg-urgency-urgent.flex-1")).toHaveLength(3);
  });

  it("bloc d'échéance détaillé : date, puce, report, origine, prudence et actions", () => {
    render(
      <BlocEcheanceDetaille
        vue={{
          titre: "Date limite de retour",
          date: "lun. 21/12/2026",
          urgence: "urgent",
          urgenceTexte: "Urgent · dans 2 jours",
          report: "reportée du samedi 19/12 au lundi 21/12 (week-end)",
          lignes: ["Origine : Délai légal (14 jours après réception)"],
          prudence: "Par prudence, les rappels visent le samedi 19/12",
          progression: 12 / 14,
        }}
      >
        <button type="button">Je garde tout</button>
      </BlocEcheanceDetaille>,
    );
    const bloc = composant("bloc-echeance-detaille")!;
    for (const texte of [
      "Date limite de retour",
      "lun. 21/12/2026",
      "Urgent · dans 2 jours",
      "(week-end)",
      "Origine",
      "Par prudence",
    ])
      expect(bloc.textContent).toContain(texte);
    expect(bloc.querySelector('[data-composant="jalon-segmente"]')).not.toBeNull();
    expect(screen.getByRole("button", { name: "Je garde tout" })).toBeTruthy();
  });

  it("case « reçu » : se coche au clic avec la date du jour, la date reste modifiable, se décoche", async () => {
    const surChangement = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <CaseRecu
        coche={false}
        date={null}
        aujourdhui="2026-12-17"
        libelle="Veste"
        surChangement={surChangement}
      />,
    );
    const caseRecu = screen.getByRole("checkbox", { name: "Reçu : Veste" });
    expect(caseRecu.getAttribute("aria-checked")).toBe("false");
    await user.click(caseRecu);
    expect(surChangement).toHaveBeenLastCalledWith({ coche: true, date: "2026-12-17" });
    rerender(
      <CaseRecu
        coche
        date="2026-12-17"
        aujourdhui="2026-12-17"
        libelle="Veste"
        surChangement={surChangement}
      />,
    );
    expect(composant("case-recu")!.getAttribute("data-variante")).toBe("cochee");
    const date = screen.getByLabelText("Date de réception : Veste") as HTMLInputElement;
    expect(date.value).toBe("2026-12-17");
    fireEvent.change(date, { target: { value: "2026-12-05" } });
    expect(surChangement).toHaveBeenLastCalledWith({ coche: true, date: "2026-12-05" });
    screen.getByRole("checkbox", { name: "Reçu : Veste" }).focus();
    await user.keyboard(" ");
    expect(surChangement).toHaveBeenLastCalledWith({ coche: false, date: null });
  });

  it("ligne d'article, carte de colis et carte de commande", async () => {
    const surMarquerRecu = vi.fn();
    const user = userEvent.setup();
    render(
      <>
        <LigneDArticle variante="recu" titre="Collant — M" detail="Réf. CLC-M · Qté 1" prix="60,00 €" />
        <CarteDeColis
          titre="Mondial Relay"
          numero="48291034"
          lignes={["Livraison prévue le ven. 18/12/2026"]}
          recu={false}
          surMarquerRecu={surMarquerRecu}
          lienSuivi="https://suivi.transporteur.exemple/48291034"
          lienRetrait={null}
        />
        <CarteDeCommande
          vers="/commandes/c1"
          nom="Placéo"
          titre="Placéo · Cycles Rhône Pro"
          montant="108,89 €"
          articles="Lampe frontale + 1 autre"
          detail="30/11/2026 · 2 colis · Reçue"
          urgence="plus_tard"
          echeance="Plus tard · ven. 01/01/2027 (15 j)"
        />
      </>,
    );
    expect(composant("ligne-d-article")!.textContent).toContain("Réf. CLC-M");
    expect(composant("carte-de-colis")!.getAttribute("data-variante")).toBe("attendu");
    await user.click(screen.getByRole("button", { name: "Marquer reçu" }));
    expect(surMarquerRecu).toHaveBeenCalled();
    expect(screen.getByRole("link", { name: /Suivre le colis/ }).getAttribute("href")).toBe(
      "https://suivi.transporteur.exemple/48291034",
    );
    expect(screen.queryByRole("link", { name: /Code de retrait/ })).toBeNull();
    const carte = screen.getByRole("link", { name: /Placéo · Cycles Rhône Pro/ });
    expect(carte.getAttribute("href")).toBe("/commandes/c1");
    expect(carte.querySelector('[data-composant="puce-echeance"]')).not.toBeNull();
  });
});
