import { describe, expect, it } from "vitest";
import { lireDate } from "@/domaine/dates";
import { articleVide, colisVide, formulaireCommandeVide, schemaCommande } from "@/schemas/commande";
import { formulaireTransporteurVide, schemaTransporteur } from "@/schemas/transporteur";
import { formulaireVendeurVide, schemaVendeur, type FormulaireVendeur } from "@/schemas/vendeur";
import {
  ErreurIdentifiants,
  ErreurTransporteurUtilise,
  ErreurVendeurUtilise,
  type DepotDonnees,
} from "./depot";

export interface DepotDeTest {
  depot: DepotDonnees;
  email: string;
  motDePasse: string;
  /** Second compte, pour vérifier que chacun ne voit que ses données. */
  autre: { email: string; motDePasse: string };
}

const vendeur = (valeurs: Partial<FormulaireVendeur>) =>
  schemaVendeur.parse({ ...formulaireVendeurVide(), ...valeurs });
const transporteur = (nom: string, modeleUrlSuivi = "") =>
  schemaTransporteur.parse({ ...formulaireTransporteurVide(), nom, modeleUrlSuivi });

/** AR-48213 des maquettes : deux articles dans un colis. */
async function ar48213(depot: DepotDonnees) {
  const site = await depot.enregistrerVendeur(vendeur({ nom: "Altitude Running" }));
  const colissimo = await depot.enregistrerTransporteur(transporteur("Colissimo"));
  const saisie = schemaCommande.parse({
    ...formulaireCommandeVide("2026-12-01"),
    siteId: site.id,
    numero: "AR-48213",
    dateCommande: "2026-11-28",
    montantTotal: "189,90",
    fraisLivraison: "0",
    colis: [{ ...colisVide("c1"), transporteurId: colissimo.id, numeroSuivi: "6A12345678901" }],
    articles: [
      {
        ...articleVide(),
        colis: "c1",
        designation: "Veste coupe-vent de trail",
        reference: "VCV-H-M-BN",
        prixUnitaire: "129,90",
      },
      {
        ...articleVide(),
        colis: "c1",
        designation: "Collant long de course",
        reference: "CLC-M",
        prixUnitaire: "60",
      },
    ],
  });
  return { site, colissimo, saisie, commande: await depot.enregistrerCommande(saisie) };
}

