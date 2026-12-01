/** data-composant « en-tete-de-feuille » : formulaire en feuille plein écran (Annuler · titre · Enregistrer). */
export function EnTeteDeFeuille({
  titre,
  surAnnuler,
  enregistrer,
}: {
  titre: string;
  surAnnuler: () => void;
  enregistrer?: { formulaire?: string; desactive?: boolean; chargement?: boolean };
}) {
  return (
    <header
      className="sticky top-0 z-10 px-2 pt-2 pb-2 bg-popover border-b border-border grid grid-cols-[1fr_auto_1fr] items-center gap-2"
      data-composant="en-tete-de-feuille"
      data-variante="actif"
    >
      <div>
        <button type="button" onClick={surAnnuler} className="min-h-11 px-2 text-body text-primary">
          Annuler
        </button>
      </div>
      <h1 className="text-body font-semibold text-popover-foreground text-center truncate">{titre}</h1>
      <div className="flex justify-end">
        {enregistrer && (
          <button
            type="submit"
            form={enregistrer.formulaire}
            disabled={enregistrer.desactive || enregistrer.chargement}
            aria-busy={enregistrer.chargement || undefined}
            className="min-h-11 px-2 text-body font-semibold text-primary disabled:text-muted-foreground"
          >
            Enregistrer
          </button>
        )}
      </div>
    </header>
  );
}
