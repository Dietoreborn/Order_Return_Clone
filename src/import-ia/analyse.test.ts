import { describe, expect, it } from "vitest";
import { formulaireVendeurVide, type FormulaireVendeur } from "@/schemas/vendeur";
import { analyserReponse, type ContexteImportVendeur } from "./analyse";
import { gabaritVendeur } from "./prompts";

const exemple = {
  type: "vendeur",
  version_schema: 1,
  nom: "Altitude Running",
  site_web: "https://altitude-running.exemple",
  domaine: "altitude-running.exemple",
  nature: "boutique",
  politique: {
    delai_retour_jours: 14,
    depart_delai: "reception_complete",
    droit_retractation_legal: true,
    retour_gratuit: true,
    cout_retour: null,
    modes_retour: ["point_relais", "bureau_de_poste"],
    delai_envoi_jours: null,
    delai_remboursement_jours: 10,
  },
  liens: {
    portail_retour: null,
    service_client_email: null,
    service_client_telephone: null,
    service_client_page: null,
  },
  transporteur_habituel: "Colissimo",
  notes: null,
  source_politique: {
    url: "https://altitude-running.exemple/conditions-de-retour",
    consultee_le: "2026-11-28",
  },
};
const json = (o: unknown) => "```json\n" + JSON.stringify(o, null, 2) + "\n```";
const altitude = { id: "v1", nom: "Altitude Running", domaine: "altitude-running.exemple", archiveLe: null };
const colissimo = { id: "t1", nom: "Colissimo", motifNumero: null, archiveLe: null };
const creation: ContexteImportVendeur = {
  actuel: formulaireVendeurVide(),
  vendeurId: null,
  vendeurs: [],
  transporteurs: [colissimo],
};