/** Suite de contrat commune aux adaptateurs : chaque appel de `fabrique` donne un compte neuf, sans données. */
export function executerContratDepot(nom: string, fabrique: () => Promise<DepotDeTest>) {
  describe(`contrat DepotDonnees : ${nom}`, () => {
    it("n'a pas de session avant la connexion", async () => {
      const { depot } = await fabrique();
      expect(await depot.sessionCourante()).toBeNull();
    });

    it("ouvre et ferme une session", async () => {
      const { depot, email, motDePasse } = await fabrique();
      const session = await depot.seConnecter(email, motDePasse);
      expect(session.email).toBe(email);
      expect(await depot.sessionCourante()).toEqual(session);
      await depot.seDeconnecter();
      expect(await depot.sessionCourante()).toBeNull();
    });

    it("rejette un mauvais mot de passe avec ErreurIdentifiants", async () => {
      const { depot, email } = await fabrique();
      await expect(depot.seConnecter(email, "mauvais-mot-de-passe")).rejects.toBeInstanceOf(
        ErreurIdentifiants,
      );
    });

    it("renvoie les réglages par défaut quand aucune ligne n'existe", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      expect(await depot.lireReglages()).toEqual({
        delaisRappelJours: [7, 2],
        margeRemboursementJours: 3,
        delaiVerificationJours: 5,
        codePostal: null,
      });
    });

    it("relit le code postal enregistré, sans toucher aux autres réglages", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      const enregistres = await depot.enregistrerReglages({ codePostal: "69003" });
      expect(enregistres.codePostal).toBe("69003");
      expect(await depot.lireReglages()).toEqual({
        delaisRappelJours: [7, 2],
        margeRemboursementJours: 3,
        delaiVerificationJours: 5,
        codePostal: "69003",
      });
      await depot.enregistrerReglages({ codePostal: "75011" });
      expect((await depot.lireReglages()).codePostal).toBe("75011");
    });

    it("n'a aucune sauvegarde à signaler sur une base vide", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      expect(await depot.derniereSauvegarde()).toBeNull();
    });

    it("crée « Altitude Running » avec sa politique et la relit à l'identique (critère 1)", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      const colissimo = await depot.enregistrerTransporteur(
        transporteur("Colissimo", "https://suivi.transporteur.exemple/{numero}?cp={code_postal}"),
      );
      const saisi = vendeur({
        nom: "Altitude Running",
        siteWeb: "https://www.altitude-running.exemple",
        delaiRetourJours: "14",
        departDelai: "reception_complete",
        retourGratuit: "oui",
        modesRetour: ["point_relais", "bureau_de_poste"],
        delaiRemboursementJours: "10",
        transporteurHabituelId: colissimo.id,
        seuilBientot: "10",
        seuilUrgent: "3",
        politiqueVerifieeLe: "2026-11-28",
      });
      const cree = await depot.enregistrerVendeur(saisi);
      expect(cree).toEqual({ ...saisi, id: cree.id, archiveLe: null });
      expect(await depot.lireVendeur(cree.id)).toEqual(cree);
      expect(await depot.lireTransporteur(colissimo.id)).toEqual(colissimo);
    });

    it("modifie un vendeur", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      const cree = await depot.enregistrerVendeur(vendeur({ nom: "Placéo" }));
      const modifie = await depot.enregistrerVendeur({ ...cree, nom: "Placéo Paris", delaiEnvoiJours: 14 });
      expect(modifie).toMatchObject({ id: cree.id, nom: "Placéo Paris", delaiEnvoiJours: 14 });
      expect(await depot.lireVendeur(cree.id)).toEqual(modifie);
    });

    it("trie par nom sans tenir compte des accents ni des majuscules, archivés à part (critère 2)", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      for (const nom of ["Zèbre", "Écolo", "altitude"]) await depot.enregistrerVendeur(vendeur({ nom }));
      const ecolo = (await depot.listerVendeurs({ archives: false })).find((v) => v.nom === "Écolo")!;
      expect((await depot.listerVendeurs({ archives: false })).map((v) => v.nom)).toEqual([
        "altitude",
        "Écolo",
        "Zèbre",
      ]);
      await depot.archiverVendeur(ecolo.id, true);
      expect((await depot.listerVendeurs({ archives: false })).map((v) => v.nom)).toEqual([
        "altitude",
        "Zèbre",
      ]);
      const archives = await depot.listerVendeurs({ archives: true });
      expect(archives.map((v) => v.nom)).toEqual(["Écolo"]);
      expect(archives[0]?.archiveLe).not.toBeNull();
      await depot.archiverVendeur(ecolo.id, false);
      expect((await depot.listerVendeurs({ archives: false })).map((v) => v.nom)).toEqual([
        "altitude",
        "Écolo",
        "Zèbre",
      ]);
    });

    it("supprime un vendeur et un transporteur ; le transporteur habituel retombe à nul", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      const t = await depot.enregistrerTransporteur(transporteur("Relais"));
      const v = await depot.enregistrerVendeur(vendeur({ nom: "Placéo", transporteurHabituelId: t.id }));
      await depot.supprimerTransporteur(t.id);
      expect(await depot.lireTransporteur(t.id)).toBeNull();
      expect((await depot.lireVendeur(v.id))?.transporteurHabituelId).toBeNull();
      await depot.supprimerVendeur(v.id);
      expect(await depot.lireVendeur(v.id)).toBeNull();
      expect(await depot.listerVendeurs({ archives: false })).toEqual([]);
    });

    it("liste, archive et réactive les transporteurs", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      const ups = await depot.enregistrerTransporteur(transporteur("UPS"));
      await depot.enregistrerTransporteur(transporteur("Chronopost"));
      expect((await depot.listerTransporteurs({ archives: false })).map((t) => t.nom)).toEqual([
        "Chronopost",
        "UPS",
      ]);
      await depot.archiverTransporteur(ups.id, true);
      expect((await depot.listerTransporteurs({ archives: true })).map((t) => t.nom)).toEqual(["UPS"]);
      await depot.archiverTransporteur(ups.id, false);
      expect(await depot.listerTransporteurs({ archives: true })).toEqual([]);
    });

    it("crée AR-48213 et la relit : identifiants donnés aux colis et articles, rattachements gardés", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      const { saisie, commande } = await ar48213(depot);
      const colisId = commande.colis[0]!.id;
      expect(commande).toEqual({
        ...saisie,
        id: commande.id,
        archiveLe: null,
        colis: [{ ...saisie.colis[0], id: colisId, cle: colisId }],
        articles: saisie.articles.map((a, i) => ({ ...a, id: commande.articles[i]!.id, colis: colisId })),
      });
      expect(await depot.lireCommande(commande.id)).toEqual(commande);
      expect(await depot.listerCommandes({ archives: false })).toEqual([commande]);
    });

    it("modifie une commande : ligne retirée, ligne et colis ajoutés, dans l'ordre", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      const { commande } = await ar48213(depot);
      const modifiee = await depot.enregistrerCommande({
        ...commande,
        numero: "AR-48213-B",
        colis: [
          ...commande.colis,
          { ...commande.colis[0]!, id: null, cle: "nouveau", numeroSuivi: "48291077" },
        ],
        articles: [
          { ...commande.articles[0]!, quantite: 2 },
          {
            ...commande.articles[1]!,
            id: null,
            colis: "nouveau",
            designation: "Chaussettes",
            reference: null,
          },
        ],
      });
      expect(modifiee.numero).toBe("AR-48213-B");
      expect(modifiee.articles.map((a) => `${a.designation} x${a.quantite}`)).toEqual([
        "Veste coupe-vent de trail x2",
        "Chaussettes x1",
      ]);
      expect(modifiee.colis.map((c) => c.numeroSuivi)).toEqual(["6A12345678901", "48291077"]);
      expect(modifiee.articles[1]!.colis).toBe(modifiee.colis[1]!.id);
      expect(await depot.lireCommande(commande.id)).toEqual(modifiee);
    });

    it("refuse une commande sans article, sans rien enregistrer", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      const { saisie } = await ar48213(depot);
      await expect(depot.enregistrerCommande({ ...saisie, articles: [] })).rejects.toThrow();
      expect(await depot.listerCommandes({ archives: false })).toHaveLength(1);
    });

    it("coche un colis reçu, corrige la date ; coche et décoche un article ; « Je garde tout »", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      const { commande } = await ar48213(depot);
      await depot.marquerColisRecu(commande.colis[0]!.id, lireDate("2026-12-05"));
      let relue = (await depot.lireCommande(commande.id))!;
      expect(relue.colis[0]!.dateReception).toBe("2026-12-05");
      expect(relue.articles.map((a) => [a.statut, a.dateReception])).toEqual([
        ["recu", "2026-12-05"],
        ["recu", "2026-12-05"],
      ]);
      await depot.marquerColisRecu(commande.colis[0]!.id, lireDate("2026-12-04"));
      await depot.marquerArticle(commande.articles[1]!.id, "attendu", null);
      relue = (await depot.lireCommande(commande.id))!;
      expect(relue.articles.map((a) => [a.statut, a.dateReception])).toEqual([
        ["recu", "2026-12-04"],
        ["attendu", null],
      ]);
      await depot.garderTout(commande.id);
      relue = (await depot.lireCommande(commande.id))!;
      expect(relue.articles.map((a) => [a.statut, a.dateReception])).toEqual([
        ["conserve", "2026-12-04"],
        ["attendu", null],
      ]);
    });

    it("archive et réactive une commande ; la supprime avec ses colis et articles", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      const { commande } = await ar48213(depot);
      await depot.archiverCommande(commande.id, true);
      expect(await depot.listerCommandes({ archives: false })).toEqual([]);
      expect((await depot.listerCommandes({ archives: true }))[0]?.archiveLe).not.toBeNull();
      await depot.archiverCommande(commande.id, false);
      expect(await depot.listerCommandes({ archives: true })).toEqual([]);
      await depot.supprimerCommande(commande.id);
      expect(await depot.lireCommande(commande.id)).toBeNull();
      expect(await depot.listerCommandes({ archives: false })).toEqual([]);
    });

    it("refuse de supprimer un vendeur ou un transporteur utilisé par une commande (H12)", async () => {
      const { depot, email, motDePasse } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      const { site, colissimo, commande } = await ar48213(depot);
      await expect(depot.supprimerVendeur(site.id)).rejects.toBeInstanceOf(ErreurVendeurUtilise);
      await expect(depot.supprimerTransporteur(colissimo.id)).rejects.toBeInstanceOf(
        ErreurTransporteurUtilise,
      );
      await depot.supprimerCommande(commande.id);
      await depot.supprimerTransporteur(colissimo.id);
      await depot.supprimerVendeur(site.id);
      expect(await depot.lireVendeur(site.id)).toBeNull();
    });

    it("ne montre à un compte que ses propres commandes", async () => {
      const { depot, email, motDePasse, autre } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      const { commande } = await ar48213(depot);
      await depot.seDeconnecter();
      await depot.seConnecter(autre.email, autre.motDePasse);
      expect(await depot.listerCommandes({ archives: false })).toEqual([]);
      expect(await depot.lireCommande(commande.id)).toBeNull();
    });

    it("ne montre à un compte que ses propres vendeurs et transporteurs", async () => {
      const { depot, email, motDePasse, autre } = await fabrique();
      await depot.seConnecter(email, motDePasse);
      const v = await depot.enregistrerVendeur(vendeur({ nom: "Altitude Running" }));
      const t = await depot.enregistrerTransporteur(transporteur("Colissimo"));
      await depot.seDeconnecter();
      await depot.seConnecter(autre.email, autre.motDePasse);
      expect(await depot.listerVendeurs({ archives: false })).toEqual([]);
      expect(await depot.lireVendeur(v.id)).toBeNull();
      expect(await depot.listerTransporteurs({ archives: false })).toEqual([]);
      expect(await depot.lireTransporteur(t.id)).toBeNull();
    });
  });
}
