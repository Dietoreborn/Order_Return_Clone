import type { LucideIcon } from "lucide-react";

/** Icône Lucide au trait du design (1,75), décorative par défaut. */
export function Icone({ icone: Composant, className }: { icone: LucideIcon; className?: string }) {
  return <Composant aria-hidden="true" focusable="false" strokeWidth={1.75} className={className} />;
}
