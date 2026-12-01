// Requêtes partagées par les écrans des commandes : vendeurs et transporteurs (actifs et archivés, une commande
// ancienne peut en désigner un archivé), seuils de rappel des réglages.
import { useQuery } from "@tanstack/react-query";
import { cles, useDepot } from "@/app/depot-contexte";
import type { Transporteur, Vendeur } from "@/donnees/depot";

export function useVendeursParId() {
  const depot = useDepot();
  const actifs = useQuery({
    queryKey: [...cles.vendeurs, false],
    queryFn: () => depot.listerVendeurs({ archives: false }),
  });
  const archives = useQuery({
    queryKey: [...cles.vendeurs, true],
    queryFn: () => depot.listerVendeurs({ archives: true }),
  });
  const donnees =
    actifs.data && archives.data
      ? new Map<string, Vendeur>([...actifs.data, ...archives.data].map((v) => [v.id, v]))
      : undefined;
  return {
    donnees,
    actifs: actifs.data ?? [],
    enCours: actifs.isPending || archives.isPending,
    erreur: actifs.isError || archives.isError,
    reessayer: () => void Promise.all([actifs.refetch(), archives.refetch()]),
  };
}

export function useTransporteursParId() {
  const depot = useDepot();
  const actifs = useQuery({
    queryKey: [...cles.transporteurs, false],
    queryFn: () => depot.listerTransporteurs({ archives: false }),
  });
  const archives = useQuery({
    queryKey: [...cles.transporteurs, true],
    queryFn: () => depot.listerTransporteurs({ archives: true }),
  });
  const donnees =
    actifs.data && archives.data
      ? new Map<string, Transporteur>([...actifs.data, ...archives.data].map((t) => [t.id, t]))
      : undefined;
  return {
    donnees,
    actifs: actifs.data ?? [],
    enCours: actifs.isPending || archives.isPending,
    erreur: actifs.isError || archives.isError,
    reessayer: () => void Promise.all([actifs.refetch(), archives.refetch()]),
  };
}

export function useReglages() {
  const depot = useDepot();
  return useQuery({ queryKey: cles.reglages, queryFn: () => depot.lireReglages() });
}

/** Toutes les commandes, archivées comprises, avec leurs retours (D3 du lot 3). */
export function useToutesLesCommandes() {
  const depot = useDepot();
  const actives = useQuery({
    queryKey: [...cles.commandes, false],
    queryFn: () => depot.listerCommandes({ archives: false }),
  });
  const archivees = useQuery({
    queryKey: [...cles.commandes, true],
    queryFn: () => depot.listerCommandes({ archives: true }),
  });
  return {
    donnees: actives.data && archivees.data ? [...actives.data, ...archivees.data] : undefined,
    enCours: actives.isPending || archivees.isPending,
    erreur: actives.isError || archivees.isError,
    reessayer: () => void Promise.all([actives.refetch(), archivees.refetch()]),
  };
}

/** Ce que l'écran « À traiter » et la pastille de son onglet lisent : commandes en cours, référentiels, réglages. */
export function useDonneesATraiter() {
  const depot = useDepot();
  const commandes = useQuery({
    queryKey: [...cles.commandes, false],
    queryFn: () => depot.listerCommandes({ archives: false }),
  });
  const vendeurs = useVendeursParId();
  const transporteurs = useTransporteursParId();
  const reglages = useReglages();
  const donnees =
    commandes.data && vendeurs.donnees && transporteurs.donnees && reglages.data
      ? {
          commandes: commandes.data,
          vendeurs: vendeurs.donnees,
          transporteurs: transporteurs.donnees,
          reglages: reglages.data,
        }
      : undefined;
  const erreur = commandes.isError || vendeurs.erreur || transporteurs.erreur || reglages.isError;
  return {
    donnees,
    enCours: !donnees && !erreur,
    erreur,
    reessayer: () => {
      void commandes.refetch();
      vendeurs.reessayer();
      transporteurs.reessayer();
      void reglages.refetch();
    },
  };
}
