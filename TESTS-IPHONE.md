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
- [ ] Avec le bon mot de passe, l'écran « À traiter » s'ouvre (la Sonde du lot 0 a été retirée au lot 3).
- [ ] Fermer l'application (balayer vers le haut dans le sélecteur d'apps), la rouvrir : « À traiter » s'ouvre sans
      nouvelle connexion.
- [ ] Le lendemain, la rouvrir : la session est toujours ouverte. Date : ________

### Données entre appareils (critère 3)

- [ ] Sur l'iPhone, « Plus » → « Réglages », saisir le code postal 69003 → « Enregistrer » → « Enregistré » s'affiche.
- [ ] Sur le PC, ouvrir l'adresse de production, se connecter, ouvrir « Plus » → « Réglages » : 69003 s'affiche.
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

- [ ] Après la première nuit, « Plus » affiche « Dernière sauvegarde : aujourd'hui à HH:MM », à l'heure de Paris, et
      « À traiter » n'affiche aucun bandeau « Sauvegarde en retard ».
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

- [ ] Le code postal de livraison est renseigné dans « Plus » → « Réglages ».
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

## Lot 2 — Commandes, articles, colis et réceptions

À faire après la fusion du lot 2 (« Mettre à jour » si le bandeau « Nouvelle version disponible » apparaît). Les
données saisies sont réelles : supprimez la commande d'essai à la fin si vous ne la gardez pas.

### Saisir une commande (critère 1)

- [ ] Onglet « Ajouter » → « Commande » (ou onglet « Commandes » → « + »). Chronométrer la saisie : ________
- [ ] Site : choisir un vendeur ; taper un nom inconnu propose « Créer « … » » : le vendeur se crée sans quitter le
      formulaire.
- [ ] Numéro, date, montant, deux articles, « Ajouter un colis » ; le numéro de suivi d'un transporteur qui a un motif
      propose ce transporteur (« (reconnu) »).
- [ ] « Enregistrer » : la fiche s'ouvre, avec ses deux articles et son colis.

### Réception et date limite (critères 2 et 6)

- [ ] Sur un colis attendu, « Marquer reçu » : « Colis reçu le … » apparaît avec « Annuler » ; les articles du colis
      sont « Reçu » à la date du jour.
- [ ] Toucher la date « le … » d'un article : le sélecteur de date de l'iPhone s'ouvre ; choisir une date passée : la
      date limite se recalcule aussitôt.
- [ ] Pour une réception 14 jours avant un samedi, la date limite affiche le lundi, « reportée du samedi … au lundi …
      (week-end) », « Origine : Délai légal (14 jours après réception) » et « Par prudence, les rappels visent le
      samedi … ».

### Liens (critère 3)

- [ ] « Suivre le colis » ouvre la page du transporteur, avec le code postal des réglages si le modèle le demande
      (« Plus » → « Réglages »).
- [ ] « Code de retrait » ouvre l'adresse saisie sur le colis.

### Je garde tout, archiver, supprimer (critères 4 et 5)

- [ ] « Je garde tout » : « Sans échéance », « Tout conservé : plus de rappel ».
- [ ] « Archiver » : « Commande archivée — lecture seule » ; la commande passe sous le filtre « Archivées » ;
      « Désarchiver » la ramène.
- [ ] « Supprimer » : le dialogue liste les colis et les articles supprimés avec la commande ; confirmer.

### Liste et affichage

- [ ] La liste « Commandes » classe les commandes en retard d'abord, puis par échéance ; le bandeau « … a dépassé son
      délai de retour » apparaît s'il y en a une.
- [ ] À 375 points de large et en mode sombre, aucun libellé n'est tronqué sur Commandes, la fiche et le formulaire
      (sauf le nom long du vendeur sur une carte, coupé par « … » comme dans le design).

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

## Lot 3 — Retours, remboursements, « À traiter »

À faire après la fusion du lot 3 (« Mettre à jour » si le bandeau « Nouvelle version disponible » apparaît).
L'application s'ouvre désormais sur « À traiter ». Utiliser une commande réelle à deux articles reçus, ou une commande
d'essai à supprimer à la fin.

### Créer un retour (critère 1)

