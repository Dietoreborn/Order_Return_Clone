import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { cles, useDepot } from "@/app/depot-contexte";
import { ErreurIdentifiants } from "@/donnees/depot";
import { Bandeau } from "@/interface/composants/Bandeau";
import { Bouton } from "@/interface/composants/Bouton";
import { Champ } from "@/interface/composants/Champ";

/** Écran de connexion (plan, 7.2). Aucun lien d'inscription : le compte unique est créé à la main. Finitions au lot 5. */
export function Connexion() {
  const depot = useDepot();
  const queryClient = useQueryClient();
  const naviguer = useNavigate();
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");

  const connexion = useMutation({
    mutationFn: () => depot.seConnecter(email, motDePasse),
    onSuccess: async (session) => {
      queryClient.setQueryData(cles.session, session);
      await naviguer({ to: "/sonde" });
    },
  });

  function envoyer(evenement: FormEvent) {
    evenement.preventDefault();
    connexion.mutate();
  }

  const erreur = connexion.error
    ? connexion.error instanceof ErreurIdentifiants
      ? "E-mail ou mot de passe incorrect."
      : "Connexion impossible pour le moment. Vérifie le réseau, puis réessaie."
    : null;

  return (
    <div className="px-4 py-10 space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-large-title font-bold tracking-tight text-foreground">Butoir</h1>
        <p className="text-subhead text-muted-foreground">Retrouvez vos commandes et vos retours.</p>
      </div>
      <form onSubmit={envoyer} className="rounded-lg bg-card p-4 space-y-4">
        <Champ
          libelle="E-mail"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Champ
          libelle="Mot de passe"
          type="password"
          autoComplete="current-password"
          required
          value={motDePasse}
          onChange={(e) => setMotDePasse(e.target.value)}
        />
        {erreur && <Bandeau variante="erreur" titre={erreur} />}
        <Bouton variante="principal" type="submit" chargement={connexion.isPending}>
          {connexion.isPending ? "Connexion…" : "Se connecter"}
        </Bouton>
      </form>
    </div>
  );
}
