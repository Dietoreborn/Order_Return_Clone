import { Calendar, CalendarClock, CircleMinus, Clock, TriangleAlert, type LucideIcon } from "lucide-react";
import type { Urgence } from "@/domaine/echeances";
import { Icone } from "./Icone";

export const stylesUrgence: Record<Urgence, { classes: string; icone: LucideIcon; barre: string }> = {
  en_retard: {
    classes: "bg-urgency-overdue text-urgency-overdue-foreground",
    icone: TriangleAlert,
    barre: "bg-urgency-overdue",
  },
  urgent: {
    classes: "bg-urgency-urgent text-urgency-urgent-foreground",
    icone: Clock,
    barre: "bg-urgency-urgent",
  },
  bientot: {
    classes: "bg-urgency-soon text-urgency-soon-foreground",
    icone: Calendar,
    barre: "bg-urgency-soon",
  },
  plus_tard: {
    classes: "bg-urgency-later text-urgency-later-foreground",
    icone: CalendarClock,
    barre: "bg-urgency-later",
  },
  sans_echeance: {
    classes: "bg-urgency-none text-urgency-none-foreground",
    icone: CircleMinus,
    barre: "bg-urgency-none",
  },
};

/** data-composant « puce-echeance » : urgence = couleur + libellé + icône, toujours ensemble. */
export function PuceEcheance({ urgence, texte }: { urgence: Urgence; texte: string }) {
  const style = stylesUrgence[urgence];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${style.classes} text-caption font-semibold tabular-nums`}
      data-composant="puce-echeance"
      data-variante={urgence}
    >
      <Icone icone={style.icone} className="w-3.5 h-3.5 shrink-0" />
      <span>{texte}</span>
    </span>
  );
}
