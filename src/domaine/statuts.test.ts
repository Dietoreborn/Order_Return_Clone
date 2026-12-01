import { describe, expect, it } from "vitest";
import { article, commande, d, recu, retour } from "./fabriques.test-utils";
import { etatArticle, statutCommande } from "./statuts";

describe("statutCommande", () => {
  it("T10 : reçue, avec la date de réception finale, malgré un article annulé", () =>
    expect(
      statutCommande(commande({ articles: [recu("a", "2026-12-02"), article("b", { statut: "annule" })] })),
    ).toEqual({ statut: "recue", receptionFinale: "2026-12-02" }));
  it("compte un article conservé comme reçu", () =>
    expect(
      statutCommande(
        commande({ articles: [recu("a", "2026-12-02", { statut: "conserve" }), recu("b", "2026-12-04")] }),
      ),
    ).toEqual({ statut: "recue", receptionFinale: "2026-12-04" }));
  it("T27 : annulée quand tous les articles le sont", () =>
    expect(statutCommande(commande({ articles: [article("a", { statut: "annule" })] }))).toEqual({
      statut: "annulee",
      receptionFinale: null,
    }));
  it("T28 : en attente, puis partiellement reçue", () => {
    expect(statutCommande(commande({ articles: [article("a"), article("b")] })).statut).toBe("en_attente");
    expect(statutCommande(commande({ articles: [recu("a", "2026-12-02"), article("b")] }))).toEqual({
      statut: "partiellement_recue",
      receptionFinale: null,
    });
  });
  it("T28 : l'archivage l'emporte", () =>
    expect(
      statutCommande(
        commande({ archiveLe: "2026-12-10T10:00:00Z", articles: [article("a", { statut: "annule" })] }),
      ).statut,
    ).toBe("archivee"));
  it("une commande sans article est en attente", () =>
    expect(statutCommande(commande())).toEqual({ statut: "en_attente", receptionFinale: null }));
});

describe("etatArticle", () => {
  const a = recu("a", "2026-12-05");
  it("reprend le statut de l'article hors de tout retour", () => {
    expect(etatArticle(a, commande({ articles: [a] }))).toBe("recu");
    expect(etatArticle(article("b"), commande())).toBe("attendu");
  });
  it("est « à retourner » dans un retour non envoyé, puis « retourné »", () => {
    const ligne = [{ articleId: "a", quantite: 1 }];
    expect(etatArticle(a, commande({ articles: [a], retours: [retour("r", { articles: ligne })] }))).toBe(
      "a_retourner",
    );
    expect(
      etatArticle(
        a,
        commande({ articles: [a], retours: [retour("r", { articles: ligne, envoyeLe: d("2026-12-08") })] }),
      ),
    ).toBe("retourne");
  });
  it("ignore un retour archivé", () =>
    expect(
      etatArticle(
        a,
        commande({
          articles: [a],
          retours: [
            retour("r", { articles: [{ articleId: "a", quantite: 1 }], archiveLe: "2026-12-09T08:00:00Z" }),
          ],
        }),
      ),
    ).toBe("recu"));
});
