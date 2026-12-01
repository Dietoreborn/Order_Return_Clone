import type { Urgence } from "@/domaine/echeances";
import { stylesUrgence } from "./PuceEcheance";

const SEGMENTS = 4;

/** data-composant « jalon-segmente » : part du délai écoulée en quatre segments, repère de report, échéance. */
export function JalonSegmente({
  urgence,
  progression,
  report,
  texte,
}: {
  urgence: Urgence;
  /** De 0 à 1. */
  progression: number;
  report: boolean;
  /** Légende sous les segments (le report, par exemple) ; aucune si null. */
  texte: string | null;
}) {
  const remplis = Math.min(SEGMENTS, Math.max(0, Math.round(progression * SEGMENTS)));
  const barre = stylesUrgence[urgence].barre;
  return (
    <div className="space-y-1.5" data-composant="jalon-segmente" data-variante={`${remplis}-sur-${SEGMENTS}`}>
      <div
        role="img"
        aria-label={`Délai écoulé : ${remplis} sur ${SEGMENTS}${report ? ", reporté" : ""}`}
        className="flex items-center gap-1"
      >
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < remplis ? barre : "bg-border"}`} />
        ))}
        {report && (
          <span
            className="h-3.5 w-0.5 rounded-full bg-foreground shrink-0"
            title="Report week-end ou jour férié"
          />
        )}
        <span className={`h-4 w-1 rounded-full ${barre} shrink-0`} />
      </div>
      {texte && <p className="text-caption text-muted-foreground tabular-nums">{texte}</p>}
    </div>
  );
}
