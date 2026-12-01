import { Copy, ExternalLink, QrCode } from "lucide-react";
import type { ReactNode } from "react";
import { Bouton } from "./Bouton";
import { Icone } from "./Icone";

const lienSecondaire =
  "min-h-11 px-3 rounded-full bg-secondary text-primary text-footnote font-semibold inline-flex items-center justify-center gap-1.5";

/** data-composant « carte-de-colis » : transporteur et numéro, état, « Marquer reçu », suivi et code de retrait. */
export function CarteDeColis({
  titre,
  numero,
  lignes,
  recu,
  surMarquerRecu,
  lienSuivi,
  lienRetrait,
  libelleRetrait = "Code de retrait",
  variante,
  children,
}: {
  titre: string;
  numero: string | null;
  lignes: string[];
  recu: boolean;
  surMarquerRecu?: () => void;
  lienSuivi: string | null;
  lienRetrait: string | null;
  /** « Étiquette de retour » pour un colis retour. */
  libelleRetrait?: string;
  /** « sans-suivi » sur « À traiter » ; sinon d'après la réception. */
  variante?: "sans-suivi";
  children?: ReactNode;
}) {
  const liens = [lienSuivi, lienRetrait].filter(Boolean).length;
  return (
    <article
      className="rounded-lg bg-card p-4 space-y-3"
      data-composant="carte-de-colis"
      data-variante={variante ?? (recu ? "recu" : "attendu")}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <p className="text-body font-semibold text-foreground">
            {titre}
            {numero && (
              <>
                {" · "}
                <span className="font-mono text-subhead break-all">{numero}</span>
              </>
            )}
          </p>
          {lignes.map((l) => (
            <p key={l} className="text-footnote text-muted-foreground tabular-nums">
              {l}
            </p>
          ))}
        </div>
        {numero && (
          <button
            type="button"
            aria-label="Copier le numéro de suivi"
            onClick={() => void navigator.clipboard?.writeText(numero).catch(() => undefined)}
            className="min-h-11 min-w-11 rounded-full bg-secondary text-secondary-foreground inline-flex items-center justify-center shrink-0"
          >
            <Icone icone={Copy} className="w-4 h-4" />
          </button>
        )}
      </div>
      {(surMarquerRecu || liens > 0 || children) && (
        <div className="pt-3 border-t border-border space-y-2">
          {surMarquerRecu && !recu && (
            <Bouton variante="principal" onClick={surMarquerRecu}>
              Marquer reçu
            </Bouton>
          )}
          {children}
          {liens > 0 && (
            <div className={`grid ${liens === 2 ? "grid-cols-2" : "grid-cols-1"} gap-2`}>
              {lienSuivi && (
                <a href={lienSuivi} target="_blank" rel="noopener noreferrer" className={lienSecondaire}>
                  <span>Suivre le colis</span>
                  <Icone icone={ExternalLink} className="w-4 h-4" />
                </a>
              )}
              {lienRetrait && (
                <a href={lienRetrait} target="_blank" rel="noopener noreferrer" className={lienSecondaire}>
                  <Icone icone={QrCode} className="w-4 h-4" />
                  <span>{libelleRetrait}</span>
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
