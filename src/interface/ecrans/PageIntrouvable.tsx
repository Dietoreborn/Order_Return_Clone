import { SearchX } from "lucide-react";
import { EtatVide } from "@/interface/composants/EtatVide";

export function PageIntrouvable() {
  return (
    <div className="p-4">
      <EtatVide
        titre="Page introuvable"
        texte="Cette adresse ne mène à aucun écran de Butoir."
        icone={SearchX}
        action={{ libelle: "Revenir à l'accueil", vers: "/" }}
      />
    </div>
  );
}
