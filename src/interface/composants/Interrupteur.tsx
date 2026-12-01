import { Switch } from "radix-ui";
import { useId } from "react";

/** data-composant « interrupteur » : réglage oui / non, au clic et au clavier (espace). */
export function Interrupteur({
  libelle,
  aide,
  coche,
  surChangement,
}: {
  libelle: string;
  aide?: string;
  coche: boolean;
  surChangement: (coche: boolean) => void;
}) {
  const id = useId();
  return (
    <div
      className="min-h-11 flex items-center justify-between gap-3"
      data-composant="interrupteur"
      data-variante={coche ? "actif" : "inactif"}
    >
      <div>
        <label htmlFor={id} className="text-body text-foreground">
          {libelle}
        </label>
        {aide && <p className="text-caption text-muted-foreground">{aide}</p>}
      </div>
      <Switch.Root
        id={id}
        checked={coche}
        onCheckedChange={surChangement}
        className="w-12 h-7 shrink-0 rounded-full p-0.5 flex items-center bg-muted data-[state=checked]:bg-primary data-[state=checked]:justify-end"
      >
        <Switch.Thumb className="w-6 h-6 rounded-full bg-background shadow-sheet data-[state=checked]:bg-primary-foreground" />
      </Switch.Root>
    </div>
  );
}
