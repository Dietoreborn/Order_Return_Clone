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
