import { AlertDialog } from "radix-ui";

/** data-composant « dialogue-de-confirmation » : confirmation d'une action lourde, qui liste ses conséquences. */
export function DialogueDeConfirmation({
  ouvert,
  titre,
  texte,
  elements = [],
  libelleConfirmer,
  libelleAnnuler = "Annuler",
  variante = "destructif",
  surConfirmer,
  surFermer,
}: {
  ouvert: boolean;
  titre: string;
  texte?: string;
  elements?: string[];
  libelleConfirmer: string;
  libelleAnnuler?: string;
  variante?: "destructif" | "principal";
  surConfirmer: () => void;
  surFermer: () => void;
}) {
  return (
    <AlertDialog.Root open={ouvert} onOpenChange={(o) => !o && surFermer()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 scrim-surface" />
        <AlertDialog.Content
          className="fixed inset-x-4 top-1/2 -translate-y-1/2 mx-auto max-w-120 rounded-xl bg-popover border border-border p-4 space-y-3 shadow-sheet"
          data-composant="dialogue-de-confirmation"
          data-variante={variante === "destructif" ? "suppression" : "confirmation"}
        >
          <div className="space-y-1">
            <AlertDialog.Title className="text-headline font-bold text-popover-foreground">
              {titre}
            </AlertDialog.Title>
            <AlertDialog.Description className="text-footnote text-muted-foreground">
              {texte ?? ""}
            </AlertDialog.Description>
            {elements.length > 0 && (
              <ul className="list-disc pl-5 text-footnote text-popover-foreground space-y-0.5">
                {elements.map((e, i) => (
                  <li key={`${i}-${e}`}>{e}</li>
                ))}
              </ul>
            )}
          </div>
          <div className="space-y-2 pt-1">
            <AlertDialog.Action
              onClick={surConfirmer}
              className={`w-full min-h-11 rounded-full text-subhead font-semibold ${
                variante === "destructif"
                  ? "bg-destructive text-destructive-foreground"
                  : "bg-primary text-primary-foreground"
              }`}
            >
              {libelleConfirmer}
            </AlertDialog.Action>
            <AlertDialog.Cancel className="w-full min-h-11 rounded-full bg-secondary text-secondary-foreground text-subhead font-semibold">
              {libelleAnnuler}
            </AlertDialog.Cancel>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
