import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Outlet,
  redirect,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { Inbox, MoreHorizontal, Package, PlusCircle, RotateCcw } from "lucide-react";
import { useState } from "react";
import type { DepotDonnees, Session } from "@/donnees/depot";
import { BarreDOnglets } from "@/interface/composants/BarreDOnglets";
import { FournisseurNavigation } from "@/interface/composants/Lien";
import { FeuilleAjouter } from "@/interface/ecrans/Ajouter";
import { ATraiter, useCompteurATraiter } from "@/interface/ecrans/ATraiter";
import { Commande } from "@/interface/ecrans/Commande";
import { CommandeFormulaire } from "@/interface/ecrans/CommandeFormulaire";
import { Commandes } from "@/interface/ecrans/Commandes";
import { Connexion } from "@/interface/ecrans/Connexion";
import { PageIntrouvable } from "@/interface/ecrans/PageIntrouvable";
import { Plus } from "@/interface/ecrans/Plus";
import { Reglages } from "@/interface/ecrans/Reglages";
import { Retour } from "@/interface/ecrans/Retour";
import { RetourFormulaire } from "@/interface/ecrans/RetourFormulaire";
import { Retours } from "@/interface/ecrans/Retours";
import { Simulation } from "@/interface/ecrans/Simulation";
import { TransporteurFormulaire } from "@/interface/ecrans/TransporteurFormulaire";
import { Transporteurs } from "@/interface/ecrans/Transporteurs";
import { Vendeur } from "@/interface/ecrans/Vendeur";
import { VendeurFormulaire } from "@/interface/ecrans/VendeurFormulaire";
import { Vendeurs } from "@/interface/ecrans/Vendeurs";
import { cles } from "./depot-contexte";
import { HorsConnexion } from "./HorsConnexion";
import { MiseAJour } from "./MiseAJour";

export interface ContexteRouteur {
  depot: DepotDonnees;
  queryClient: QueryClient;
}

function lireSession({ depot, queryClient }: ContexteRouteur): Promise<Session | null> {
  return queryClient.ensureQueryData({ queryKey: cles.session, queryFn: () => depot.sessionCourante() });
}

/** Enveloppe : colonne de 720 px au plus (Q2), bandeaux de mise à jour et de réseau, liens internes sans rechargement. */
function Enveloppe() {
  const routeur = useRouter();
  return (
    <FournisseurNavigation naviguer={(vers) => void routeur.navigate({ href: vers })}>
      <div className="min-h-dvh max-w-180 mx-auto flex flex-col">
        <MiseAJour />
        <HorsConnexion />
        <Outlet />
      </div>
    </FournisseurNavigation>
  );
}

/** Écrans principaux et secondaires : la barre d'onglets en bas, avec la pastille de « À traiter ». */
function MiseEnPageOnglets() {
  const chemin = useRouterState({ select: (etat) => etat.location.pathname });
  const dansPlus = ["/plus", "/vendeurs", "/transporteurs", "/reglages", "/simulation"].some((p) =>
    chemin.startsWith(p),
  );
  const [ajouter, setAjouter] = useState(false);
  const compteur = useCompteurATraiter();
  return (
    <>
      <main className="flex-1">
        <Outlet />
      </main>
      <div className="sticky bottom-0">
        <BarreDOnglets
          onglets={[
            { libelle: "À traiter", icone: Inbox, vers: "/", courant: chemin === "/", pastille: compteur },
            {
              libelle: "Commandes",
              icone: Package,
              vers: "/commandes",
              courant: chemin.startsWith("/commandes"),
            },
            { libelle: "Ajouter", icone: PlusCircle, vers: "/ajouter", surClic: () => setAjouter(true) },
            {
              libelle: "Retours",
              icone: RotateCcw,
              vers: "/retours",
              courant: chemin.startsWith("/retours"),
            },
            { libelle: "Plus", icone: MoreHorizontal, vers: "/plus", courant: dansPlus },
          ]}
        />
      </div>
      <FeuilleAjouter ouverte={ajouter} surFermer={() => setAjouter(false)} />
    </>
  );
}

const racine = createRootRouteWithContext<ContexteRouteur>()({
  component: Enveloppe,
  notFoundComponent: PageIntrouvable,
});

const connexion = createRoute({
  getParentRoute: () => racine,
  path: "/connexion",
  beforeLoad: async ({ context }) => {
    if (await lireSession(context)) throw redirect({ to: "/" });
  },
  component: () => (
    <main className="flex-1">
      <Connexion />
    </main>
  ),
});

/** Tout ce qui suit exige une session. */
const connecte = createRoute({
  getParentRoute: () => racine,
  id: "connecte",
  beforeLoad: async ({ context }) => {
    if (!(await lireSession(context))) throw redirect({ to: "/connexion" });
  },
});

const avecOnglets = createRoute({
  getParentRoute: () => connecte,
  id: "onglets",
  component: MiseEnPageOnglets,
});

