# Lot 3 — détail d'exécution

Retours, remboursements et écran « À traiter ». Détail tâche par tâche du lot 3 de `docs/plan.md` (section 8), sur le
modèle des lots précédents. Rédigé le 30/11/2026, **approuvé par l'utilisateur le même jour** (décisions D1 à D6 telles que proposées).

Sources : `docs/plan.md` sections 1 (dont 1.1 bis : Q9 et Q10), 3.2 (`retours`, `retour_articles`, `reglages`), 3.4,
3.5, 4.5 et 4.7 (règles déjà écrites au lot 1), 7.2, 7.3, 7.7 ; `design/ecrans/a-traiter.html` (11 états),
`retours.html` (8), `retour-detail.html` (9), `retour-formulaire.html` (onglet Manuel), `reglages.html` (5),
`simulation.html` (4) ; `design/composants.html`.

## Ce qui existe déjà

- **Règles** (lot 1, testées) : `etatRetour`, `dateLimiteEnvoi`, `dateLegaleRemboursement`, `dateRemboursementAttendue`,
  `montantAttendu`, `ecartsMontants`, `quantiteConcernee`, `etatArticle`, `urgence`, `elementsATraiter`,
  `compteurOnglet` ; cas T29 à T37. Le lot 3 n'écrit donc presque aucune règle : il stocke les retours, les convertit en
  faits et affiche le résultat. Seul **T38** (le jeu de démonstration au 17/12/2026) reste à écrire, car il demande les
  retours de la démonstration.
- Commandes, colis, articles, réceptions (lot 2) ; seuils de rappel du vendeur (champs « Bientôt » et « Urgent » du
  formulaire du vendeur, lot 1) ; « Dernière sauvegarde » dans « Plus » (lot 1) ; code postal dans « Réglages » (lot 2).

## Ordre et principe

1. **Base** (3.1, 3.2) : tables, déclencheur de quantité, fonction `enregistrer_retour`, pgTAP.
2. **Données** (3.3 à 3.5) : schéma du formulaire, dépôt, conversion en faits avec les retours, libellés, T38.
3. **Composants du lot 3** (3.6).
4. **Écrans** (3.7 à 3.11), **démonstration, parcours et captures** (3.12), **clôture** (3.13).

Chaque tâche suit le cycle habituel (test d'abord, vu en échec ; code ; test vu en succès ; `npm run verifier` vert ;
commit ; section « État d'avancement » du plan à jour dans le même commit).

## Dépendances ajoutées

Aucune prévue.

## Décisions proposées (à valider avec ce détail)

- **D1. Q9 (abonnement) et Q10 (remboursement ou avoir).** Elles changent la politique du vendeur, les règles de
  calcul et le prompt. Proposition : un **lot 3 bis** juste après le lot 3, avec les réponses recommandées de la section
  1.1 bis (à reconfirmer à ce moment-là), pour garder le lot 3 relisible. Alternative : les intégrer au lot 3 (environ
  quatre tâches de plus).
- **D2. Ordre des étapes d'un retour.** Seule la règle « envoyé suppose déclaré » est imposée (base). Cocher « Envoyé »
  sans « Déclaré » coche aussi « Déclaré » à la même date, avec un message ; les autres écarts d'ordre sont des
  avertissements, jamais des blocages (plan, 3.2 et risques du lot).
- **D3. Retours d'une commande.** Lus avec la commande (une requête : commande, colis, articles, retours et leurs
  articles) ; la liste « Retours » a sa propre requête. Un retour s'enregistre par `enregistrer_retour` (une requête).
- **D4. Accueil.** « À traiter » devient la page d'accueil (`/`) ; la Sonde est retirée, son code postal est dans
  « Réglages » (lot 2) et la dernière sauvegarde dans « Plus » (lot 1). Le bandeau « Sauvegarde en retard » s'affiche
  sur « À traiter » au-delà de 48 heures (plan, 7.7).
- **D5. Simulation.** « À traiter » à une date fictive, sans rien enregistrer (plan, 7.7 : les notifications sont
  reportées au lot 7).
