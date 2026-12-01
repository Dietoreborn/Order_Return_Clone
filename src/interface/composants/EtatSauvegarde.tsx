import type { DerniereSauvegarde } from "@/donnees/depot";
import { Bandeau } from "./Bandeau";
import { resumerSauvegarde } from "./etat-sauvegarde";

/** « Dernière sauvegarde : aujourd'hui à 04:17 », et un bandeau au-delà de 48 heures (plan, section 2.7). */
export function EtatSauvegarde({
  derniere,
  maintenant,
}: {
  derniere: DerniereSauvegarde | null;
  maintenant: number;
}) {
  const { texte, enRetard } = resumerSauvegarde(derniere, maintenant);
  return (
    <section aria-label="Sauvegarde" className="space-y-2">
      {enRetard && <Bandeau variante="attention" titre="Sauvegarde en retard" />}
      <p className="text-footnote text-muted-foreground tabular-nums">{texte}</p>
    </section>
  );
}
