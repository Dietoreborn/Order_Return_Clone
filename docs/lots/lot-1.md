# Lot 1 — détail d'exécution

Règles de calcul, socle du design, vendeurs et transporteurs. Détail tâche par tâche du lot 1 de `docs/plan.md`
(section 8), sur le modèle du lot 0. Rédigé le 30/11/2026, approuvé par l'utilisateur le même jour (détail et décisions D1 à D4), **exécuté le 30/11/2026** (commits « Lot 1.1 » à « Lot 1.19 »).

Sources : `docs/plan.md` sections 1, 3.2 (vendeurs, transporteurs), 3.5, 4 (module de règles, cas T1 à T37), 7
(design) ; `design/LISEZMOI.md`, `design/tokens.css`, `design/composants.html`, `design/ecrans/vendeurs.html`,
`vendeur-detail.html`, `vendeur-formulaire.html`, `transporteurs.html`, `transporteur-formulaire.html`, `plus.html`.

## Ordre et principe

1. **Module de règles d'abord** (tâches 1.1 à 1.8) : pur, entièrement testé, couverture de 100 % des lignes. Rien
   d'autre ne commence avant qu'il soit vert, comme le demande le plan (risque « volume du lot »).
2. **Base et données** (1.9 à 1.11) : tables, schémas de validation, dépôt.
3. **Socle du design** (1.12 à 1.14) : jetons, thème, composants du lot 1.
4. **Écrans** (1.15 à 1.17), puis **parcours de bout en bout et captures** (1.18), puis **clôture** (1.19).

Chaque tâche suit le cycle du lot 0 : test écrit d'abord, vu en échec, code minimal, test vu en succès,
`npm run verifier` vert, commit. Un commit par tâche (au moins).

## Dépendances ajoutées

Versions vérifiées sur le registre npm le 30/11/2026 ; celles du plan (section 2.3) sont reprises telles quelles.

| Paquet | Version | Tâche | Rôle |
|---|---|---|---|
| `@vitest/coverage-v8` | 5.1.2 | 1.1 | Couverture de 100 % des lignes sur `src/domaine` |
| `zod` | 4.6.7 | 1.10 | Schémas partagés : formulaires, plus tard import IA et export |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5 | 1.12 | Classes des maquettes |
| `lucide-react` | 1.84.0 | 1.13 | Icônes du design |
| `react-hook-form`, `@hookform/resolvers` | 7.92.0 ; 7.0.9 | 1.16 | Formulaires |
| `radix-ui` | 1.8.1 | 1.14 | Primitives accessibles (dialogue, feuille, interrupteur) dans le code copié de shadcn/ui |
| `@testing-library/react`, `@testing-library/user-event`, `jsdom` | 16.3.3 ; 14.6.13 ; 31.0.1 | 1.13 | Tests des composants interactifs (clavier, focus, rôle) |

## Décisions proposées (à valider avec ce détail)

