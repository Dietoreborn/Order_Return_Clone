// Le jeu de démonstration chargé directement dans un dépôt (tests unitaires des écrans, sans navigateur). Même
// contenu et même ordre que chargerDemonstration puis chargerCommandesDemonstration, qui le chargent dans la page.
import type { DepotDonnees } from "../src/donnees/depot";
import { formulaireRetourVide, schemaRetour } from "../src/schemas/retour";
import {
  commandesDemonstration,
  retoursDemonstration,
  transporteursDemonstration,
  vendeursDemonstration,
} from "./donnees-demonstration";

export async function chargerDemonstrationDans(depot: DepotDonnees): Promise<Record<string, string>> {
  const ids: Record<string, string> = {};
  for (const t of transporteursDemonstration)
    ids[`transporteur:${t.nom}`] = (await depot.enregistrerTransporteur(t)).id;
  for (const v of vendeursDemonstration) {
    const habituel = v.transporteurHabituelId
      ? (ids[`transporteur:${v.transporteurHabituelId}`] ?? null)
      : null;
    ids[v.nom] = (await depot.enregistrerVendeur({ ...v, transporteurHabituelId: habituel })).id;
  }
  await depot.enregistrerReglages({ codePostal: "69003" });
  for (const c of commandesDemonstration) {
    const enregistree = await depot.enregistrerCommande({
      ...c,
      siteId: ids[c.siteId]!,
      vendeurId: ids[c.vendeurId]!,
      colis: c.colis.map((k) => ({
        ...k,
        transporteurId: k.transporteurId ? (ids[`transporteur:${k.transporteurId}`] ?? null) : null,
      })),
    });
    ids[c.numero ?? enregistree.id] = enregistree.id;
  }
  for (const r of retoursDemonstration) {
    const c = (await depot.lireCommande(ids[r.commande]!))!;
    const article = c.articles[r.article]!;
    const base = schemaRetour({ [article.id]: 1 }).parse(
      formulaireRetourVide(c.id, [{ articleId: article.id, selectionne: true, quantite: "1" }]),
    );
    const valeurs: Record<string, unknown> = { ...r.valeurs };
    if (typeof valeurs.transporteurId === "string")
      valeurs.transporteurId = ids[`transporteur:${valeurs.transporteurId}`] ?? null;
    ids[`retour:${r.commande}`] = (await depot.enregistrerRetour({ ...base, ...valeurs })).id;
  }
  await depot.archiverCommande(ids["AR-47390"]!, true);
  return ids;
}
