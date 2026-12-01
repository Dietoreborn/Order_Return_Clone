# Lot 2 — détail d'exécution

Commandes, articles, colis et réceptions. Détail tâche par tâche du lot 2 de `docs/plan.md` (section 8), sur le modèle
des lots 0 et 1. Rédigé le 30/11/2026, **approuvé par l'utilisateur le même jour** (détail et décisions D1 à D7 telles que proposées),
**exécuté le 30/11/2026** (commits « Lot 2.1 » à « Lot 2.13 », demande #8).

Sources : `docs/plan.md` sections 1, 3.2 (commandes, colis, articles, fonctions), 3.4, 3.5, 4 (module de règles, déjà
écrit au lot 1), 7.2, 7.3 ; `design/ecrans/commandes.html` (8 états), `commande-detail.html` (14 états),
`commande-formulaire.html` (onglet « Manuel » : 15 états, dont 7 propres au JSON IA), `ajouter.html` (4 états),
`reglages.html` (5 états) ; `design/composants.html`.

## Ce qui existe déjà

- Le **module de règles** du lot 1 calcule tout ce que le lot 2 affiche, à partir des faits : `statutCommande`,
  `etatArticle`, `dateLimiteCommande`, `dateLimiteArticle`, `echeanceLegale` avec report et motif, `urgence`,
  `lienDeSuivi`, `numeroReconnu`, `formaterDate`, `formaterMontant`. Le lot 2 n'écrit donc aucune règle métier
  nouvelle : il stocke les faits, les convertit en `CommandeFaits` et affiche le résultat.
- Vendeurs, transporteurs, réglages (code postal sur la Sonde), le socle du design et 26 composants.
- Les composants de l'import par IA (onglet « JSON IA » de la commande : lot 4).

## Ordre et principe

1. **Base** (2.1, 2.2) : tables, clés composées, fonctions `enregistrer_commande` et `marquer_colis_recu`, pgTAP.
2. **Données** (2.3 à 2.5) : schéma du formulaire, dépôt (contrat, mémoire, Supabase), conversion en faits.
3. **Composants du lot 2** (2.6).
4. **Écrans** (2.7 à 2.11), **démonstration, parcours et captures** (2.12), **clôture** (2.13).

Chaque tâche suit le cycle habituel : test écrit d'abord et vu en échec, code minimal, test vu en succès,
`npm run verifier` vert, commit, et mise à jour de la section « État d'avancement » du plan dans chaque commit.

## Dépendances ajoutées

Aucune prévue.

## Décisions proposées (à valider avec ce détail)

- **D1. Filtres « À retourner » et « Retours en cours ».** Ils n'ont de sens qu'avec les retours (lot 3). Proposition :
  masqués au lot 2, affichés au lot 3. La liste n'a donc que « En cours » et « Archivées ».
- **D2. « Créer un retour ».** Masqué sur la commande jusqu'au lot 3. « Je garde tout » est livré au lot 2.
- **D3. Écritures sur plusieurs lignes.** Création, modification et « Scinder » passent par `enregistrer_commande`
  (une requête, une transaction). Le colis reçu passe par `marquer_colis_recu`. Les actions qui ne touchent qu'une table
  (article reçu, « Je garde tout », archiver, supprimer) sont une seule requête sur cette table.
- **D4. Suppression.** Le dialogue liste les colis et les articles supprimés avec la commande. Les retours s'y ajoutent
  au lot 3.
- **D5. Onglet « JSON IA » de la commande.** Prévu au lot 4 par le plan ; l'infrastructure existe déjà (vendeur).
  Proposition : le garder au lot 4 pour ne pas alourdir un lot déjà gros. Alternative : l'ajouter en fin de lot 2
  (deux tâches de plus : prompt « commande » sur le modèle du prompt « vendeur », import et rapprochements).
- **D6. Demandes Q9 et Q10** (abonnement ; remboursement ou avoir) : traitées au lot 3, pas au lot 2 (section 1.1 bis).
- **D7. Réglages.** L'écran `/reglages` arrive avec le seul code postal ; les autres réglages (seuils, retard de
  remboursement, vérification) au lot 3. La Sonde garde son code postal jusqu'à son retrait au lot 3.

---

## Tâche 2.1 — Tables `commandes`, `colis`, `articles`

**Fichiers.** À créer : `supabase/migrations/20261203000000_commandes.sql`, `supabase/tests/commandes.test.sql`.