- [ ] Sur la fiche d'une commande à deux articles reçus, « Créer un retour » : les deux articles sont proposés, aucun
      n'est coché ; « Enregistrer » sans choix affiche « Choisissez au moins un article à retourner. ».
- [ ] Cocher un seul article, choisir un mode de retour, « Enregistrer » : la fiche du retour s'ouvre.
- [ ] Revenir à la commande : l'article est « À retourner », l'autre « Reçu » ; « Retour lié · À déclarer » apparaît ;
      la date limite affichée est celle de l'article restant.
- [ ] « Ajouter » → « Retour » : la liste des commandes ne propose que celles qui ont un article reçu à retourner.

### Étapes et montants (critères 2, 3 et 4)

- [ ] Sur la fiche du retour, « Déclaré au vendeur » : « Envoyer le retour » apparaît avec sa date limite et son origine.
- [ ] « Marquer envoyé » : le remboursement attendu s'affiche (« Au plus tard le … »).
- [ ] « Modifier » : saisir un montant annoncé différent du montant attendu : « Écart : −… € » est signalé.
- [ ] Toucher la date d'une étape : le sélecteur de date de l'iPhone s'ouvre ; décocher une étape la retire.

### « À traiter » (critères 5 et 6)

- [ ] L'accueil affiche la date du jour, puis les sections En retard, Urgent, Bientôt, Colis attendus ; « Plus tard »
      est repliée et s'ouvre d'un appui.
- [ ] La pastille de l'onglet « À traiter » compte les éléments en retard et urgents.
- [ ] Une action (« Je garde tout », « Marquer reçu », « Déclaré au vendeur »…) affiche un message avec « Annuler » ;
      « Annuler » rétablit l'élément.
- [ ] « Plus » → « Réglages » : passer les seuils à 10 et 6 jours, « Enregistrer » : le classement de « À traiter »
      change. Remettre 7 et 2.
- [ ] « Plus » → « Simulation » : choisir une date dans dix jours : les éléments se reclassent, sans bouton d'action ;
      rien n'est enregistré (la pastille ne change pas).

### Listes et affichage

- [ ] « Retours » : filtres « En cours », « Terminés », « Archivés » ; le bandeau signale les retours en retard.
- [ ] « Commandes » : filtres « À retourner » et « Retours en cours ».
- [ ] Fiche d'un vendeur : « N commandes » sous son nom.
- [ ] En mode sombre et sur le PC, aucun texte coupé ni débordement.

## Lot 4 — Import par IA des commandes et des retours

À faire après la fusion du lot 4. Utilisez l'IA de votre choix ; pour une capture d'écran, une IA qui lit les images.
**Corpus :** gardez les réponses de l'IA de ces essais (au moins dix, commandes et retours). Si vous êtes d'accord,
collez-les à Claude : il les anonymise (noms, adresses, numéros) avant de les ajouter au corpus de tests.

### Commande en moins d'une minute (critère 1)

- [ ] Ouvrir un vrai e-mail de confirmation de commande → appui long, « Tout sélectionner », « Copier ».
- [ ] Butoir : « Ajouter » → « Commande » : l'onglet « JSON IA » est ouvert, « Enregistrer » est grisé →
      « Copier le prompt ».