- **D1. Barre d'onglets pendant les lots 1 et 2.** Seul « Plus » a du contenu au lot 1. Proposition : la barre du design
  est affichée complète ; « À traiter » mène provisoirement à la Sonde (jusqu'au lot 3), « Commandes », « Ajouter » et
  « Retours » sont visibles mais inactifs, avec la mention « Bientôt » au survol et `aria-disabled`. Alternative : ne
  montrer que « Plus ».
- **D2. Tests des composants.** Les composants interactifs (interrupteur, contrôle segmenté, dialogue, feuille,
  sélecteur avec recherche) ont des tests unitaires sous jsdom ; les autres sont contrôlés par la présence de leur
  `data-composant` dans les parcours de bout en bout (plan, section 7.5).
- **D3. Comparaison visuelle.** jsdelivr est joignable (vérifié le 30/11/2026) : les maquettes sont rendues par le même
  Playwright et leurs captures sont mises à côté de celles des écrans, sans comparaison automatique au pixel.
- **D4. Domaine du vendeur.** Normalisé par `normaliserDomaine` dans le schéma zod (à la saisie), pas en base.

---

## Tâche 1.1 — Types et dates

**Fichiers.** À créer : `src/domaine/types.ts`, `src/domaine/dates.ts`, `src/domaine/dates.test.ts`. À modifier :
`vitest.config.ts` (couverture v8, seuil de 100 % des lignes sur `src/domaine/**`, tests exclus), `package.json`
(script `test:couverture`).

**Interface produite.** Types de la section 4.1 ; fonctions de la section 4.2 :
`lireDate`, `ErreurDate`, `ajouterJours`, `ecartEnJours`, `jourDeLaSemaine`, `plusTardive`, `plusProche`,
`aujourdhuiAParis`, `formaterDate`.

- [ ] **Test qui échoue** (`dates.test.ts`) : T18 (cinq instants → date à Paris), T19 (« 2026-02-29 » erreur,
  « 2028-02-29 » valide, « 29/02/2028 » erreur, « 2026-1-5 » erreur) ; `ajouterJours` au passage de mois, d'année et du
  29 février ; `ecartEnJours` négatif ; `jourDeLaSemaine("2026-12-17") = 4` ; `plusTardive`/`plusProche` avec `null` ;
  `formaterDate` : « 08/12/2026 », « mar. 08/12/2026 », « mardi 8 décembre 2026 ».
- [ ] **Échec :** `npm test -- src/domaine/dates.test.ts` → module introuvable.
- [ ] **Code :** algorithme « days from civil » (arithmétique entière) ; `Intl` seulement dans `aujourdhuiAParis`.
- [ ] **Succès :** le même fichier vert ; `npx eslint src/domaine` sans erreur (seul `dates.ts` lit un instant).
- [ ] **Commit.**

## Tâche 1.2 — Jours fériés et report

**Fichiers.** `src/domaine/feries.ts`, `src/domaine/feries.test.ts`.
**Interface.** `dimancheDePaques`, `joursFeries`, `estJourOuvrable`, `reporterAuJourOuvrable`.

- [ ] **Test qui échoue :** T17 (Pâques 2025 à 2030, Ascension 2026, lundi de Pentecôte 2027) ; les onze jours de 2026 ;
  reports de T3 (« week-end »), T4 (« jour férié (Noël) puis week-end »), T5, T11 à T14 ; aucun report pour T15 et T16.
- [ ] **Échec / code / succès :** `npm test -- src/domaine/feries.test.ts`.
- [ ] **Commit.**

## Tâche 1.3 — Montants, liens de suivi, normalisation

**Fichiers.** `montants.ts`, `liens.ts`, `normalisation.ts` et leurs tests dans `src/domaine`.

- [ ] **Test qui échoue :** `versCentimes(24.9) = 2490`, `versCentimes(0.1 + 0.2) = 30` ; `formaterMontant(15490, "EUR")
  = "154,90 €"` avec espace insécable, et une autre devise (« 12,00 USD ») ; T36 (lien construit, puis
  `code_postal_manquant`), `modele_absent`, `numero_absent`, encodage d'un numéro avec espace ; T37.
- [ ] **Échec / code / succès :** `npm test -- src/domaine`.
- [ ] **Commit.**

## Tâche 1.4 — Délai légal de rétractation

**Fichiers.** `src/domaine/delais-retour.ts` (partie légale), `src/domaine/delais-retour.test.ts`, et
`src/domaine/fabriques.test-utils.ts` (fabriques de faits pour les tests : `commande({...})`, `article({...})`).

- [ ] **Test qui échoue :** T1, T2, T3 (brute 19/12, date 21/12, motif), T4, T5, T6 (`non_commencee` tant que B est
  attendu, puis 23/12/2026), T10, T11 à T16, T26 ; `non_applicable` sans droit légal ou sans article éligible.
- [ ] **Échec / code / succès :** `npm test -- src/domaine/delais-retour.test.ts`.
- [ ] **Commit.**

## Tâche 1.5 — Délai commercial et date limite effective

**Fichiers.** `delais-retour.ts` (suite) et son test.
**Interface.** `dateCommerciale`, `quantiteConcernee`, `dateLimiteArticle`, `dateLimiteCommande` (section 4.4).

- [ ] **Test qui échoue :** T7 (A 01/01/2027, B 08/01/2027, commande 01/01/2027), T9 (correction de la réception :
  21/12 → 15/12), T20 (`aucune`), T21, T22 (« annoncee »), T23 (origine légale, `dateRappel` 19/12/2026), T24 (deux cas,
  dont `expedition_inconnue`), T25, T29 (quantité concernée 1 ; « Je garde tout » ⇒ `non_concerne`).
- [ ] **Échec / code / succès :** `npm test -- src/domaine/delais-retour.test.ts`.
- [ ] **Commit.**

## Tâche 1.6 — Retours : envoi, remboursement, montants, état

**Fichiers.** `src/domaine/retours.ts`, `src/domaine/retours.test.ts`.

- [ ] **Test qui échoue :** T8a, T8b, T8c, T8d ; date d'envoi saisie prioritaire ; T30 (154,90 €, puis 150,00 € saisi,
  écart annoncé − attendu −0,10 €) ; `complet = faux` quand un prix manque ; T32 (écart −5,00 €) ; `etatRetour` dans ses
  six états.
