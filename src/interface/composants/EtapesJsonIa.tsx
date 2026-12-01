import { Check, TriangleAlert } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Bandeau } from "./Bandeau";
import { Bouton } from "./Bouton";
import { Icone } from "./Icone";

function Numero({ n, actif = true }: { n: number; actif?: boolean }) {
  return (
    <span
      className={`w-6 h-6 rounded-full ${
        actif ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
      } text-caption font-bold inline-flex items-center justify-center shrink-0 tabular-nums`}
    >
      {n}
    </span>
  );
}

/**
 * data-composant « etapes-json-ia » : copier le prompt, le donner à son IA, coller la réponse, vérifier.
 * Rien n'est enregistré ici : la vérification pré-remplit le formulaire, que l'on relit avant « Enregistrer ».
 */
export function EtapesJsonIa({
  avantCopie,
  consigne,
  genererPrompt,
  erreurs,
  surVerifier,
}: {
  /** Champ à remplir avant de copier le prompt (l'adresse du vendeur, par exemple). */
  avantCopie?: ReactNode;
  /** Texte de l'étape 2. */
  consigne: string;
  genererPrompt: () => string;
  erreurs: string[];
  surVerifier: (reponse: string) => void;
}) {
  const id = useId();
  const [reponse, setReponse] = useState("");
  const [copie, setCopie] = useState<"non" | "faite" | { echec: string }>("non");
  const [collage, setCollage] = useState<string | null>(null);

  async function copier() {
    const prompt = genererPrompt();
    try {
      await navigator.clipboard.writeText(prompt);
      setCopie("faite");
    } catch {
      setCopie({ echec: prompt });
    }
  }
  async function coller() {
    try {
      setReponse(await navigator.clipboard.readText());
      setCollage(null);
    } catch {
      setCollage("Collage refusé par le navigateur : touchez longuement le champ, puis « Coller ».");
      document.getElementById(`${id}-reponse`)?.focus();
    }
  }

  return (
    <div className="space-y-4">
      {erreurs.length > 0 && (
        <div
          role="alert"
          className="rounded-lg bg-card border border-destructive p-3.5 space-y-1.5"
          data-composant="liste-erreurs-validation"
          data-variante="json"
        >
          <p className="text-footnote font-bold text-destructive flex items-center gap-1.5">
            <Icone icone={TriangleAlert} className="w-4 h-4" />
            <span>Erreurs dans le JSON</span>
          </p>
          <ul className="space-y-1">
            {erreurs.map((e) => (
              <li key={e} className="text-footnote text-foreground">
                {e}
              </li>
            ))}
          </ul>
        </div>
      )}
      <ol className="space-y-3" data-composant="etapes-json-ia" data-variante="4-etapes">
        <li className="rounded-lg bg-card p-4 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <Numero n={1} />
            <span className="text-subhead font-semibold text-foreground">Copier le prompt</span>
          </div>
          {avantCopie}
          {copie === "faite" ? (
            <button
              type="button"
              onClick={() => void copier()}
              className="w-full min-h-11 rounded-full bg-success text-success-foreground text-body font-semibold inline-flex items-center justify-center gap-2"
            >
              <Icone icone={Check} className="w-4 h-4" />
              <span>Prompt copié</span>
            </button>
          ) : (
            <Bouton variante="principal" onClick={() => void copier()}>
              Copier le prompt
            </Bouton>
          )}
          {typeof copie === "object" && (
            <>
              <Bandeau variante="attention" titre="Copie impossible">
                <p>Sélectionnez le texte ci-dessous et copiez-le.</p>
              </Bandeau>
              <textarea
                readOnly
                rows={6}
                aria-label="Prompt à copier"
                value={copie.echec}
                className="w-full p-3 rounded-md bg-background border border-input font-mono text-body text-foreground"
              />
            </>
          )}
        </li>
        <li className="rounded-lg bg-card p-4 flex items-start gap-2.5">
          <Numero n={2} actif={false} />
          <p className="text-footnote text-muted-foreground">{consigne}</p>
        </li>
        <li className="rounded-lg bg-card p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Numero n={3} />
              <label htmlFor={`${id}-reponse`} className="text-subhead font-semibold text-foreground">
                Réponse JSON
              </label>
            </div>
            <button
              type="button"
              onClick={() => void coller()}
              className="min-h-11 px-3 text-subhead font-semibold text-primary"
            >
              Coller
            </button>
          </div>
          {collage && <p className="text-caption text-muted-foreground">{collage}</p>}
          <textarea
            id={`${id}-reponse`}
            rows={4}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder="Collez ici la réponse de l'IA"
            value={reponse}
            onChange={(e) => setReponse(e.target.value)}
            className="w-full p-3 rounded-md bg-background border border-input font-mono text-body text-foreground placeholder:text-muted-foreground"
          />
        </li>
        <li className="rounded-lg bg-card p-4 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <Numero n={4} />
            <span className="text-subhead font-semibold text-foreground">Vérifier et pré-remplir</span>
          </div>
          <Bouton variante="principal" disabled={!reponse.trim()} onClick={() => surVerifier(reponse)}>
            Vérifier et pré-remplir
          </Bouton>
        </li>
      </ol>
    </div>
  );
}
