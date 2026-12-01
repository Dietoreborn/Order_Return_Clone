import { Sparkles, TriangleAlert } from "lucide-react";
import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { Icone } from "./Icone";

interface Commun {
  libelle: string;
  aide?: string;
  erreur?: string | undefined;
  /** Unité affichée dans le champ, par exemple « € » ou « jours ». */
  suffixe?: string;
  /** Valeur venue de l'import par IA, à relire (variante « pre-rempli-ia »). */
  preRempli?: boolean;
}
type ProprietesChamp =
  | (Commun & { multiligne?: false } & ComponentPropsWithRef<"input">)
  | (Commun & { multiligne: true } & ComponentPropsWithRef<"textarea">);

/** Pastille « Pré-rempli par l'IA » de la variante pre-rempli-ia. */
/**
 * Pastille « Pré-rempli par l'IA » ; dans un conteneur étroit (champ en demi-largeur), « IA » seulement, comme la
 * maquette du formulaire de commande. Le texte complet reste lu par les lecteurs d'écran.
 */
export function MentionPreRemplie() {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ai-filled text-ai-filled-foreground text-caption font-semibold shrink-0">
      <Icone icone={Sparkles} className="w-3 h-3" />
      <span className="sr-only @xs:not-sr-only">Pré-rempli par l'IA</span>
      <span aria-hidden="true" className="@xs:hidden">
        IA
      </span>
    </span>
  );
}

/** Pastille au-dessus d'un contrôle qui n'est pas un champ de texte (choix, interrupteur, liste). */
export function MarquePreRemplie({ actif, children }: { actif: boolean; children: ReactNode }) {
  if (!actif) return children;
  return (
    <div className="@container space-y-1.5">
      <div className="flex justify-end">
        <MentionPreRemplie />
      </div>
      {children}
    </div>
  );
}

/** data-composant « champ » : étiquette, aide et erreur reliées au champ ; texte du corps (17 px, sans zoom sur iOS). */
export function Champ(proprietes: ProprietesChamp) {
  const {
    libelle,
    aide,
    erreur,
    suffixe,
    multiligne,
    preRempli,
    id,
    className = "",
    ...attributs
  } = proprietes;
  const automatique = useId();
  const identifiant = id ?? automatique;
  const idAide = `${identifiant}-aide`;
  const idErreur = `${identifiant}-erreur`;
  const decrit = [aide ? idAide : null, erreur ? idErreur : null].filter(Boolean).join(" ") || undefined;
  const classes = `w-full min-h-11 ${multiligne ? "p-3.5" : suffixe ? "pl-3.5 pr-16" : "px-3.5"} rounded-md ${
    preRempli ? "bg-ai-filled text-ai-filled-foreground" : "bg-background text-foreground"
  } ${erreur ? "border-2 border-destructive" : "border border-input"} text-body placeholder:text-muted-foreground ${className}`;
  const communs = {
    id: identifiant,
    "aria-invalid": erreur ? true : undefined,
    "aria-describedby": decrit,
    className: classes,
  };
  return (
    <div
      className="@container space-y-1.5"
      data-composant="champ"
      data-variante={erreur ? "erreur" : preRempli ? "pre-rempli-ia" : multiligne ? "zone-de-texte" : "texte"}
    >
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={identifiant} className="block text-footnote font-semibold text-foreground">
          {libelle}
        </label>
        {preRempli && <MentionPreRemplie />}
      </div>
      {aide && (
        <p id={idAide} className="text-caption text-muted-foreground">
          {aide}
        </p>
      )}
      <div className="relative">
        {multiligne ? (
          <textarea rows={3} {...(attributs as ComponentPropsWithRef<"textarea">)} {...communs} />
        ) : (
          <input {...(attributs as ComponentPropsWithRef<"input">)} {...communs} />
        )}
        {suffixe && (
          <span
            aria-hidden="true"
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-body text-muted-foreground"
          >
            {suffixe}
          </span>
        )}
      </div>
      {erreur && (
        <p id={idErreur} className="text-caption font-medium text-destructive flex items-center gap-1">
          <Icone icone={TriangleAlert} className="w-3.5 h-3.5 shrink-0" />
          <span>{erreur}</span>
        </p>
      )}
    </div>
  );
}