- **D6. Rattrapage du lot 2.** « N commandes » sur la fiche d'un vendeur (prévu au lot 2 par la section 7.7, oublié) :
  ajouté en tâche 3.11.

---

## Tâche 3.1 — Tables `retours` et `retour_articles`

**Fichiers.** À créer : `supabase/migrations/20261204000000_retours.sql`, `supabase/tests/retours.test.sql`.

**Contenu.** Tables de la section 3.2 ; `envoye_le` seulement si `declare_le` est renseigné ; clés composées
`(retour_id, commande_id)` et `(article_id, commande_id)` ; clé primaire `(retour_id, article_id)` ; déclencheur
`verifier_quantite_retournee` (la somme des quantités d'un article, tous retours confondus, ne dépasse pas
`articles.quantite`) ; cascades ; un transporteur utilisé par un colis retour ne se supprime pas ; règles d'accès.

- [x] **Test qui échoue** (pgTAP) : structure ; `anon` ne lit rien ; un second utilisateur ne voit rien ; « envoyé »
      sans « déclaré » refusé ; article d'une autre commande refusé ; quantité totale dépassée refusée (deux retours) ;
      supprimer la commande supprime ses retours.
- [x] Migration, `test:db:local` et `test:db` verts.

## Tâche 3.2 — Fonction `enregistrer_retour`

**Interface.** `enregistrer_retour(donnees jsonb) returns uuid` : crée ou remplace un retour avec ses articles et
quantités, en une transaction, `security invoker`, exécutable par `authenticated` seul.

- [x] **Test qui échoue** : création relue ; modification (articles ajoutés, retirés, quantités) ; atomicité (une
      quantité de trop annule tout) ; refus pour un autre utilisateur.
- [x] Fonction, tests verts.

## Tâche 3.3 — Schéma du formulaire de retour

**Fichiers.** `src/schemas/retour.ts` et son test.

**Contenu.** Commande (obligatoire), articles et quantités (au moins un ; entier > 0 ; au plus la quantité encore
concernée, message en français), numéro de retour, motif, mode de retour (quatre valeurs), étapes datées (avertissement
d'ordre), colis retour (transporteur, numéro, étiquette ou QR code `https://`), date limite d'envoi indiquée, montants
attendu (remplace le calcul), annoncé et constaté, notes.

## Tâche 3.4 — Dépôt : retours

**Interface.** `listerRetours({ archives })`, `lireRetour(id)`, `enregistrerRetour`, `marquerEtape(retourId, etape,
date | null)`, `archiverRetour`, `supprimerRetour` ; `lireCommande` et `listerCommandes` renvoient aussi les retours
(D3) ; suppression d'une commande : ses retours partent avec elle.

- [x] **Test qui échoue** : suite de contrat (mémoire et Supabase local) : création, relecture, étapes cochées et
      décochées, quantités plafonnées, archivage, suppression, isolation entre comptes.
- [x] Adaptateurs, tests verts.

## Tâche 3.5 — Faits, libellés des retours et T38

**Fichiers.** `src/donnees/faits.ts` (retours), `src/interface/ecrans/libelles-retour.ts`, `src/domaine/echeances.test.ts`
(T38), et leurs tests.

**Contenu.** Retours dans `CommandeFaits` ; libellés : prochaine étape et sa date (« À envoyer avant le jeu. 31/12/2026 »,
« Délai du vendeur pour envoyer (30 jours après déclaration du 01/12) »), étapes, montants attendu, annoncé et constaté,
écarts (« Écart : −5,00 € »), éléments de « À traiter » (titre, action principale, lien secondaire).

- [x] **Test qui échoue** : textes des six états de `retour-detail.html` et des cartes de `retours.html` au 17/12/2026 ;
      **T38** (En retard 3, Urgent 2, Bientôt 1, Colis attendus 2, Plus tard 2, compteur 5).
- [x] Conversion et libellés, tests verts. T38 a demandé une règle de départage du tri (à date égale, un retour engagé
      passe avant la décision de retourner), ajoutée en section 4.7. Les libellés des éléments de « À traiter » passent à
      la tâche 3.10, avec l'écran.

## Tâche 3.6 — Composants du lot 3

`element-a-traiter`, `carte-de-retour`, `etapes-de-retour`, `montants-de-retour`, avec leur `data-composant`, et un test
jsdom (urgence : couleur + libellé + icône ; étapes cochables au clic et au clavier, date du jour modifiable).

## Tâche 3.7 — Écran « Retours »

Route `/retours`, onglet « Retours » activé ; filtres « En cours », « Terminés », « Archivés » ; cartes (vendeur,
article, montant, étapes, puce) ; bandeau d'alerte ; états vide, aucun résultat, chargement, erreur.

## Tâche 3.8 — Écran « Retour »

Route `/retours/:id` : bloc d'échéance de l'étape en cours, action principale (« Déclaré au vendeur », « Marquer
envoyé », « Vérifié sur mon compte »), étapes datées cochables (D2), colis retour (suivi, étiquette ou QR code),
montants et écarts, commande liée, archiver, supprimer.

## Tâche 3.9 — Formulaire de retour (Manuel) et liens depuis la commande

Routes `/retours/nouveau?commande=…` et `/retours/:id/modifier`. Depuis une commande : articles reçus encore concernés
présélectionnables, quantités plafonnées. Depuis « Ajouter » : choix de la commande parmi les non archivées.
Sur la commande : « Créer un retour », retours liés, retours listés dans le dialogue de suppression ; filtres « À
retourner » et « Retours en cours » de la liste des commandes ; « Retour » activé dans la feuille « Ajouter ».

- [x] Fait. Critère 1 vérifié : avec la lampe en retour, PLC-118873 passe de l'échéance la plus proche (ven. 01/01/2027,
      lampe reçue le 02/12) à celle de l'article restant (ven. 08/01/2027, batterie reçue le 09/12). Critère 4 : montant
      annoncé de 74,00 € pour 79,00 € attendus → « Écart : −5,00 € ».

