# Butoir — recette sur l'iPhone et le PC

Recette manuelle, tenue à jour à chaque lot. Chaque ligne se coche sur l'appareil réel, avec la date et la version
d'iOS ou du navigateur. Une ligne qui échoue reste décochée, avec une note ; elle bloque la clôture du lot.

| | |
|---|---|
| Adresse de production | `https://order-and-return.vercel.app` |
| Compte | le compte unique créé dans Supabase (prérequis b du lot 0) |
| Appareils | iPhone, application installée depuis Safari ; PC, navigateur |

## Lot 0 — Balle traçante

### Installation (critère 1)

- [ ] Dans Safari sur l'iPhone, ouvrir l'adresse de production.
- [ ] Partager → « Sur l'écran d'accueil ». Vérifier que « Ouvrir comme app web » est activé (activé par défaut depuis
      iOS 26, d'après une source tierce : à confirmer ici) → « Ajouter ».
- [ ] L'icône est celle du design (fond graphite, trois segments, barre d'arrêt orange) et le nom affiché est « Butoir ».
- [ ] L'application s'ouvre en plein écran, sans barre d'adresse de Safari.

### Session (critère 2)

- [ ] Dans l'application installée, `/connexion` affiche « Butoir », « E-mail », « Mot de passe », « Se connecter », et
      aucun lien d'inscription.
- [ ] Un mauvais mot de passe affiche « E-mail ou mot de passe incorrect. ».
- [ ] Avec le bon mot de passe, l'écran « Sonde » s'ouvre.
- [ ] Fermer l'application (balayer vers le haut dans le sélecteur d'apps), la rouvrir : la Sonde s'ouvre sans nouvelle
      connexion.
- [ ] Le lendemain, la rouvrir : la session est toujours ouverte. Date : ________

### Données entre appareils (critère 3)

- [ ] Sur l'iPhone, saisir le code postal 69003 → « Enregistrer » → « Enregistré » s'affiche.
- [ ] Sur le PC, ouvrir l'adresse de production, se connecter, recharger la Sonde : 69003 s'affiche.
- [ ] Sur le PC, remplacer par un autre code postal et enregistrer ; sur l'iPhone, fermer et rouvrir l'application : la
      nouvelle valeur s'affiche.

### Hors connexion (critère 4)

- [ ] Ouvrir l'application une fois en ligne, puis activer le mode avion.
- [ ] Rouvrir l'application : elle s'ouvre, affiche « Hors connexion », et aucun écran blanc n'apparaît.
- [ ] Désactiver le mode avion : « Hors connexion » disparaît.

### Inscription impossible (critère 5)

- [ ] Aucun écran de l'application ne propose de créer un compte.
- [x] L'interface de Supabase refuse une inscription (contrôle de la tâche 0.4, fait par Claude). Date : 29/11/2026,
      réponse `422 signup_disabled` « Signups not allowed for this instance ».

### Sauvegarde (critère 6)

- [ ] Après la première nuit, la Sonde affiche « Dernière sauvegarde : aujourd'hui à HH:MM », à l'heure de Paris, et
      aucun bandeau « Sauvegarde en retard ».
- [ ] Contrôle de Claude à 48 heures : les exécutions planifiées de « Sauvegarde » ont tourné seules. Date : ________

### Mise à jour de l'application

- [ ] Après un nouveau déploiement, le bandeau « Nouvelle version disponible » apparaît ; « Mettre à jour » recharge
      l'application sans perdre la session.

## Lot 1 — Vendeurs, transporteurs, socle du design

À faire après la fusion du lot 1 (l'application se met à jour : appuyer sur « Mettre à jour » si le bandeau
« Nouvelle version disponible » apparaît). Les données saisies ici sont réelles : elles restent dans la base.

### Vendeur avec sa politique (critère 1)

- [ ] Onglet « Plus » → « Vendeurs » → « + ».
- [ ] Nom « Altitude Running » ; délai de retour 14 jours ; point de départ « Réception complète » ; retour gratuit
      « Oui » ; modes « Point relais » et « Bureau de poste » ; délai de remboursement 10 jours → « Enregistrer ».
- [ ] La fiche affiche « 14 jours après réception complète », « Retour gratuit (point relais ou bureau de poste) » et
      « Sous 10 jours ».
- [ ] Sur le PC, « Plus » → « Vendeurs » : « Altitude Running » apparaît avec le même résumé.

### Archivage (critère 2)

- [ ] Sur la fiche, « Archiver » : le bandeau « Vendeur archivé le … » apparaît ; le vendeur disparaît de la liste.
- [ ] Bouton « Archivés » de la liste : il y figure ; l'ouvrir → « Réactiver » : il revient dans la liste.

### Transporteur et lien de suivi (critère 3)

