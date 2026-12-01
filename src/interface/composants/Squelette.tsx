/** data-composant « squelette » : état de chargement d'une carte ou d'une liste. */
export function Squelette({ lignes = 3 }: { lignes?: number }) {
  const largeurs = ["w-1/3", "w-3/4", "w-2/3", "w-1/2"];
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Chargement en cours"
      className="rounded-lg bg-card p-4 space-y-2.5"
      data-composant="squelette"
      data-variante="carte"
    >
      {Array.from({ length: lignes }, (_, i) => (
        <div key={i} className={`h-4 ${largeurs[i % largeurs.length]} rounded-sm bg-muted animate-pulse`} />
      ))}
    </div>
  );
}