describe("analyserReponse « vendeur » (plan, 6.5)", () => {
  it("création : pré-remplit le formulaire, marque les champs de l'IA, rapproche le transporteur", () => {
    const r = analyserReponse(json(exemple), "vendeur", creation);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.valeurs).toEqual<FormulaireVendeur>({
      ...formulaireVendeurVide(),
      nom: "Altitude Running",
      siteWeb: "https://altitude-running.exemple",
      domaine: "altitude-running.exemple",
      nature: "boutique",
      delaiRetourJours: "14",
      departDelai: "reception_complete",
      droitRetractationLegal: true,
      retourGratuit: "oui",
      modesRetour: ["point_relais", "bureau_de_poste"],
      delaiRemboursementJours: "10",
      transporteurHabituelId: "t1",
      politiqueSourceUrl: "https://altitude-running.exemple/conditions-de-retour",
      politiqueVerifieeLe: "2026-11-28",
    });
    expect(r.champsPreRemplis).toContain("transporteurHabituelId");
    expect(r.champsPreRemplis).not.toContain("notes");
    expect(r.transporteur).toEqual({ trouve: colissimo, par: "nom" });
    expect(r.avertissements).toEqual([]);
    expect(r.doublon).toBeNull();
  });

  it("transporteur inconnu : proposé à la création, champ laissé tel quel", () => {
    const r = analyserReponse(json(exemple), "vendeur", { ...creation, transporteurs: [] });
    expect(r.ok && [r.transporteur, r.valeurs.transporteurHabituelId]).toEqual([
      { inconnu: { nom: "Colissimo" } },
      "",
    ]);
  });

  it("signale un vendeur déjà enregistré, sauf la fiche que l'on modifie", () => {
    const r = analyserReponse(json(exemple), "vendeur", { ...creation, vendeurs: [altitude] });
    expect(r.ok && r.doublon).toEqual(altitude);
    expect(r.ok && r.avertissements).toEqual([
      "« Altitude Running » est déjà enregistré (reconnu par son domaine) : pour mettre sa fiche à jour, ouvrez-la puis « Modifier ».",
    ]);
    const m = analyserReponse(json(exemple), "vendeur", {
      ...creation,
      vendeurs: [altitude],
      vendeurId: "v1",
    });
    expect(m.ok && [m.doublon, m.avertissements]).toEqual([null, []]);
  });

  it("signale l'absence de source de la politique", () => {
    const r = analyserReponse(json({ ...exemple, source_politique: null }), "vendeur", creation);
    expect(r.ok && r.avertissements).toEqual([
      "L'IA n'indique pas la page de politique consultée : vérifiez la politique sur le site du vendeur.",
    ]);
  });

  it("modification : seuls les champs indiqués qui changent sont listés ; un champ nul n'efface rien", () => {
    const actuel: FormulaireVendeur = {
      ...formulaireVendeurVide(),
      nom: "Altitude Running",
      delaiRetourJours: "30",
      departDelai: "reception_complete",
      notes: "Client fidèle",
      transporteurHabituelId: "t1",
    };
    const r = analyserReponse(
      json({
        type: "vendeur",
        version_schema: 1,
        nom: "Altitude Running",
        politique: { delai_retour_jours: 14 },
        notes: null,
      }),
      "vendeur",
      { ...creation, actuel, vendeurId: "v1" },
    );
    expect(r.ok && r.changements).toEqual([
      { champ: "delaiRetourJours", libelle: "Délai de retour", avant: "30", apres: "14" },
    ]);
    expect(r.ok && r.valeurs.notes).toBe("Client fidèle");
  });

  it("nature « particulier » sans droit indiqué : droit de rétractation à non", () => {
    const { droit_retractation_legal: _d, ...politique } = exemple.politique;
    const r = analyserReponse(json({ ...exemple, nature: "particulier", politique }), "vendeur", creation);
    expect(r.ok && r.valeurs.droitRetractationLegal).toBe(false);
  });

  it("réponse réelle d'une IA qui n'a consulté aucune page (Amazon, 30/11/2026)", () => {
    const reponse = `{
"type": "vendeur",
"version_schema": 1,
"nom": "Amazon",
"site_web": "[https://amazon.fr](https://amazon.fr)",
"domaine": "amazon.fr",
"nature": null,
"politique": {
"delai_retour_jours": null,
"depart_delai": null,
"droit_retractation_legal": null,
"retour_gratuit": null,
"cout_retour": null,
"modes_retour": [],
"delai_envoi_jours": null,
"delai_remboursement_jours": null
},
"liens": {
"portail_retour": null,
"service_client_email": null,
"service_client_telephone": null,
"service_client_page": null
},
"transporteur_habituel": null,
"notes": null,
"source_politique": null
}`;
    const r = analyserReponse(reponse, "vendeur", creation);
    expect(r.ok && r.champsPreRemplis).toEqual(["nom", "siteWeb", "domaine"]);
    expect(r.ok && r.valeurs.siteWeb).toBe("https://amazon.fr");
    expect(r.ok && r.avertissements).toEqual([
      "La réponse ne contient aucune information sur la politique de retour : l'IA n'a sans doute pas pu lire la page. Donnez-lui le texte des conditions de retour ou une capture d'écran, puis recommencez.",
      "L'IA n'indique pas la page de politique consultée : vérifiez la politique sur le site du vendeur.",
    ]);
  });

  it("valeurs d'exemple du gabarit laissées par l'IA : vides et signalées ; remarques de l'IA transmises", () => {
    const r = analyserReponse(
      JSON.stringify({
        ...exemple,
        nature: gabaritVendeur.nature,
        politique: { ...exemple.politique, delai_envoi_jours: gabaritVendeur.politique.delai_envoi_jours },
        source_politique: {
          url: "https://altitude-running.exemple/cgv",
          consultee_le: "Date de ta lecture, AAAA-MM-JJ (nous sommes le 2026-11-30)",
        },
        remarques: "  Je n'ai pas trouvé le délai d'envoi.  ",
      }),
      "vendeur",
      creation,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect([r.valeurs.nature, r.valeurs.delaiEnvoiJours, r.valeurs.politiqueVerifieeLe]).toEqual([
      "boutique",
      "",
      "",
    ]);
    expect(r.avertissements).toContain(
      "L'IA a laissé le texte d'exemple du gabarit pour : Nature, Délai d'envoi, Vérifiée le. Ces champs restent à remplir.",
    );
    expect(r.remarques).toBe("Je n'ai pas trouvé le délai d'envoi.");
  });

  it("remarque laissée telle quelle dans le gabarit : ignorée", () => {
    const r = analyserReponse(
      JSON.stringify({ ...exemple, remarques: gabaritVendeur.remarques }),
      "vendeur",
      creation,
    );
    expect(r.ok && [r.remarques, r.avertissements]).toEqual([null, []]);
  });

  it("erreurs : lecture, en-tête, champs, puis contrôles du formulaire", () => {
    const erreurs = (texte: string, contexte = creation) => {
      const r = analyserReponse(texte, "vendeur", contexte);
      return r.ok ? [] : r.erreurs;
    };
    expect(erreurs("Désolé, je ne peux pas.")).toEqual([
      "Aucun objet JSON trouvé dans la réponse. Recopiez toute la réponse de l'IA.",
    ]);
    expect(erreurs(json({ ...exemple, type: "commande", nature: "magasin" }))).toEqual([
      "Ce JSON décrit une commande, pas un vendeur",
    ]);
    expect(erreurs(json({ ...exemple, nature: "magasin", nom: "" }))).toEqual([
      "Nom du vendeur : obligatoire",
      "Nature : valeur inconnue « magasin » ; valeurs possibles : boutique, place_de_marche, vendeur_tiers, particulier",
    ]);
    expect(
      erreurs(
        json({
          ...exemple,
          politique: { ...exemple.politique, depart_delai: null },
          liens: { ...exemple.liens, service_client_email: "contact" },
        }),
      ),
    ).toEqual([
      "Point de départ du délai : obligatoire quand le délai de retour est indiqué",
      "E-mail du service client : adresse e-mail invalide",
    ]);
  });
});
