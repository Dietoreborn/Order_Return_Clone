import { Dialog } from "radix-ui";
import type { ReactNode } from "react";

/** data-composant « feuille-bas-d-ecran » : choix rapide qui monte du bas ; Échap ou le voile la ferment. */
export function FeuilleBasDEcran({
  ouverte,
  titre,
  surFermer,
  children,
}: {
  ouverte: boolean;
  titre: string;
  surFermer: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={ouverte} onOpenChange={(o) => !o && surFermer()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 scrim-surface" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 mx-auto max-w-180 rounded-t-xl bg-popover border border-border p-4 space-y-2 shadow-sheet"
          data-composant="feuille-bas-d-ecran"
          data-variante="standard"
        >
          <div className="w-10 h-1 rounded-full bg-border mx-auto mb-2" aria-hidden="true" />
          <Dialog.Title className="text-headline font-bold text-popover-foreground">{titre}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
