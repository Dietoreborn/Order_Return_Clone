// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Champ } from "./Champ";
import { ControleSegmente } from "./ControleSegmente";
import { DialogueDeConfirmation } from "./DialogueDeConfirmation";
import { FeuilleBasDEcran } from "./FeuilleBasDEcran";
import { Interrupteur } from "./Interrupteur";
import { LigneDeTransporteur, LigneDeVendeur } from "./Lignes";
import { ListeErreursValidation } from "./ListeErreursValidation";
import { PucesChoixMultiples } from "./PucesChoixMultiples";
import { SelecteurRecherche } from "./SelecteurRecherche";

afterEach(cleanup);
const composant = (nom: string) => document.querySelector(`[data-composant="${nom}"]`);

describe("champ", () => {
  it("relie étiquette, aide et erreur ; police du corps (17 px, ≥ 16 px)", () => {
    render(
      <Champ libelle="Délai de retour" aide="En jours" erreur="Nombre de jours entier, positif ou nul." />,
    );
    const champ = screen.getByLabelText("Délai de retour") as HTMLInputElement;
    expect(champ.getAttribute("aria-invalid")).toBe("true");
    const decrit = (champ.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent);
    expect(decrit).toEqual(["En jours", "Nombre de jours entier, positif ou nul."]);
    expect(champ.className).toContain("text-body");
    expect(composant("champ")?.getAttribute("data-variante")).toBe("erreur");
  });
  it("affiche un suffixe et accepte une zone de texte", () => {
    render(
      <>
        <Champ libelle="Coût du retour" suffixe="€" />
        <Champ libelle="Notes" multiligne />
      </>,
    );
    expect(screen.getByText("€")).toBeTruthy();
    expect(screen.getByLabelText("Notes").tagName).toBe("TEXTAREA");
  });
});

describe("interrupteur", () => {
  it("bascule au clic et au clavier", async () => {
    const utilisateur = userEvent.setup();
    function Essai() {
      const [coche, setCoche] = useState(true);
      return <Interrupteur libelle="Droit de rétractation légal" coche={coche} surChangement={setCoche} />;
    }
    render(<Essai />);
    const bascule = screen.getByRole("switch", { name: "Droit de rétractation légal" });
    expect(bascule.getAttribute("aria-checked")).toBe("true");
    await utilisateur.click(bascule);
    expect(bascule.getAttribute("aria-checked")).toBe("false");
    bascule.focus();
    await utilisateur.keyboard(" ");
    expect(bascule.getAttribute("aria-checked")).toBe("true");
    expect(composant("interrupteur")).not.toBeNull();
  });
});

describe("contrôle segmenté", () => {
  it("choisit à la souris et aux flèches", async () => {
    const utilisateur = userEvent.setup();
    const changer = vi.fn();
    function Essai() {
      const [valeur, setValeur] = useState("");
      return (
        <ControleSegmente
          libelle="Retour gratuit"
          valeur={valeur}
          surChangement={(v) => {
            setValeur(v);
            changer(v);
          }}
          options={[
            { valeur: "oui", libelle: "Oui" },
            { valeur: "non", libelle: "Non" },
            { valeur: "", libelle: "Inconnu" },
          ]}
        />
      );
    }
    render(<Essai />);
    expect(screen.getByRole("radiogroup", { name: "Retour gratuit" }).getAttribute("data-composant")).toBe(
      "controle-segmente",
    );
    expect(screen.getByRole("radio", { name: "Inconnu" }).getAttribute("aria-checked")).toBe("true");
    await utilisateur.click(screen.getByRole("radio", { name: "Oui" }));
    expect(changer).toHaveBeenLastCalledWith("oui");
    await utilisateur.keyboard("{ArrowRight}");
    expect(changer).toHaveBeenLastCalledWith("non");
    expect(document.activeElement?.textContent).toBe("Non");
    await utilisateur.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(changer).toHaveBeenLastCalledWith("");
  });
});

describe("puces à choix multiples", () => {
  it("coche et décoche", async () => {
    const utilisateur = userEvent.setup();
    function Essai() {
      const [valeurs, setValeurs] = useState<string[]>(["point_relais"]);
      return (
        <PucesChoixMultiples
          libelle="Modes de retour"
          valeurs={valeurs}
          surChangement={setValeurs}
          options={[
            { valeur: "point_relais", libelle: "Point relais" },
            { valeur: "bureau_de_poste", libelle: "Bureau de poste" },
          ]}
        />
      );
    }
    render(<Essai />);
    const relais = screen.getByRole("button", { name: "Point relais" });
    const poste = screen.getByRole("button", { name: "Bureau de poste" });
    expect(relais.getAttribute("aria-pressed")).toBe("true");
    await utilisateur.click(poste);
    expect(poste.getAttribute("aria-pressed")).toBe("true");
    await utilisateur.click(relais);
    expect(relais.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("group", { name: "Modes de retour" }).getAttribute("data-composant")).toBe(
      "puces-choix-multiples",
    );
  });
});