## Tâche 3.10 — Écran « À traiter » (accueil)

Route `/` ; sections En retard, Urgent, Bientôt, Colis attendus, Plus tard (repliée) ; par élément une action principale
et un lien secondaire ; pastille du compteur sur l'onglet ; message éphémère avec « Annuler » ; états vide, premier
lancement, chargement, erreur ; bandeau « Sauvegarde en retard » (D4). Sonde retirée.

- [x] Fait. Libellés dans `libelles-a-traiter.ts` (test sur le jeu de démonstration chargé dans le dépôt mémoire,
      `e2e/demonstration-depot.ts`), écran `ATraiter.tsx` en route `/`, pastille de l'onglet, Sonde et
      `EtatSauvegarde` retirées (le code postal est dans « Réglages », la dernière sauvegarde dans « Plus »).
- Écarts au design, assumés : ordre strict des dates dans « En retard » (plan 4.7, T38 : relancer, délai dépassé, puis
      vérifier ; la maquette place « vérifier » en deuxième) ; « Contacter le vendeur » n'apparaît que si le vendeur a
      une page, un e-mail ou un téléphone de service client (aucun pour Électro Discount dans la démonstration) ;
      sous-titre sans variante pour « Garder ou retourner » et « Déclarer le retour », avec variante une fois le retour
      envoyé (comme les maquettes) ; premier lancement sans la carte « Rappels sur cet iPhone » (lot 7) ni mention de
      l'import JSON IA des commandes (lot 4) ; bandeau « Sauvegarde en retard » seulement après une première copie
      (avant la mise en service des sauvegardes, il serait permanent ; « Plus » indique « aucune pour l'instant »).
- Défaut corrigé en passant : « Je garde tout » conservait aussi un article déjà dans un retour non archivé (suite de
      contrat, mémoire et Supabase local) ; la fiche de commande ne propose plus « Je garde tout » s'il ne reste aucun
      article reçu hors retour.

## Tâche 3.11 — Réglages complets, Simulation, rattrapage

Réglages : seuils « Bientôt » et « Urgent » (7 et 2 jours par défaut), retard de remboursement, délai de vérification,
code postal ; « Heure d'envoi » masquée. Simulation `/simulation` (D5). Fiche du vendeur : « N commandes » (D6).

- [x] Fait. Schéma `src/schemas/reglages.ts` (seuils obligatoires, « Bientôt » au-dessus de « Urgent », retard toléré et
      vérification ≥ 0, code postal à cinq chiffres) ; écran « Réglages » en trois blocs ; « Simulation » (entrée dans
      « Plus ») : date fictive, « À traiter » en lecture seule, pastille inchangée ; fiche du vendeur : « 3 commandes »
      (site ou vendeur, archivées comprises). Critère 6 vérifié : seuils 10 et 6 jours → le sac Placéo passe en
      « Urgent », pastille 6.
- Écarts au design : titres « Réglages » et « Simulation » (la maquette dit « des rappels » : pas de notification
      avant le lot 7) ; la simulation montre « À traiter » et non les notifications qui partiraient (plan, 7.7).

## Tâche 3.12 — Démonstration, parcours de bout en bout et captures

Jeu de démonstration complété avec les retours des maquettes (Électro Discount, Atelier Nord, Altitude Running) ;
e2e `a-traiter` et `retours` pour les critères 1 à 6 ; captures en 402 et 375 px, clair et sombre, comparées aux
maquettes (polices larges comprises : contrôle avec DejaVu Sans, comme la CI).

- [x] Fait. Démonstration complétée dès 3.7 (cinq retours des maquettes) ; critères 1 et 4 dans `e2e/retours.spec.ts`,
      2 et 3 sur la fiche du retour, 5 et 6 dans `e2e/a-traiter.spec.ts`. Captures du lot 3 (`test-results/captures-lot-3`,
      402 et 375 px, clair et sombre) : « À traiter » (Plus tard replié et déplié), « Retours », fiches « à déclarer » et
      « à vérifier », formulaire, commande avec retour, « Réglages », « Simulation ». Chaque écran est aussi contrôlé
      avec DejaVu Sans forcée (`verifierAvecPoliceLarge`). Corrigé : les étapes d'un retour débordaient de 16 px avec
      cette police (bouton « Vérifié sur mon compte ») ; les dates des étapes du formulaire passent sur une colonne sur
      téléphone (champs tronqués sur deux colonnes à 375 px).

## Tâche 3.13 — Clôture

`npm run verifier`, `test:db:local`, `test:db`, `test:integration`, `npm run e2e` ; `TESTS-IPHONE.md` (section « Lot
3 ») ; section 11 du plan ; demande de fusion vers `main` ; après fusion, contrôle de la production (migration, règles
d'accès, advisors).

- [x] Fait le 30/11/2026 : `npm run verifier` (388 tests), `test:db:local` et `test:db` (107 tests pgTAP),
      `test:integration` (24 tests de contrat contre Supabase local), `npm run e2e` (64 tests) ; `TESTS-IPHONE.md`
      (section « Lot 3 ») ; section 11 du plan. Reste : fusion de #9 par l'utilisateur, puis contrôle de la production.

## Critères d'acceptation (plan, section 8)

1. Créer un retour sur un article sur deux : la commande garde la date limite de l'article restant.
2. Cocher « Déclaré au vendeur » : « Envoyer le retour » apparaît avec la date limite d'envoi et son origine.
3. Cocher « Envoyé » : le remboursement attendu s'affiche (T8).
4. Saisir un montant annoncé différent de l'attendu : l'écart est signalé.
5. La simulation au 17/12/2026, avec le jeu de démonstration, reproduit `a-traiter.html` : En retard 3, Urgent 2,
   Bientôt 1, Colis attendus 2, Plus tard 2, pastille 5.
6. Modifier un seuil dans les réglages change le classement.

## Estimation

Comparable au lot 2 : 13 tâches, une vingtaine de commits. Risques : lisibilité de « À traiter » avec beaucoup
d'éléments (section « Plus tard » repliée, tri strict) ; ordre des étapes (avertissements, pas de blocage).
