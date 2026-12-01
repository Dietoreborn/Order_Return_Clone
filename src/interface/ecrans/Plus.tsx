import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { CalendarSearch, ChevronRight, LogOut, Settings, Store, Truck, type LucideIcon } from "lucide-react";
import { version } from "../../../package.json";
import { cles, useDepot } from "@/app/depot-contexte";
import { EnTeteGrandTitre } from "@/interface/composants/EnTeteGrandTitre";
import { resumerSauvegarde } from "@/interface/composants/etat-sauvegarde";
import { Icone } from "@/interface/composants/Icone";
import { Lien } from "@/interface/composants/Lien";
import { ListeGroupee } from "@/interface/composants/ListeGroupee";

function LigneDeMenu({
  libelle,
  icone,
  vers,
  detail,
}: {
  libelle: string;
  icone: LucideIcon;
  vers: string;
  detail?: string | undefined;
}) {
  return (
    <Lien vers={vers} className="min-h-11 px-4 py-2.5 flex items-center justify-between gap-3">
      <span className="inline-flex items-center gap-3 text-body text-foreground">
        <Icone icone={icone} className="w-5 h-5 text-muted-foreground" />
        <span>{libelle}</span>
      </span>
      <span className="inline-flex items-center gap-1.5 text-footnote text-muted-foreground tabular-nums">
        {detail}
        <Icone icone={ChevronRight} className="w-4 h-4" />
      </span>
    </Lien>
  );
}

/** Écran « Plus » (plan, 7.2) : référentiels, réglages, simulation, compte, à propos et dernière sauvegarde. */
export function Plus() {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const naviguer = useNavigate();
  const session = useQuery({ queryKey: cles.session, queryFn: () => depot.sessionCourante() });
  const vendeurs = useQuery({
    queryKey: [...cles.vendeurs, false],
    queryFn: () => depot.listerVendeurs({ archives: false }),
  });
  const transporteurs = useQuery({
    queryKey: [...cles.transporteurs, false],
    queryFn: () => depot.listerTransporteurs({ archives: false }),
  });
  const sauvegarde = useQuery({
    queryKey: cles.derniereSauvegarde,
    queryFn: () => depot.derniereSauvegarde(),
  });
  const deconnexion = useMutation({
    mutationFn: () => depot.seDeconnecter(),
    onSuccess: async () => {
      queryClient.clear();
      await naviguer({ to: "/connexion" });
    },
  });

  return (
    <>
      <EnTeteGrandTitre titre="Plus" />
      <div className="px-4 pb-4 space-y-4">
        <ListeGroupee>
          <LigneDeMenu
            libelle="Vendeurs"
            icone={Store}
            vers="/vendeurs"
            detail={vendeurs.data && String(vendeurs.data.length)}
          />
          <LigneDeMenu
            libelle="Transporteurs"
            icone={Truck}
            vers="/transporteurs"
            detail={transporteurs.data && String(transporteurs.data.length)}
          />
          <LigneDeMenu libelle="Réglages" icone={Settings} vers="/reglages" />
          <LigneDeMenu libelle="Simulation" icone={CalendarSearch} vers="/simulation" />
        </ListeGroupee>
        <ListeGroupee>
          <div className="min-h-11 px-4 py-2.5 flex items-center justify-between gap-3 text-subhead">
            <span className="text-muted-foreground">Compte</span>
            <span className="font-medium text-foreground truncate">{session.data?.email}</span>
          </div>
          <button
            type="button"
            onClick={() => deconnexion.mutate()}
            disabled={deconnexion.isPending}
            className="w-full min-h-11 px-4 py-2.5 flex items-center gap-3 text-body font-semibold text-destructive"
          >
            <Icone icone={LogOut} className="w-5 h-5" />
            <span>Se déconnecter</span>
          </button>
        </ListeGroupee>
        <section className="rounded-lg bg-card p-4 text-footnote text-muted-foreground space-y-1">
          <p className="font-semibold text-foreground">À propos · Butoir v{version}</p>
          <p className="tabular-nums">
            {sauvegarde.isSuccess
              ? resumerSauvegarde(sauvegarde.data, sauvegarde.dataUpdatedAt).texte
              : "Dernière sauvegarde : …"}
          </p>
        </section>
      </div>
    </>
  );
}