- [ ] Dans l'IA : coller le prompt, puis l'e-mail juste après « Document fourni : » ; envoyer.
- [ ] Copier la réponse ; Butoir : « Coller » (bulle « Coller » d'iOS à toucher, à vérifier) → « Vérifier et
      pré-remplir ».
- [ ] Relire les champs marqués « IA » et le site reconnu ; « Enregistrer ». Durées des trois essais : ______ ,
      ______ , ______ (objectif : moins d'une minute chacun).

### Refus et erreurs (critères 2 et 3)

- [ ] Coller dans l'onglet de la commande une réponse « retour » : « Ce JSON décrit un retour, pas une commande ».
- [ ] Modifier la réponse (prix « 24,90 » avec une virgule, date « 15/12/2026 ») : chaque erreur est listée, avec le
      nom du champ (« Article 1 — Prix unitaire : … »).

### Vendeur ou transporteur inconnu (critère 4)

- [ ] Avec une commande d'un site jamais enregistré : « Site inconnu : … » → « Créer ce vendeur » : la feuille propose
      son nom et son site web ; après création, un bandeau rappelle que sa politique de retour reste à compléter.
- [ ] Transporteur inconnu : « Créer ce transporteur » ; le colis garde son numéro de suivi.

### Modification (critère 5)

- [ ] Sur une commande enregistrée, avec l'e-mail d'expédition : « Modifier » → « JSON IA » → réponse collée :
      « Ce que l'IA change » liste le colis ajouté et les champs complétés ; le numéro et le total ne changent pas si
      l'e-mail ne les donne pas.

### Retour

- [ ] Depuis une commande, « Créer un retour » → « JSON IA » : le prompt cite la commande et ses articles
      retournables ; avec l'e-mail de confirmation du retour, l'article est coché, les étapes et l'étiquette remplies.
- [ ] Depuis « Ajouter » → « Retour » → « JSON IA » : la commande est retrouvée par son numéro ; une commande non
      enregistrée donne « … introuvable parmi les commandes en cours ».

## Contrôles automatiques correspondants

| Critère | Contrôle automatique |
|---|---|
| 1 | `e2e/installation.spec.ts` (manifeste, service worker, balises iOS) ; `src/app/manifeste.test.ts` |
| 2 | `e2e/connexion.spec.ts` (connexion refusée puis acceptée, adresse protégée) ; suite de contrat `src/donnees` |
| 3 | `src/donnees/depot-supabase.integration.test.ts` (réglages relus à travers les règles d'accès) |
| 4 | `e2e/connexion.spec.ts` (« hors connexion, l'application s'ouvre et le signale ») |
| 5 | `supabase/tests/socle.test.sql` ; contrôle `POST /auth/v1/signup` de la tâche 0.4 |
| 6 | `scripts/sauvegarde/test-restauration.sh` ; `src/interface/composants/etat-sauvegarde.test.ts` |
| Lot 1, critères 1 à 3 | `e2e/referentiels.spec.ts` ; suite de contrat `src/donnees` (vendeurs, transporteurs) ; `supabase/tests/referentiels.test.sql` |
| Lot 1, critère 4 | `e2e/captures.spec.ts` (aucun débordement en 402 et 375 px, clair et sombre) ; `src/app/theme.test.ts` |
| Lot 2, critères 1 à 6 | `e2e/commandes.spec.ts` ; `supabase/tests/commandes.test.sql`, `commandes-fonctions.test.sql` ; suite de contrat `src/donnees` (commandes) ; `src/interface/ecrans/libelles-commande.test.ts` |
| Lot 2, affichage | `e2e/captures.spec.ts` (lot 2 : 402 et 375 px, clair et sombre) |
| Import IA du vendeur | `e2e/import-ia-vendeur.spec.ts` ; `src/import-ia/*.test.ts` ; `src/schemas/import-vendeur.test.ts` ; captures `vendeur-json-ia` et `vendeur-pre-rempli` |
| Lot 3, critères 1 à 4 | `e2e/retours.spec.ts` ; `supabase/tests/retours.test.sql`, `retours-fonctions.test.sql` ; suite de contrat `src/donnees` (retours, « Je garde tout ») ; `src/interface/ecrans/libelles-retour.test.ts` |
| Lot 3, critères 5 et 6 | `e2e/a-traiter.spec.ts` ; `src/interface/ecrans/libelles-a-traiter.test.ts` ; `src/domaine/echeances.test.ts` (T38) ; `src/schemas/reglages.test.ts` |
| Lot 3, affichage | `e2e/captures.spec.ts` (lot 3 : 402 et 375 px, clair et sombre, contrôle avec DejaVu Sans) |
| Lot 4, critères 2 à 5 | `e2e/import-ia-commande.spec.ts`, `import-ia-retour.spec.ts` ; `src/import-ia/*.test.ts` (prompts, lecture, rapprochements, analyses, corpus) ; `src/schemas/import-commande.test.ts`, `import-retour.test.ts` |
| Lot 4, affichage | `e2e/captures.spec.ts` (lot 4 : états « JSON IA », 402 et 375 px, clair et sombre, contrôle avec DejaVu Sans) |