/** Formulaires : feuille plein écran, sans barre d'onglets (plan, 7.2). */
const enFeuille = createRoute({
  getParentRoute: () => connecte,
  id: "feuille",
  component: () => (
    <main className="flex-1 pb-6">
      <Outlet />
    </main>
  ),
});

const aTraiter = createRoute({ getParentRoute: () => avecOnglets, path: "/", component: ATraiter });
const plus = createRoute({ getParentRoute: () => avecOnglets, path: "/plus", component: Plus });
const reglages = createRoute({ getParentRoute: () => avecOnglets, path: "/reglages", component: Reglages });
const simulation = createRoute({
  getParentRoute: () => avecOnglets,
  path: "/simulation",
  component: Simulation,
});
const retours = createRoute({ getParentRoute: () => avecOnglets, path: "/retours", component: Retours });
const retour = createRoute({
  getParentRoute: () => avecOnglets,
  path: "/retours/$retourId",
  component: function EcranRetour() {
    const { retourId } = retour.useParams();
    return <Retour key={retourId} id={retourId} />;
  },
});
const commandes = createRoute({
  getParentRoute: () => avecOnglets,
  path: "/commandes",
  component: Commandes,
});
const commande = createRoute({
  getParentRoute: () => avecOnglets,
  path: "/commandes/$commandeId",
  component: function EcranCommande() {
    const { commandeId } = commande.useParams();
    return <Commande key={commandeId} id={commandeId} />;
  },
});
const vendeurs = createRoute({ getParentRoute: () => avecOnglets, path: "/vendeurs", component: Vendeurs });
const vendeur = createRoute({
  getParentRoute: () => avecOnglets,
  path: "/vendeurs/$vendeurId",
  component: function EcranVendeur() {
    const { vendeurId } = vendeur.useParams();
    return <Vendeur key={vendeurId} id={vendeurId} />;
  },
});
const vendeurNouveau = createRoute({
  getParentRoute: () => enFeuille,
  path: "/vendeurs/nouveau",
  component: () => <VendeurFormulaire />,
});
const vendeurModifier = createRoute({
  getParentRoute: () => enFeuille,
  path: "/vendeurs/$vendeurId/modifier",
  component: function EcranVendeurModifier() {
    const { vendeurId } = vendeurModifier.useParams();
    return <VendeurFormulaire key={vendeurId} id={vendeurId} />;
  },
});

const commandeNouvelle = createRoute({
  getParentRoute: () => enFeuille,
  path: "/commandes/nouvelle",
  component: () => <CommandeFormulaire />,
});
const commandeModifier = createRoute({
  getParentRoute: () => enFeuille,
  path: "/commandes/$commandeId/modifier",
  component: function EcranCommandeModifier() {
    const { commandeId } = commandeModifier.useParams();
    return <CommandeFormulaire key={commandeId} id={commandeId} />;
  },
});

const retourNouveau = createRoute({
  getParentRoute: () => enFeuille,
  path: "/retours/nouveau",
  validateSearch: (s: Record<string, unknown>): { commande?: string; article?: string } => ({
    ...(typeof s.commande === "string" ? { commande: s.commande } : {}),
    ...(typeof s.article === "string" ? { article: s.article } : {}),
  }),
  component: function EcranRetourNouveau() {
    const { commande, article } = retourNouveau.useSearch();
    return <RetourFormulaire key={commande ?? "choix"} commandeId={commande} articleId={article} />;
  },
});
const retourModifier = createRoute({
  getParentRoute: () => enFeuille,
  path: "/retours/$retourId/modifier",
  component: function EcranRetourModifier() {
    const { retourId } = retourModifier.useParams();
    return <RetourFormulaire key={retourId} id={retourId} />;
  },
});

const transporteurs = createRoute({
  getParentRoute: () => avecOnglets,
  path: "/transporteurs",
  component: Transporteurs,
});
const transporteurNouveau = createRoute({
  getParentRoute: () => enFeuille,
  path: "/transporteurs/nouveau",
  component: () => <TransporteurFormulaire />,
});
const transporteurModifier = createRoute({
  getParentRoute: () => enFeuille,
  path: "/transporteurs/$transporteurId/modifier",
  component: function EcranTransporteurModifier() {
    const { transporteurId } = transporteurModifier.useParams();
    return <TransporteurFormulaire key={transporteurId} id={transporteurId} />;
  },
});

export function creerRouteur(contexte: ContexteRouteur) {
  return createRouter({
    routeTree: racine.addChildren([
      connexion,
      connecte.addChildren([
        avecOnglets.addChildren([
          aTraiter,
          plus,
          reglages,
          simulation,
          retours,
          retour,
          commandes,
          commande,
          vendeurs,
          vendeur,
          transporteurs,
        ]),
        enFeuille.addChildren([
          commandeNouvelle,
          commandeModifier,
          retourNouveau,
          retourModifier,
          vendeurNouveau,
          vendeurModifier,
          transporteurNouveau,
          transporteurModifier,
        ]),
      ]),
    ]),
    context: contexte,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof creerRouteur>;
  }
}