**Contenu.** Tables de la section 3.2, avec les colonnes communes (3.1), les contraintes `check`, les clés étrangères
(`site_id` et `vendeur_id` en `restrict`, `transporteur_id` en `restrict`), `unique (id, commande_id)` sur `colis` et
`articles`, la clé composée `(colis_id, commande_id) → colis(id, commande_id)` en `on delete set null (colis_id)`,
la contrainte « `date_reception` renseignée si et seulement si `statut` vaut `recu` ou `conserve` », les index, le
déclencheur `maj_modifie_le`, les règles d'accès et les droits (3.5). Migration additive.

- [x] **Test qui échoue** (pgTAP) : tables et colonnes présentes ; aucune colonne de statut calculé ni d'échéance (H11) ;
      `anon` ne lit rien ; un second utilisateur ne voit rien ; un article ne peut pas être rattaché au colis d'une
      autre commande ; un article `recu` sans date est refusé ; quantité 0 refusée ; devise « euro » refusée ; supprimer
      une commande supprime ses colis et articles ; supprimer un vendeur utilisé par une commande est refusé.
- [x] Migration, puis `npm run test:db:local` et `npm run test:db` (Supabase local) verts.
- [x] Contrôle « aucune table sans règles d'accès » (requête de la section 3.5).

## Tâche 2.2 — Fonctions `enregistrer_commande` et `marquer_colis_recu`

**Fichiers.** Migration de 2.1 complétée (même lot, pas encore fusionnée), `supabase/tests/commandes.test.sql`.

