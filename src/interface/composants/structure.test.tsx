// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Inbox, MoreHorizontal, Package } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Bandeau } from "./Bandeau";
import { BarreDOnglets } from "./BarreDOnglets";
import { Bouton } from "./Bouton";
import { BoutonIcone } from "./BoutonIcone";
import { EnTeteCompact } from "./EnTeteCompact";
import { EnTeteDeFeuille } from "./EnTeteDeFeuille";
import { EnTeteGrandTitre } from "./EnTeteGrandTitre";
import { ErreurDeChargement } from "./ErreurDeChargement";
import { EtatVide } from "./EtatVide";
import { FournisseurNavigation } from "./Lien";
import { ListeGroupee } from "./ListeGroupee";
import { MessageEphemere } from "./MessageEphemere";
import { initiales, Monogramme } from "./Monogramme";
import { Squelette } from "./Squelette";

afterEach(cleanup);

const composant = (nom: string) => document.querySelector(`[data-composant="${nom}"]`);

describe("composants de structure (design/composants.html)", () => {
  it("en-tête grand titre : titre de niveau 1 et surtitre", () => {
    render(<EnTeteGrandTitre titre="Plus" surtitre="Jeudi 17 décembre 2026" />);
    expect(composant("en-tete-grand-titre")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Plus" })).toBeTruthy();
  });

  it("en-tête compact : retour cliquable qui navigue, titre, action", () => {
    const naviguer = vi.fn();
    render(
      <FournisseurNavigation naviguer={naviguer}>
        <EnTeteCompact
          retour={{ libelle: "Vendeurs", vers: "/vendeurs" }}
          titre="Altitude Running"
          action={<BoutonIcone libelle="Plus d'actions" icone={MoreHorizontal} />}
        />
      </FournisseurNavigation>,
    );
    expect(composant("en-tete-compact")).not.toBeNull();
    fireEvent.click(screen.getByRole("link", { name: "Vendeurs" }));
    expect(naviguer).toHaveBeenCalledWith("/vendeurs");
    expect(screen.getByRole("button", { name: "Plus d'actions" }).getAttribute("data-composant")).toBe(
      "bouton-icone",
    );
  });

  it("en-tête de feuille : Annuler, titre, Enregistrer (désactivable)", () => {
    const annuler = vi.fn();
    render(
      <EnTeteDeFeuille titre="Nouveau vendeur" surAnnuler={annuler} enregistrer={{ desactive: true }} />,
    );
    expect(composant("en-tete-de-feuille")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(annuler).toHaveBeenCalled();
    const enregistrer = screen.getByRole("button", { name: "Enregistrer" }) as HTMLButtonElement;
    expect(enregistrer.disabled).toBe(true);
    expect(enregistrer.type).toBe("submit");
  });

  it("barre d'onglets : onglet courant, onglet inactif (D1), pastille", () => {
    render(
      <BarreDOnglets
        onglets={[
          { libelle: "À traiter", icone: Inbox, vers: "/", pastille: 5 },
          { libelle: "Commandes", icone: Package, vers: "/commandes", inactif: true },
          { libelle: "Plus", icone: MoreHorizontal, vers: "/plus", courant: true },
        ]}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Navigation principale" });
    expect(nav.getAttribute("data-composant")).toBe("barre-d-onglets");
    expect(screen.getByRole("link", { name: "Plus" }).getAttribute("aria-current")).toBe("page");
    const inactif = screen.getByText("Commandes").closest("[aria-disabled]");
    expect(inactif?.getAttribute("aria-disabled")).toBe("true");
    expect(inactif?.getAttribute("title")).toBe("Bientôt");
    expect(screen.getByText("5").className).toContain("bg-urgency-overdue");
  });

  it("liste groupée", () => {
    render(<ListeGroupee titre="Référentiels">x</ListeGroupee>);
    expect(composant("liste-groupee")).not.toBeNull();
    expect(screen.getByText("Référentiels")).toBeTruthy();
  });

  it("bouton : variantes, chargement, désactivé ; cibles de 44 px au moins", () => {
    const { rerender } = render(<Bouton variante="principal">Enregistrer</Bouton>);
    const bouton = screen.getByRole("button", { name: "Enregistrer" });
    expect(bouton.getAttribute("data-composant")).toBe("bouton");
    expect(bouton.getAttribute("data-variante")).toBe("principal");
    expect(bouton.className).toContain("min-h-11");
    expect(bouton.className).toContain("bg-primary");
    rerender(
      <Bouton variante="principal" chargement>
        Enregistrement…
      </Bouton>,
    );
    expect(screen.getByRole("button").getAttribute("aria-busy")).toBe("true");
    expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(true);
    rerender(
      <Bouton variante="principal" disabled>
        Vérifier
      </Bouton>,
    );
    expect(screen.getByRole("button").className).toContain("bg-muted");
    rerender(<Bouton variante="destructif">Supprimer</Bouton>);
    expect(screen.getByRole("button").className).toContain("bg-destructive");
  });

  it("monogramme : deux initiales", () => {
    expect(initiales("Altitude Running")).toBe("AR");
    expect(initiales("Placéo")).toBe("PL");
    expect(initiales("  la poste  colissimo ")).toBe("LP");
    expect(initiales("X")).toBe("X");
    expect(initiales("Électro Discount")).toBe("ED"); // vendeurs.html : initiales sans accent
    render(<Monogramme nom="Mondial Relay" />);
    expect(composant("monogramme")?.textContent).toBe("MR");
    expect(composant("monogramme")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("bandeau : couleur, libellé et icône toujours ensemble", () => {
    render(<Bandeau variante="attention" titre="Sauvegarde en retard" />);
    const b = composant("bandeau");
    expect(b?.getAttribute("data-variante")).toBe("attention");
    expect(b?.className).toContain("bg-warning");
    expect(b?.querySelector("svg")).not.toBeNull();
    expect(b?.textContent).toContain("Sauvegarde en retard");
    expect(b?.getAttribute("role")).toBe("status");
    cleanup();
    render(<Bandeau variante="erreur" titre="Échec" />);
    expect(composant("bandeau")?.getAttribute("role")).toBe("alert");
  });

  it("message éphémère : texte et action", () => {
    const annuler = vi.fn();
    render(<MessageEphemere texte="Vendeur archivé" action={{ libelle: "Annuler", surClic: annuler }} />);
    expect(composant("message-ephemere")?.getAttribute("role")).toBe("status");
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(annuler).toHaveBeenCalled();
  });

  it("état vide, squelette, erreur de chargement", () => {
    const reessayer = vi.fn();
    render(
      <>
        <EtatVide titre="Aucun vendeur" texte="Ajoutez votre premier vendeur." />
        <Squelette />
        <ErreurDeChargement titre="Impossible de charger les vendeurs" surReessayer={reessayer} />
      </>,
    );
    expect(composant("etat-vide")?.textContent).toContain("Aucun vendeur");
    expect(composant("squelette")?.getAttribute("aria-label")).toBe("Chargement en cours");
    expect(composant("erreur-de-chargement")?.textContent).toContain(
      "Vérifiez votre connexion puis réessayez.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(reessayer).toHaveBeenCalled();
  });
});