describe("sélecteur avec recherche", () => {
  const options = [
    { id: "1", nom: "Placéo" },
    { id: "2", nom: "Colissimo" },
  ];
  it("filtre sans tenir compte des accents et choisit au clavier", async () => {
    const utilisateur = userEvent.setup();
    const choisir = vi.fn();
    render(
      <SelecteurRecherche
        libelle="Transporteur habituel"
        options={options}
        valeur={null}
        surChoix={choisir}
      />,
    );
    await utilisateur.type(screen.getByRole("combobox", { name: "Transporteur habituel" }), "placeo");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Placéo"]);
    await utilisateur.keyboard("{ArrowDown}{Enter}");
    expect(choisir).toHaveBeenCalledWith("1");
  });
  it("propose « Créer » quand rien ne correspond, et « Aucun » pour retirer le choix", async () => {
    const utilisateur = userEvent.setup();
    const creer = vi.fn();
    const choisir = vi.fn();
    render(
      <SelecteurRecherche
        libelle="Transporteur habituel"
        options={options}
        valeur="2"
        surChoix={choisir}
        surCreer={creer}
      />,
    );
    const champ = screen.getByRole("combobox", { name: "Transporteur habituel" }) as HTMLInputElement;
    expect(champ.value).toBe("Colissimo");
    await utilisateur.clear(champ);
    await utilisateur.type(champ, "Trail Market");
    expect(screen.getByText("Aucun résultat pour « Trail Market »")).toBeTruthy();
    await utilisateur.click(screen.getByRole("button", { name: "Créer «\u00A0Trail Market\u00A0»" }));
    expect(creer).toHaveBeenCalledWith("Trail Market");
    await utilisateur.clear(champ);
    await utilisateur.click(screen.getByRole("option", { name: "Aucun" }));
    expect(choisir).toHaveBeenCalledWith(null);
    expect(composant("selecteur-recherche")).not.toBeNull();
  });
});

describe("liste des erreurs de validation", () => {
  it("annonce le nombre d'erreurs et mène au champ", async () => {
    const utilisateur = userEvent.setup();
    render(
      <>
        <input id="nom" aria-label="Nom" />
        <ListeErreursValidation
          erreurs={[{ champ: "nom", libelle: "Nom", message: "Le nom est obligatoire." }]}
        />
      </>,
    );
    expect(screen.getByRole("alert").textContent).toContain("1 erreur à corriger");
    await utilisateur.click(screen.getByRole("link", { name: "Nom" }));
    expect(document.activeElement?.id).toBe("nom");
  });
});

describe("feuille et dialogue", () => {
  it("la feuille s'ouvre avec son titre et se ferme par Échap", async () => {
    const utilisateur = userEvent.setup();
    const fermer = vi.fn();
    render(
      <FeuilleBasDEcran ouverte titre="Ajouter" surFermer={fermer}>
        <button type="button">Vendeur</button>
      </FeuilleBasDEcran>,
    );
    expect(screen.getByRole("dialog", { name: "Ajouter" }).getAttribute("data-composant")).toBe(
      "feuille-bas-d-ecran",
    );
    await utilisateur.keyboard("{Escape}");
    expect(fermer).toHaveBeenCalled();
  });
  it("le dialogue de confirmation garde le focus, liste les conséquences et confirme", async () => {
    const utilisateur = userEvent.setup();
    const confirmer = vi.fn();
    const fermer = vi.fn();
    render(
      <DialogueDeConfirmation
        ouvert
        titre="Supprimer Placéo ?"
        texte="Cette action est définitive."
        elements={["Sa politique de retour"]}
        libelleConfirmer="Supprimer"
        surConfirmer={confirmer}
        surFermer={fermer}
      />,
    );
    const dialogue = screen.getByRole("alertdialog", { name: "Supprimer Placéo ?" });
    expect(dialogue.getAttribute("data-composant")).toBe("dialogue-de-confirmation");
    expect(dialogue.contains(document.activeElement)).toBe(true);
    expect(screen.getByText("Sa politique de retour")).toBeTruthy();
    await utilisateur.click(screen.getByRole("button", { name: "Supprimer" }));
    expect(confirmer).toHaveBeenCalled();
    await utilisateur.keyboard("{Escape}");
    expect(fermer).toHaveBeenCalled();
  });
});

describe("lignes de vendeur et de transporteur", () => {
  it("affichent monogramme, nom et résumé, et mènent à la fiche", () => {
    render(
      <>
        <LigneDeVendeur
          nom="Altitude Running"
          resume="Boutique · 14 jours après réception"
          vers="/vendeurs/1"
        />
        <LigneDeTransporteur
          nom="Mondial Relay"
          resume="Exige le code postal"
          vers="/transporteurs/2/modifier"
        />
      </>,
    );
    expect(screen.getByRole("link", { name: /Altitude Running/ }).getAttribute("href")).toBe("/vendeurs/1");
    expect(composant("ligne-de-vendeur")?.textContent).toContain("AR");
    expect(composant("ligne-de-transporteur")?.textContent).toContain("Exige le code postal");
  });
});
