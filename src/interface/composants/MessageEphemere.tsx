/** data-composant « message-ephemere » : confirmation brève, avec une action d'annulation facultative. */
export function MessageEphemere({
  texte,
  action,
}: {
  texte: string;
  action?: { libelle: string; surClic: () => void };
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-lg bg-foreground text-background px-4 py-2.5 flex items-center justify-between gap-3 shadow-sheet"
      data-composant="message-ephemere"
      data-variante="annuler"
    >
      <span className="text-footnote font-medium">{texte}</span>
      {action && (
        <button
          type="button"
          onClick={action.surClic}
          className="min-h-11 px-2 text-footnote font-bold underline shrink-0"
        >
          {action.libelle}
        </button>
      )}
    </div>
  );
}