**Interface.** `enregistrer_commande(donnees jsonb) returns uuid` : crée ou remplace une commande avec ses articles et
ses colis (les articles et colis absents du JSON sont supprimés, les présents mis à jour par `id`, les nouveaux
créés ; le rattachement article → colis se fait par la clé `cle` du colis dans le JSON, reprise dans `colis` de
l'article). Format exact : commentaire en tête de la fonction dans `supabase/migrations/20261203000000_commandes.sql`.
`marquer_colis_recu(colis_id uuid, le date) returns void` : renseigne la réception du colis et passe ses articles
`attendu` à `recu` à cette date. Les deux en `security invoker`.

- [x] **Test qui échoue** : création complète relue à l'identique ; modification qui ajoute, change et retire des lignes ;
      **atomicité** (un article invalide annule toute l'écriture : ni commande ni colis créés) ; un autre utilisateur
      ne peut pas modifier la commande ; `marquer_colis_recu` coche les articles du colis seulement, à la date donnée,
      sans toucher aux articles annulés.
- [x] Fonctions, tests verts.

## Tâche 2.3 — Schéma du formulaire de commande

**Fichiers.** À créer : `src/schemas/commande.ts`, `src/schemas/commande.test.ts`.

**Interface.** `schemaCommande` (zod, valeurs de formulaire en texte comme pour le vendeur) : site et vendeur
(identifiants ; vendeur = site par défaut), numéro, lien (`https://` ou `http://`), date de commande (obligatoire),
montant total et frais de livraison (« 189,90 » ou « 189.90 » → centimes), devise (`^[A-Z]{3}$`, EUR par défaut),
date limite annoncée, notes, articles (au moins un ; désignation non vide ; quantité entière > 0 ; prix ; statut et
date de réception ; exclu de la rétractation ; colis rattaché), colis (transporteur, numéro de suivi, code postal,
adresse de retrait, dates d'expédition, de livraison prévue et de réception). `formulaireCommandeVide`,
`versFormulaireCommande`, messages en français.

- [x] **Test qui échoue** : la commande AR-48213 de la démonstration est acceptée et convertie ; chaque erreur a son
      message (désignation vide, quantité 0, montant « 12,999 », date invalide, lien sans protocole, aucun article) ;
      un article reçu exige sa date.
- [x] Schéma, tests verts.

## Tâche 2.4 — Dépôt : commandes

**Fichiers.** À modifier : `src/donnees/depot.ts`, `depot-memoire.ts`, `depot-supabase.ts`, `contrat-depot.ts`,
`depot-supabase.integration.test.ts`.

**Interface.** `listerCommandes({ archives })` (avec site, vendeur, articles et colis, en une requête),
`lireCommande(id)`, `enregistrerCommande(saisie & { id? })` (appelle `enregistrer_commande`),
`marquerColisRecu(colisId, le)`, `marquerArticle(articleId, statut, dateReception)`, `garderTout(commandeId)`,
`archiverCommande(id, archive)`, `supprimerCommande(id)` (le dialogue liste ce qui part à partir de la commande déjà
chargée). Une colonne `colis.position` garde l'ordre des colis, `ErreurVendeurUtilise`
désormais déclenchée réellement (vendeur utilisé par une commande).

- [x] **Test qui échoue** : suite de contrat partagée (mémoire et Supabase) : création, relecture, modification,
      colis reçu, article reçu puis décoché, « Je garde tout » (lignes reçues → conservées), archivage, suppression en
      cascade, suppression d'un vendeur utilisé refusée.
- [x] Adaptateur mémoire, puis Supabase ; tests d'intégration contre la base locale verts.

## Tâche 2.5 — Conversion en faits et libellés de la commande

**Fichiers.** À créer : `src/donnees/faits.ts` (commande du dépôt → `CommandeFaits`), `src/interface/ecrans/libelles-commande.ts`, et leurs tests.

**Interface.** `versFaits(commande, vendeur)` ; libellés : statut (« Reçue », « Partiellement reçue »…), échéance
(« lun. 21/12/2026 », « Urgent · dans 2 jours », « reportée du samedi 19/12 au lundi 21/12 (week-end) »,
« Origine : Délai légal (14 jours après réception) », « Par prudence, les rappels visent le samedi 19/12 »),
politique résumée, ligne d'article (« Réf. VCV-H-M-BN · Qté 1 · Reçu le 05/12/2026 »), colis (« Reçu le sam.
05/12/2026 · 2 articles »).

- [x] **Test qui échoue** : les textes exacts des maquettes pour les états « reçue avec report », « partiellement
      reçue », « délai dépassé », « vendeur particulier » (« Sans échéance »), « tout conservé », « place de marché à
      deux colis », calculés à la date des maquettes (jeudi 17/12/2026).
- [x] Conversion et libellés, tests verts. Écarts de texte assumés : une seule ligne « Origine : … » quel que soit l'état (la maquette varie d'un état à l'autre), et la politique reprend le libellé des frais de la fiche vendeur.

## Tâche 2.6 — Composants du lot 2

**Fichiers.** À créer dans `src/interface/composants/` : `CarteDeCommande`, `PuceEcheance`, `BlocEcheanceDetaille`,
`JalonSegmente`, `LigneDArticle`, `CaseRecu`, `CarteDeColis`, `BadgeStatut`, avec leur `data-composant`, et un test
`commandes.test.tsx`.

- [x] **Test qui échoue** (jsdom) : chaque composant porte son `data-composant` ; l'urgence associe toujours couleur,
      libellé et icône ; `CaseRecu` se coche au clic et au clavier, cible ≥ 44 px, et propose la date du jour
      modifiable ; `JalonSegmente` annonce son avancement aux lecteurs d'écran.
- [x] Composants, tests verts, `npm run audit:jetons` sans violation.

## Tâche 2.7 — Écran « Commandes »

**Fichiers.** À créer : `src/interface/ecrans/Commandes.tsx` ; route `/commandes` ; onglet « Commandes » activé.

**Contenu.** Filtres « En cours » et « Archivées » (D1) ; cartes de commande (monogramme, vendeur et « vendu par »,
montant, articles, date, statut, colis, puce d'échéance), triées par échéance la plus proche puis par date ; états
vide, chargement, erreur ; « + » mène au formulaire.

- [x] **Test qui échoue** (e2e `commandes`) : la liste de la démonstration reproduit `commandes.html` ; les archivées
      n'apparaissent que sous « Archivées » ; état vide.
- [x] Écran, test vert. Les commandes de démonstration sont chargées dès cette tâche (`chargerCommandesDemonstration`), la date figée au 17/12/2026 par `page.clock`.

## Tâche 2.8 — Écran « Commande »

**Fichiers.** À créer : `src/interface/ecrans/Commande.tsx` ; route `/commandes/:id`.

**Contenu.** En-tête (site, vendeur, date, montant, livraison) ; bloc d'échéance détaillé ; « Je garde tout » (D2) ;
articles avec case « reçu » (date du jour, modifiable) et « Scinder » ; colis avec « Suivre le colis » (lien construit
avec le code postal) et « Code de retrait », « Colis reçu » ; politique du vendeur ; portail de retour et page de la
commande ; « Archiver », « Supprimer » (dialogue qui liste colis et articles, D4) ; message éphémère avec « Annuler »
après une réception.

- [x] **Test qui échoue** (e2e) : critères 2 à 6 du plan ; les états de `commande-detail.html` reproduits avec la
      démonstration.
- [x] Écran, tests verts. « Modifier la date » du message éphémère n'est pas repris : la date se corrige sur la case
      « reçu » de chaque article.

## Tâche 2.9 — Formulaire de commande (Manuel)

**Fichiers.** À créer : `src/interface/ecrans/CommandeFormulaire.tsx` ; routes `/commandes/nouvelle` et
`/commandes/:id/modifier`.

**Contenu.** Site et vendeur par sélecteur avec recherche, avec création d'un vendeur à la volée (nom et domaine, sans
quitter le formulaire) ; champs de la commande ; articles (ajouter, retirer, scinder, rattacher à un colis) ; colis
(ajouter, retirer ; transporteur proposé dès la saisie d'un numéro de suivi, par `numeroReconnu`) ; liste des erreurs ;
dialogue « Abandonner les modifications ? » ; enregistrement en une requête.

- [x] **Test qui échoue** (e2e) : critère 1 (AR-48213, deux articles, un colis) ; vendeur créé à la volée ; transporteur
      proposé pour « 6A12345678901 » ; erreurs de validation ; abandon.
- [x] Écran, tests verts. Le premier colis ajouté reçoit d'office les articles sans colis ; « Scinder » du formulaire
      partage la quantité en deux.

## Tâche 2.10 — Feuille « Ajouter »

**Fichiers.** À créer : `src/interface/ecrans/Ajouter.tsx` (feuille du bas depuis l'onglet « Ajouter », activé).

**Contenu.** Commande, Vendeur, Transporteur ; « Retour » visible mais inactif jusqu'au lot 3.

- [x] **Test qui échoue** (e2e) : l'onglet ouvre la feuille ; chaque entrée mène au bon formulaire.
- [x] Feuille, test vert.

## Tâche 2.11 — Écran « Réglages » (code postal)

**Fichiers.** À créer : `src/interface/ecrans/Reglages.tsx` ; route `/reglages` ; lien depuis « Plus » (D7).

- [x] **Test qui échoue** (e2e) : le code postal enregistré ici est celui des liens de suivi.
- [x] Écran, test vert (cinq chiffres exigés).

## Tâche 2.12 — Démonstration, parcours de bout en bout et captures

**Fichiers.** `e2e/donnees-demonstration.ts` (commandes des maquettes, H14 ; dates déduites des échéances affichées
quand la maquette ne les montre pas) ; `e2e/commandes.spec.ts` ; `e2e/captures.spec.ts` (Commandes, Commande,
formulaire, Ajouter, Réglages en 402 et 375 px, clair et sombre).

- [x] Critères 1 à 6 en bout en bout ; aucun débordement à 375 px ; captures comparées à l'œil aux maquettes
      (`test-results/captures-lot-2/`, maquettes avec `npm run captures`).

## Tâche 2.13 — Clôture

- [x] `npm run verifier`, `npm run test:db:local`, `npm run test:db`, `npm run e2e` : sorties lues et montrées
      (351 tests ; pgTAP 78 ; intégration 19 ; e2e 42 réussis, 11 captures de maquettes ignorées hors `npm run captures`).
- [x] `execute_sql` sur la production après fusion : aucune colonne de statut ni d'échéance dans `commandes`, `colis`,
      `articles` (H11) ; aucune table sans règles d'accès ; fonctions en security invoker, exécutables par `authenticated`
      seul ; `get_advisors` : aucune alerte sur les tables (seule alerte : protection contre les mots de passe divulgués
      désactivée, réglage du compte Supabase).
- [x] `TESTS-IPHONE.md` (section « Lot 2 »), section 11 du plan, état d'avancement, ce détail marqué exécuté.
- [x] Demande de fusion en brouillon **vers `main`** (#8).
- [x] Après fusion (30/11/2026) : déploiement de production du commit `ed48761` prêt ; workflow « Base de données »
      réussi (migration appliquée) ; contrôles ci-dessus.

## Critères d'acceptation (plan, section 8)

1. Saisir la commande AR-48213 (deux articles, un colis) en moins de 3 minutes (estimation).
2. Cocher le colis reçu le 05/12/2026 : la date limite affiche « lun. 21/12/2026 », « reportée du samedi 19/12 au lundi
   21/12 (week-end) », « Origine : délai légal (14 jours après réception) ».
3. « Suivre le colis » ouvre la page du transporteur ; « Code de retrait » ouvre l'adresse enregistrée.
4. « Je garde tout » retire l'échéance.
5. Supprimer une commande affiche la liste des colis (et, au lot 3, des retours) supprimés avec elle.
6. Corriger une date de réception recalcule aussitôt la date limite (T9).

## Estimation

Lot plus gros que le lot 1 côté écrans (trois écrans riches et un formulaire à sous-listes), plus léger côté règles
(déjà écrites). Estimation : 13 tâches, une vingtaine de commits. Risque principal : le formulaire à sous-listes
(articles, colis, rattachement), traité par des sous-composants testés à part.
