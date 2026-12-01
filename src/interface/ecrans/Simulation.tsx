import { useState } from "react";
import { aujourdhuiAParis, lireDate } from "@/domaine/dates";
import { Bandeau } from "@/interface/composants/Bandeau";
import { Champ } from "@/interface/composants/Champ";
import { EnTeteCompact } from "@/interface/composants/EnTeteCompact";
import { ErreurDeChargement } from "@/interface/composants/ErreurDeChargement";
import { Squelette } from "@/interface/composants/Squelette";
import { ContenuATraiter } from "./ATraiter";
import { vueATraiter } from "./libelles-a-traiter";
import { useDonneesATraiter } from "./requetes";

/**
 * Écran « Simulation » (simulation.html, D5) : « À traiter » à une date fictive, en lecture seule, sans rien
 * enregistrer. Les notifications qui partiraient ce jour-là arriveront avec le lot 7.
 */
export function Simulation() {
  const { donnees, enCours, erreur, reessayer } = useDonneesATraiter();
  const [saisie, setSaisie] = useState<string>(aujourdhuiAParis(new Date()));
  const date = /^\d{4}-\d{2}-\d{2}$/.test(saisie) ? lireDate(saisie) : null;
  return (
    <>
      <EnTeteCompact retour={{ libelle: "Plus", vers: "/plus" }} titre="Simulation" />
      <div className="px-4 py-3 space-y-4">
        <div className="rounded-lg bg-card p-4 space-y-2">
          <Champ
            id="dateFictive"
            libelle="Date fictive"
            aide="« À traiter » tel qu'il serait ce jour-là. Rien n'est enregistré."
            type="date"
            value={saisie}
            erreur={date ? undefined : "Choisissez une date."}
            onChange={(e) => setSaisie(e.target.value)}
          />
        </div>
        {enCours && <Squelette lignes={4} />}
        {erreur && (
          <ErreurDeChargement titre="Impossible de charger la simulation" surReessayer={reessayer} />
        )}
        {donnees && date && (
          <>
            <Bandeau variante="information" titre="Simulation : lecture seule" />
            <ContenuATraiter vue={vueATraiter({ ...donnees, aujourdhui: date })} lectureSeule />
          </>
        )}
      </div>
    </>
  );
}
