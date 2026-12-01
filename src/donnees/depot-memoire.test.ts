import { DepotMemoire } from "./depot-memoire";
import { executerContratDepot } from "./contrat-depot";

const email = "moi@exemple.fr";
const motDePasse = "mot-de-passe-de-test";
const autre = { email: "autre@exemple.fr", motDePasse: "autre-mot-de-passe" };

executerContratDepot("mémoire", async () => ({
  depot: new DepotMemoire({ comptes: [{ email, motDePasse }, autre] }),
  email,
  motDePasse,
  autre,
}));
