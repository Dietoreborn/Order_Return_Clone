export type TonStatut = "attente" | "partiel" | "recu" | "conserve" | "a-retourner" | "archive" | "annule";

const tons: Record<TonStatut, string> = {
  attente: "bg-muted text-foreground",
  partiel: "bg-info text-info-foreground",
  recu: "bg-success text-success-foreground",
  conserve: "bg-urgency-none text-urgency-none-foreground",
  "a-retourner": "bg-warning text-warning-foreground",
  archive: "bg-muted text-muted-foreground",
  annule: "bg-muted text-muted-foreground",
};

/** data-composant « badge-statut » : statut d'une commande, d'un article ou d'un retour. */
export function BadgeStatut({ ton, libelle }: { ton: TonStatut; libelle: string }) {
  return (
    <span
      className={`px-2.5 py-1 rounded-full ${tons[ton]} text-caption font-semibold shrink-0`}
      data-composant="badge-statut"
      data-variante={ton}
    >
      {libelle}
    </span>
  );
}
