import { describe, expect, it } from "vitest";
import { formulaireTransporteurVide, schemaTransporteur } from "@/schemas/transporteur";
import { formulaireVendeurVide, schemaVendeur, type FormulaireVendeur } from "@/schemas/vendeur";
import { ErreurIdentifiants, type DepotDonnees } from "./depot";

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