- [ ] **Échec / code / succès :** `npm test -- src/domaine/retours.test.ts`.
- [ ] **Commit.**

## Tâche 1.7 — Statuts

**Fichiers.** `src/domaine/statuts.ts`, `src/domaine/statuts.test.ts`.

- [ ] **Test qui échoue :** T10 (« recue », réception finale 02/12/2026), T27 (« annulee »), T28 (« en_attente »,
  « partiellement_recue », « archivee » prioritaire), commande sans article ; `etatArticle` : « a_retourner », puis
  « retourne » quand le retour est envoyé, retour archivé ignoré.
- [ ] **Échec / code / succès :** `npm test -- src/domaine/statuts.test.ts`.
- [ ] **Commit.**

## Tâche 1.8 — Urgence et éléments « À traiter »

**Fichiers.** `src/domaine/echeances.ts`, `src/domaine/echeances.test.ts`.
**Interface.** `urgence`, `elementsATraiter`, `compteurOnglet` (section 4.7). L'écran « À traiter » arrive au lot 3 ;
la règle et ses tests sont livrés ici.

- [ ] **Test qui échoue :** T6 (aucun `decider_retour` tant que B est attendu), T9 (bientôt → urgent le 14/12/2026),
  T31 (absent le 01/01/2027, présent le 02/01/2027, 3 jours de retard comptés depuis le 30/12), T32 (présent dès le
  15/12/2026), T33, T34, T35 (« en retard · 8 j ») ; tri (en retard le plus ancien d'abord) ; colis attendus à part ;
  `compteurOnglet` = en retard + urgent.
- [ ] **Échec / code / succès :** `npm test -- src/domaine/echeances.test.ts`.
- [ ] **Vérification du module :** `npm run test:couverture` → T1 à T37 réussis, **100 % des lignes** de `src/domaine`.
- [ ] **Commit.**

## Tâche 1.9 — Tables `vendeurs` et `transporteurs`

**Fichiers.** `supabase/migrations/20261202000000_referentiels.sql`, `supabase/tests/referentiels.test.sql`.
Colonnes de la section 3.2 et colonnes communes de la section 3.1 ; déclencheurs `maj_modifie_le` ; règles d'accès et
droits de la section 3.5 ; `vendeurs.transporteur_habituel_id → transporteurs(id) on delete set null`.

- [ ] **Test qui échoue** (pgTAP) : règles d'accès (anon refusé `42501`, A lit et écrit les siens, B ne voit rien) ;
  contraintes : nom vide refusé, `nature` hors liste refusée, délai sans point de départ refusé, mode de retour inconnu
  refusé, seuil de rappel ≤ 0 refusé, coût négatif refusé, modèle de suivi sans `{numero}` refusé ; suppression d'un
  transporteur ⇒ `transporteur_habituel_id` remis à nul ; requête de contrôle de la section 3.5 (aucune table sans règles
  d'accès). La suppression refusée d'un vendeur utilisé se teste au lot 2, avec la table `commandes`.
- [ ] **Échec :** `npm run test:db:local` → tables absentes.
- [ ] **Succès :** `npm run test:db:local` et `npm run test:db` verts (socle + référentiels).
- [ ] **Commit.** La migration part en production à la fusion, par `base-de-donnees.yml`.

## Tâche 1.10 — Schémas de validation

**Fichiers.** `src/schemas/vendeur.ts`, `src/schemas/transporteur.ts` et leurs tests.
**Interface.** `schemaVendeur`, `schemaTransporteur` (zod) et les types `VendeurSaisi`, `TransporteurSaisi`.

- [ ] **Test qui échoue :** nom obligatoire ; domaine normalisé (« https://www.Altitude-Running.exemple/fr » →
  « altitude-running.exemple ») ; délai sans point de départ refusé avec un message en français ; particulier ⇒ droit
  légal proposé à faux ; modèle de suivi sans `{numero}` refusé ; motif de numéro qui n'est pas une expression régulière
  valide refusé ; seuils de rappel entiers positifs ; montants saisis en euros convertis en centimes (`versCentimes`).
- [ ] **Échec / code / succès :** `npm test -- src/schemas`.
- [ ] **Commit.**

## Tâche 1.11 — Dépôt : vendeurs et transporteurs

**Fichiers.** À modifier : `src/donnees/depot.ts`, `depot-memoire.ts`, `depot-supabase.ts`, `contrat-depot.ts`.

**Interface produite.**
```ts
listerVendeurs(filtre: { archives: boolean }): Promise<Vendeur[]>;
lireVendeur(id: string): Promise<Vendeur | null>;
enregistrerVendeur(v: VendeurSaisi & { id?: string }): Promise<Vendeur>;
archiverVendeur(id: string, archive: boolean): Promise<void>;   // faux = réactiver
supprimerVendeur(id: string): Promise<void>;                    // rejette ErreurVendeurUtilise (lot 2)
// mêmes méthodes pour les transporteurs
```

- [ ] **Test qui échoue** (suite de contrat, mémoire et Supabase local) : créer « Altitude Running » avec sa politique et
  la relire à l'identique ; modifier ; archiver puis réactiver ; liste triée par nom normalisé, archivés à part ;
  supprimer ; un second compte ne voit rien ; idem pour un transporteur ; transporteur habituel relu.
- [ ] **Échec / code / succès :** `npm test -- src/donnees` puis `npm run test:integration`.
- [ ] **Commit.**

## Tâche 1.12 — Jetons, thème et audit

**Fichiers.** `src/interface/theme/tokens.css` (copie exacte de `design/tokens.css`), `src/interface/theme/theme.css`
(import de Tailwind, bloc `@theme inline` repris des maquettes, de `--color-background` à `--ease-standard`),
`src/app/theme.ts` (classe `theme-dark` sur `<html>` selon `prefers-color-scheme`, au démarrage et à chaque changement),
`scripts/audit-jetons.mjs`, leurs tests ; `vite.config.ts` (plugin Tailwind) ; `src/app/base.css` supprimé.

- [ ] **Test qui échoue :** copie identique octet par octet ; `theme.ts` pose et retire `theme-dark` quand la préférence
  change ; l'audit signale une couleur hexadécimale ou une taille en `px` écrite dans `src/interface` hors des deux
  fichiers de thème, et passe sur le dépôt.
- [ ] **Code :** `npm run audit:jetons` ajouté à `npm run verifier`.
- [ ] **Succès :** `npm run verifier` → code 0, audit à 0 violation.
- [ ] **Commit.**

## Tâche 1.13 — Composants de structure

`en-tete-grand-titre`, `en-tete-compact`, `en-tete-de-feuille`, `barre-d-onglets`, `liste-groupee`, `bouton`,
`bouton-icone`, `monogramme`, `bandeau`, `message-ephemere`, `etat-vide`, `squelette`, `erreur-de-chargement`.

**Fichiers.** Un fichier par composant dans `src/interface/composants/`, qui reprend le HTML et les classes de
`design/composants.html` et garde l'attribut `data-composant` ; `src/interface/composants/composants.test.tsx`.

- [ ] **Test qui échoue** (jsdom) : chaque composant rend son `data-composant` ; `bouton` désactivé et en chargement ;
  `monogramme` « Altitude Running » → « AR » ; `bandeau` d'alerte = couleur + libellé + icône ; `barre-d-onglets`
  signale l'onglet courant (`aria-current`) et les onglets inactifs (D1) ; cibles d'au moins 44 px (classe `min-h-11`).
- [ ] **Échec / code / succès :** `npm test -- src/interface/composants`.
- [ ] **Commit.**

## Tâche 1.14 — Composants de saisie et de dialogue

`champ`, `interrupteur`, `controle-segmente`, `puces-choix-multiples`, `selecteur-recherche`,
`liste-erreurs-validation`, `feuille-bas-d-ecran`, `dialogue-de-confirmation`, `ligne-de-vendeur`,
`ligne-de-transporteur`.

- [ ] **Test qui échoue** (jsdom, interactions clavier) : `champ` relie étiquette, aide et erreur (`aria-describedby`)
  et affiche ses champs en 17 px (≥ 16 px) ; `interrupteur` au clavier (`role="switch"`) ; `controle-segmente` aux
  flèches ; `puces-choix-multiples` coche et décoche ; `selecteur-recherche` filtre sans accents (« placeo » trouve
  « Placéo ») et propose « Créer “…” » ; `dialogue-de-confirmation` piège le focus et se ferme par Échap ;
  `liste-erreurs-validation` lie chaque erreur à son champ.
- [ ] **Échec / code / succès :** `npm test -- src/interface/composants`.
- [ ] **Commit.**

## Tâche 1.15 — Navigation et écran « Plus » (partiel)

**Fichiers.** `src/app/routeur.tsx` (routes `/plus`, `/vendeurs`, `/vendeurs/nouveau`, `/vendeurs/:id`,
`/vendeurs/:id/modifier`, `/transporteurs`, `/transporteurs/nouveau`, `/transporteurs/:id/modifier`), mise en page avec
la barre d'onglets et la colonne de 720 px au plus (Q2), `src/interface/ecrans/Plus.tsx`.
« Plus » au lot 1 : Vendeurs, Transporteurs, Compte (e-mail, « Se déconnecter »), À propos (version), Dernière
sauvegarde ; les entrées des lots suivants n'apparaissent pas encore.

- [ ] **Test qui échoue** (`e2e/referentiels.spec.ts`, première partie) : après connexion, onglet « Plus » → entrées
  attendues, `data-composant="liste-groupee"` ; « Se déconnecter » renvoie à `/connexion`.
- [ ] **Échec / code / succès :** `npm run e2e -- referentiels`.
- [ ] **Commit.**

## Tâche 1.16 — Écrans des vendeurs

**Fichiers.** `src/interface/ecrans/Vendeurs.tsx`, `Vendeur.tsx`, `VendeurFormulaire.tsx` (onglet « Manuel » ; l'onglet
« JSON IA » arrive au lot 4) ; données lues par react-query, formulaire par react-hook-form et `schemaVendeur`.
États de la section 7.2 : contenu, vide, aucun résultat, politique non renseignée, archivé, chargement, erreur.

- [ ] **Test qui échoue** (`e2e/referentiels.spec.ts`) : critère 1 (créer « Altitude Running », 14 jours après réception
  complète, retour gratuit en point relais et bureau de poste, remboursement sous 10 jours ; la fiche affiche cette
  politique) ; critère 2 (archiver, retrouver dans « Archivés », réactiver) ; erreurs de validation en français ;
  `data-composant` attendus présents.
- [ ] **Échec / code / succès :** `npm run e2e -- referentiels`.
- [ ] **Commit.**

## Tâche 1.17 — Écrans des transporteurs

**Fichiers.** `src/interface/ecrans/Transporteurs.tsx`, `TransporteurFormulaire.tsx` (« Manuel », avec « Tester le
lien »), `lienDeSuivi` et le code postal des réglages.

- [ ] **Test qui échoue :** critère 3 (modèle avec `{numero}` et `{code_postal}`, numéro d'essai ; « Tester le lien »
  ouvre l'adresse avec les deux valeurs remplacées) ; modèle invalide signalé ; code postal absent des réglages signalé.
- [ ] **Échec / code / succès :** `npm run e2e -- referentiels`.
- [ ] **Commit.**

## Tâche 1.18 — Captures et comparaison avec le design

**Fichiers.** `e2e/captures.spec.ts`, `e2e/donnees-demonstration.ts` (vendeurs et transporteurs des maquettes, domaines
en `.exemple`, H14).

- [ ] Captures de Vendeurs, Vendeur, Vendeur formulaire, Transporteurs, Transporteur formulaire et Plus, en 402 × 874 et
  375 × 812, clair et sombre (critère 4) ; captures des maquettes correspondantes rendues par Playwright ; comparaison à
  l'œil, sans comparaison au pixel ; contrôle automatique qu'aucun libellé ne déborde en 375 px (largeur de défilement
  égale à la largeur visible).
- [ ] **Commit** des écarts relevés dans la section 7.7 du plan s'il y en a.

## Tâche 1.19 — Clôture du lot

- [ ] **Commandes de vérification du lot** : `npm run verifier` (audit à 0) ; `npm run test:couverture` (T1 à T37,
  100 %) ; `npm run test:db:local` et `npm run test:db` ; `npm run test:integration` ; `npm run e2e` (dont
  `referentiels`).
- [ ] `TESTS-IPHONE.md` : section « Lot 1 » (critères 1 à 4 sur l'iPhone et le PC).
- [ ] Section 11 du plan : E1 à E6, E21 à E34, E47 mis à jour.
- [ ] Demande de fusion en brouillon vers `main`.

## Critères d'acceptation sur l'iPhone et le PC (rappel du plan)

1. Créer « Altitude Running » avec sa politique (14 jours après réception complète, retour gratuit en point relais et en
   bureau de poste, remboursement sous 10 jours) et la retrouver sur le PC.
2. Archiver un vendeur : il passe dans les archivés et peut être réactivé.
3. Créer un transporteur avec `{numero}` et `{code_postal}` : « Tester le lien » ouvre l'adresse avec le numéro et le
   code postal remplacés.
4. Le thème sombre suit le réglage de l'iPhone. En 375 px, aucun libellé n'est tronqué.