- [ ] Le code postal de livraison est renseigné sur la Sonde (onglet « À traiter »).
- [ ] « Plus » → « Transporteurs » → « + » : nom « Mondial Relay », modèle
      `https://suivi.transporteur.exemple/{numero}?cp={code_postal}`, numéro d'essai « 6A12345678901 ».
- [ ] « Tester le lien » ouvre l'adresse avec le numéro et le code postal remplacés (domaine fictif : la page ne
      répond pas, seule l'adresse compte).
- [ ] Un modèle sans `{numero}` est refusé à l'enregistrement : « Le modèle doit contenir {numero} ».

### Thème et largeur (critère 4)

- [ ] Réglages de l'iPhone → Luminosité → Sombre : l'application passe en sombre sans redémarrer ; retour au clair
      de même.
- [ ] Sur un iPhone de 375 points de large (ou Safari du PC réduit à 375 px), aucun libellé n'est tronqué dans
      Vendeurs, la fiche, les deux formulaires, Transporteurs et Plus.
- [ ] Les champs ne zooment pas à la saisie (texte d'au moins 16 px).

## Avance du lot 4 — Vendeur par import IA (onglet « JSON IA »)

À faire après la fusion de cette demande. Utilisez l'IA de votre choix (Claude, ChatGPT…) ; une IA qui ne consulte pas
les sites demande en plus le texte ou une capture des conditions de retour.

### Prompt (exigences E41 à E43)

- [ ] « Plus » → « Vendeurs » → « + » → onglet « JSON IA » : « Enregistrer » est grisé.
- [ ] Saisir l'adresse du site d'un vrai vendeur (sa page d'accueil suffit) → « Copier le prompt » : le bouton devient
      vert, « Prompt copié ».
- [ ] Coller le prompt dans une IA dont la recherche web est activée : il commence par « Vendeur : » suivi de
      l'adresse, demande à l'IA de trouver elle-même les pages des retours, et cite vos transporteurs enregistrés.
- [ ] La réponse donne une adresse dans "source_politique" et des valeurs dans "politique" ; sinon, Butoir affiche
      « La réponse ne contient aucune information sur la politique de retour… ».
- [ ] Si l'IA a écrit des "remarques", elles s'affichent dans « Remarque de l'IA » après la vérification.

### Réponse et pré-remplissage (exigences E44 à E46)

- [ ] Copier toute la réponse de l'IA, revenir dans Butoir, « Coller » (iOS peut afficher une bulle « Coller » à
      toucher ; si le collage est refusé, coller à la main dans le champ) → « Vérifier et pré-remplir ».
- [ ] L'onglet « Manuel » s'ouvre avec « Pré-rempli par l'IA · Source vérifiée le … » ; les champs remplis par l'IA
      ont le fond violet et la pastille « Pré-rempli par l'IA ».
- [ ] Comparer chaque valeur à la page du vendeur, corriger au besoin, puis « Enregistrer » : la fiche affiche la
      politique relue.
- [ ] Si le transporteur n'existe pas encore : « Transporteur inconnu : … » → « Créer » → « Transporteur reconnu ».
- [ ] Coller un texte sans JSON → « Aucun objet JSON trouvé dans la réponse. Recopiez toute la réponse de l'IA. »

### Modification

- [ ] Sur une fiche existante → « Modifier » → « JSON IA » : l'adresse est déjà remplie (source ou site web).
- [ ] Après vérification, « Ce que l'IA change » liste l'ancienne valeur barrée et la nouvelle ; un champ que l'IA
      laisse à `null` garde sa valeur.

## Contrôles automatiques correspondants

| Critère | Contrôle automatique |
|---|---|
| 1 | `e2e/installation.spec.ts` (manifeste, service worker, balises iOS) ; `src/app/manifeste.test.ts` |
| 2 | `e2e/sonde.spec.ts` (connexion refusée puis acceptée, adresse protégée) ; suite de contrat `src/donnees` |
| 3 | `src/donnees/depot-supabase.integration.test.ts` (réglages relus à travers les règles d'accès) |
| 4 | `e2e/sonde.spec.ts` (« hors connexion, l'application s'ouvre et le signale ») |
| 5 | `supabase/tests/socle.test.sql` ; contrôle `POST /auth/v1/signup` de la tâche 0.4 |
| 6 | `scripts/sauvegarde/test-restauration.sh` ; `src/interface/composants/etat-sauvegarde.test.ts` |
| Lot 1, critères 1 à 3 | `e2e/referentiels.spec.ts` ; suite de contrat `src/donnees` (vendeurs, transporteurs) ; `supabase/tests/referentiels.test.sql` |
| Lot 1, critère 4 | `e2e/captures.spec.ts` (aucun débordement en 402 et 375 px, clair et sombre) ; `src/app/theme.test.ts` |
| Import IA du vendeur | `e2e/import-ia-vendeur.spec.ts` ; `src/import-ia/*.test.ts` ; `src/schemas/import-vendeur.test.ts` ; captures `vendeur-json-ia` et `vendeur-pre-rempli` |
