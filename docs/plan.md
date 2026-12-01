# Butoir — plan d'exécution

**Application web installable de suivi des achats en ligne : commandes, colis, retours et remboursements.**

| | |
|---|---|
| Statut | Approuvé par l'utilisateur le 29/11/2026 |
| Version | 1.0 du 29 novembre 2026 |
| Architecture retenue | Vercel (application statique) · Supabase, offre gratuite (compte, base Postgres, règles d'accès par ligne) · GitHub Actions (intégration continue, migrations, sauvegardes, restauration d'essai) |
| Appareils | iPhone (application installée sur l'écran d'accueil) et PC (navigateur) |
| Dépôt | `Dietoreborn/Order-Return` |
| Documents liés | `CLAUDE.md` (règles permanentes) · `docs/cahier-des-charges.md` (demande initiale de l'utilisateur, telle quelle) · `design/` (maquettes et jetons livrés le 29/11/2026, tels quels) · `docs/exploitation.md` (procédures, créé au lot 0) · `TESTS-IPHONE.md` (recette manuelle, créé au lot 0) |
| Lecteurs | L'utilisateur, pour l'approbation et la recette ; les sessions qui exécutent les lots |

## Sommaire

0. [État d'avancement (à lire en premier)](#état-davancement-à-lire-en-premier)
1. [Hypothèses retenues et questions ouvertes](#1-hypothèses-retenues-et-questions-ouvertes)
2. [Architecture](#2-architecture)
3. [Modèle de données](#3-modèle-de-données)
4. [Module de règles](#4-module-de-règles)
5. [Notifications (reportées)](#5-notifications-reportées)
6. [Import par IA](#6-import-par-ia)
7. [Écrans, parcours et design](#7-écrans-parcours-et-design)
8. [Lots](#8-lots)
9. [CLAUDE.md](#9-claudemd)
10. [Risques et parades](#10-risques-et-parades)
11. [Traçabilité exigence → lot](#11-traçabilité-exigence--lot)
12. [Sources](#12-sources)

## Mode d'emploi pour une session d'exécution

1. Lire `CLAUDE.md`, puis ce plan : sections 1 et 2, la section du lot, et les sections qu'elle cite.
2. Détailler le lot tâche par tâche sur le modèle du lot 0 (fichiers, interfaces, test écrit d'abord, commande de vérification, résultat attendu) et soumettre ce détail à l'utilisateur avant d'écrire du code.
3. Exécuter tâche par tâche : test vu en échec, code minimal, test vu en succès, commit.
4. Clore le lot quand ses commandes de vérification ont été lancées et leur sortie lue, `TESTS-IPHONE.md` mis à jour, la colonne « État » de la section 11 mise à jour, et une demande de fusion ouverte en brouillon.

**Statut des informations.** Toute affirmation qui dépend d'une version, d'une offre ou d'un comportement de plateforme porte l'une de ces marques : **Vérifié** (source et date en section 12) ; **Connaissance générale** (non revérifiée) ; **Estimation** ; **À vérifier** (au lot indiqué).


## État d'avancement (à lire en premier)

Tenu à jour à chaque commit : une autre session, ou une autre IA, doit pouvoir reprendre le travail à partir de ce seul
tableau, sans l'historique de la conversation. Dernière mise à jour : **30/11/2026**.

### Où est le code

| | |
|---|---|
| Production | `https://order-and-return.vercel.app`, déployée depuis `main` à chaque fusion ; contient le lot 2 (commit `ed48761`, #8), vérifié le 30/11/2026 |
| `main` | lots 0, 1 et 2, onglet « JSON IA » du vendeur (demandes #3, #4, #6, #7 et #8, fusionnées) |
| Branche en cours | `claude/lot-3-retours`, partie de `main` après la #8 : détail approuvé ; tâches en cours (voir le tableau des lots) |
| À fusionner dans `main` | rien pour l'instant |
| Branche du lot 1 | `claude/pwa-purchase-tracking-plan-753q1p` : terminée, ne plus y travailler |

### Lots

| Lot | État | Détail |
|---|---|---|
| 0 — Balle traçante | fait, en production | recette iPhone : `TESTS-IPHONE.md` ; sauvegardes en attente (ci-dessous) |
| 1 — Règles, design, vendeurs, transporteurs | fait, en production | détail exécuté : `docs/lots/lot-1.md` |
| 2 — Commandes, articles, colis | fait, en production | `docs/lots/lot-2.md` exécuté ; demande #8 fusionnée et vérifiée en production le 30/11/2026 |
| 3 — Retours, remboursements, « À traiter » | fait, en production | `docs/lots/lot-3.md` exécuté ; demande #9 fusionnée et vérifiée en production le 30/11/2026 |
| 3 bis — Abonnement, remboursement ou avoir (Q9, Q10) | reporté | `docs/lots/lot-3-bis.md` rédigé le 30/11/2026 (décisions D1 à D7 en attente) ; reporté à la demande de l'utilisateur (« Gardes ces questions pour plus tard »), à reprendre quand il le demandera |
| 4 — Import par IA | en cours | vendeur fait (avance du lot 4) ; `docs/lots/lot-4.md` (commandes et retours) rédigé le 30/11/2026, approuvé le 30/11/2026 (D1 à D7 telles que proposées). Fait : 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9 (cas fabriqués ; réponses réelles à la recette), 4.10, 4.11. Suivant : fusion de #11 par l'utilisateur, puis contrôle de la production ; recette du lot 4 sur l'iPhone (chronométrage, corpus réel) ; lot 3 bis reporté, lot 5 ensuite |
| 5 à 7 | à faire | |

### Import par IA du vendeur : ce qui existe (pour reprendre commande et retour au lot 4)

- `src/import-ia/prompts.ts` : prompt « vendeur » révisé (modèle TrailRaceAtlas : adresse en tête, méthode, gabarit
  `gabaritVendeur` dont chaque valeur dit quoi écrire). Le bloc commun de la section 6.2 n'est plus dans le code : à
  décider avec l'utilisateur au lot 4 si « commande » et « retour » suivent le même modèle (recommandé).
- `src/import-ia/lecture.ts` : `retirerExemples` (valeurs du gabarit recopiées → null).
- `src/import-ia/lecture.ts` : `extraireObjetJson`, `verifierEnTete` (génériques).
- `src/schemas/import-commun.ts` : champs d'import réutilisables (texte, jours, montant, date, booléen, choix, bloc).
- `src/schemas/import-vendeur.ts`, `src/import-ia/analyse.ts` : modèle à suivre pour `import-commande.ts` et
  `import-retour.ts`.
- `src/import-ia/rapprochement.ts` : vendeur, transporteur, aperçu des changements ; `rapprocherArticles` reste à écrire.
- Composants : `EtapesJsonIa`, `IndicateurDeRapprochement`, `ApercuDesChangements`, `Champ` (`preRempli`).

### En attente de l'utilisateur

- Faire la recette « Lot 2 » de `TESTS-IPHONE.md`.
- Faire la recette « Avance du lot 4 » de `TESTS-IPHONE.md` (premier essai réel réussi : Alltricks, 30/11/2026).
- Trancher Q9 (abonnement) et Q10 (remboursement ou avoir) au lot 3 bis : détail dans `docs/lots/lot-3-bis.md`, reporté à la demande de l'utilisateur.
- Recette iPhone des lots 0 et 1 (`TESTS-IPHONE.md`).
- **À la fin du plan seulement** (demande de l'utilisateur) : phrase `SAUVEGARDE_PHRASE`, déclenchement des workflows
  « Sauvegarde » et « Restauration d'essai » (accord préalable), contrôle des sauvegardes à 48 heures. D'ici là, les
  échecs nocturnes de « Sauvegarde » sont attendus.

### Règles de travail rappelées par l'utilisateur

- Accord de l'utilisateur avant toute création de projet (Supabase, Vercel) et tout déclenchement de workflow.
- Rien n'arrive sur `main` sans une demande de fusion que l'utilisateur fusionne lui-même. Toujours ouvrir une demande
  de fusion vers `main` (jamais vers une autre branche), et vérifier après fusion que le déploiement de production
  contient le travail.
- Aucun secret dans le dépôt ni dans la conversation.

### Journal

| Date | Fait | Commit ou demande |
|---|---|---|
| 29/11/2026 | Lot 0 fusionné et déployé | #3 |
| 30/11/2026 | Lot 1 fusionné et déployé | #4 |
| 30/11/2026 | Onglet « JSON IA » du vendeur (prompt avec l'adresse, pré-remplissage relu) ; fusionné par erreur dans la branche du lot 1 | #5 |
| 30/11/2026 | Section « État d'avancement » ajoutée au plan ; onglet JSON IA fusionné dans `main` | #6 |
| 30/11/2026 | Premier essai réel (Amazon) : l'IA n'a lu aucune page et a renvoyé le site en lien Markdown. Liens Markdown réduits à l'adresse ; avertissement quand la réponse ne contient aucune information de politique | #7 |
| 30/11/2026 | Prompt « vendeur » révisé sur le modèle de TrailRaceAtlas (adresse en tête, méthode de recherche, gabarit explicatif, adresses en clair, "remarques") ; valeurs d'exemple du gabarit ignorées et signalées | #7 |
| 30/11/2026 | #7 fusionnée et vérifiée en production. Essai Alltricks réussi (18 champs pré-remplis). Demandes Q9 (conditions selon l'abonnement) et Q10 (remboursement limité, avoir au-delà) notées pour le lot 3 | branche `claude/lot-2-commandes` |
| 30/11/2026 | Détail du lot 2 rédigé et soumis (`docs/lots/lot-2.md`) | branche `claude/lot-2-commandes` |
| 30/11/2026 | Détail du lot 2 approuvé (« Ok »). Tâche 2.1 : tables `commandes`, `colis`, `articles` (pgTAP 24 tests, 58 au total, base locale et Supabase local) | Lot 2.1, #8 |
| 30/11/2026 | Tâche 2.2 : fonctions `enregistrer_commande(jsonb)` et `marquer_colis_recu(uuid, date)`, security invoker, atomiques (pgTAP 20 tests, 78 au total) | Lot 2.2, #8 |
| 30/11/2026 | Tâche 2.3 : schéma du formulaire de commande (`src/schemas/commande.ts`), aller-retour avec une commande enregistrée | Lot 2.3, #8 |
| 30/11/2026 | Tâche 2.4 : dépôt des commandes (port, mémoire, Supabase), suite de contrat 19 tests verte sur les deux adaptateurs ; colonne `colis.position` ajoutée | Lot 2.4, #8 |
| 30/11/2026 | Tâche 2.5 : conversion en faits (`src/donnees/faits.ts`) et libellés de la commande (bloc d'échéance, en-tête, articles, colis, politique), textes des maquettes au 17/12/2026 | Lot 2.5, #8 |
| 30/11/2026 | Tâche 2.6 : composants puce-echeance, badge-statut, jalon-segmente, bloc-echeance-detaille, ligne-d-article, case-recu, carte-de-colis, carte-de-commande ; bloc d'échéance calculé avec report, prudence et progression | Lot 2.6, #8 |
| 30/11/2026 | Tâche 2.7 : écran « Commandes » (filtres En cours et Archivées, cartes triées par échéance, alerte de délai dépassé, état vide), onglet activé ; commandes de démonstration des maquettes (`e2e/donnees-demonstration.ts`) | Lot 2.7, #8 |
| 30/11/2026 | Tâche 2.8 : écran « Commande » (en-tête, bloc d'échéance, articles avec case reçu et Scinder, colis avec suivi, retrait, Marquer reçu et annulation, politique, liens, Archiver, Supprimer avec la liste de ce qui part) ; e2e des critères 2 à 6 | Lot 2.8, #8 |
| 30/11/2026 | Tâche 2.9 : formulaire de commande Manuel (site et vendeur avec création à la volée, articles avec statut, date, scinder et colis, colis avec transporteur proposé au numéro, liste des erreurs, abandon confirmé) ; e2e critère 1, création de vendeur, erreurs, abandon, modification et scinder | Lot 2.9, #8 |
| 30/11/2026 | Tâche 2.10 : feuille « Ajouter » ouverte par l'onglet (Commande, Vendeur, Transporteur ; Retour inactif jusqu'au lot 3) | Lot 2.10, #8 |
| 30/11/2026 | Tâche 2.11 : écran « Réglages » (code postal de livraison, cinq chiffres) relié depuis « Plus » ; le code postal sert aux liens de suivi | Lot 2.11, #8 |
| 30/11/2026 | Tâche 2.12 : captures du lot 2 (Commandes, trois états de Commande, formulaire, Ajouter, Réglages) en 402 et 375 px, clair et sombre, sans débordement ; comparées aux maquettes, écarts corrigés (date et puce, titres de section, badge d'article, chevron) | Lot 2.12, #8 |
| 30/11/2026 | Tâche 2.13 : clôture du lot 2 (verifier 351 tests, pgTAP 78 en local et sur Supabase local, intégration 19, e2e 42, couverture du domaine 100 % des lignes) ; section 11 et recette iPhone à jour | Lot 2.13, #8 |
| 30/11/2026 | Intégration continue : l'onglet « Commandes » débordait de 2 px avec DejaVu Sans (police du serveur Ubuntu, plus large que SF) ; les libellés d'onglet se coupent désormais par « … » si la place manque. Échec ponctuel du démarrage de Supabase en CI (port 54322 déjà pris), sans lien avec le code | Lot 2.13 (correctif), #8 |
| 30/11/2026 | #8 fusionnée ; production vérifiée (déploiement, migration, H11, règles d'accès, advisors). Écarts du lot 2 ajoutés en 7.7. Détail du lot 3 rédigé et soumis | branche `claude/lot-3-retours` |
| 30/11/2026 | Détail du lot 3 approuvé (« Ok »). Tâche 3.1 : tables `retours` et `retour_articles`, déclencheur de quantité (pgTAP 18 tests, 96 au total) | Lot 3.1, #9 |
| 30/11/2026 | Tâche 3.2 : fonction `enregistrer_retour(jsonb)` (une requête, atomique, quantité contrôlée à la fin de l'écriture), pgTAP 11 tests, 107 au total | Lot 3.2, #9 |
| 30/11/2026 | Tâche 3.3 : schéma du formulaire de retour (`src/schemas/retour.ts`), plafond de quantité par article, D2 (envoyé coche déclaré), avertissements d'ordre | Lot 3.3, #9 |
| 30/11/2026 | Tâche 3.4 : dépôt des retours (port, mémoire, Supabase ; retours lus avec leur commande, D3) ; contrat 23 tests verts sur les deux adaptateurs | Lot 3.4, #9 |
| 30/11/2026 | Tâche 3.5 : retours dans les faits, libellés des retours (six états de la fiche, cartes), cas T38 ; départage du tri de « À traiter » à date égale (section 4.7) | Lot 3.5, #9 |
| 30/11/2026 | Tâche 3.6 : composants element-a-traiter, carte-de-retour, etapes-de-retour, montants-de-retour | Lot 3.6, #9 |
| 30/11/2026 | Tâche 3.7 : écran « Retours » (En cours, Terminés, Archivés ; cartes triées ; bandeau des retards), onglet activé ; démonstration complétée avec les retours des maquettes | Lot 3.7, #9 |
| 30/11/2026 | Tâche 3.8 : écran « Retour » (échéance de l'étape en cours, action principale, étapes datées corrigeables, montants et écart, colis retour avec étiquette, archivage, suppression) ; e2e des critères 2 et 3 | Lot 3.8, #9 |
| 30/11/2026 | Formulaire de retour (Manuel) : routes /retours/nouveau?commande=… et /retours/:id/modifier, articles reçus restants présélectionnables, quantités plafonnées ; depuis « Ajouter », choix de la commande. Fiche de commande : « Créer un retour », retours liés, articles « À retourner », retours dans le dialogue de suppression. Filtres « À retourner » et « Retours en cours ». Critères 1 et 4 couverts en bout en bout. | Lot 3.9, #9 |
| 30/11/2026 | Écran « À traiter » en page d'accueil (/), sections, actions avec « Annuler », pastille ; Sonde retirée ; « Je garde tout » épargne les articles déjà en retour (contrat mémoire et Supabase) | Lot 3.10, #9 |
| 30/11/2026 | Réglages complets (seuils, retard toléré, vérification, code postal), Simulation à date fictive en lecture seule, « N commandes » sur la fiche d'un vendeur ; critère 6 | Lot 3.11, #9 |
| 30/11/2026 | Captures du lot 3 avec contrôle DejaVu Sans ; débordement des étapes d'un retour et dates du formulaire corrigés | Lot 3.12, #9 |
| 30/11/2026 | Clôture du lot 3 : toutes les vérifications vertes, TESTS-IPHONE.md (section « Lot 3 »), section 11 à jour ; #9 prête à fusionner | Lot 3.13, #9 |
| 30/11/2026 | #9 fusionnée ; production vérifiée : déploiement du commit f395931, migration `retours` appliquée, règles d'accès sur les 9 tables (4 règles chacune, journal 1), `anon` sans lecture, fonctions en `security invoker` exécutables par `authenticated` seul, déclencheur de quantité différable ; alertes : protection des mots de passe divulgués désactivée (déjà signalée), index inutilisés (base presque vide). Détail du lot 3 bis rédigé et soumis | branche `claude/lot-3-bis` |
| 30/11/2026 | Lot 3 bis reporté à la demande de l'utilisateur ; détail du lot 4 (import IA des commandes et des retours) rédigé et soumis | branche `claude/lot-4-import-ia` |
| 30/11/2026 | Détail du lot 4 approuvé (« Ok »). Tâche 4.1 : prompts « commande » et « retour » sur le modèle TrailRaceAtlas (gabarits explicatifs, « Document fourni : » à la fin), instantanés, section 6.2 à jour | Lot 4.1, #11 |
| 30/11/2026 | Tâche 4.2 : lecture d'une commande importée (site, vendeur repris du site, en-tête, articles, colis avec date de livraison), toutes les erreurs en français avec le nom des champs | Lot 4.2, #11 |
| 30/11/2026 | Tâche 4.3 : lecture d'un retour importé (commande, articles et transporteur à rapprocher, étapes, colis retour, montant annoncé) | Lot 4.3, #11 |
| 30/11/2026 | Tâche 4.4 : rapprochements (articles d'un retour, commande, articles des colis) et fusion d'une commande en modification, sans rien supprimer ni remplacer | Lot 4.4, #11 |
| 30/11/2026 | Tâche 4.5 : analyse des réponses « commande » et « retour » (refus d'un autre type, toutes les erreurs, rapprochements, fusion, avertissements, champs pré-remplis) | Lot 4.5, #11 |
| 30/11/2026 | Tâche 4.6 : onglet « JSON IA » du formulaire de commande à l'ajout (pré-remplissage marqué, vendeur et transporteur reconnus ou à créer) ; e2e critères 2 à 4 | Lot 4.6, #11 |
| 30/11/2026 | Tâche 4.7 : modification d'une commande par JSON, aperçu des changements lisible ; critère 5 de bout en bout | Lot 4.7, #11 |
| 30/11/2026 | Tâche 4.8 : onglet « JSON IA » du formulaire de retour (depuis une commande, avec son contexte ; depuis « Ajouter », commande retrouvée dans le document) | Lot 4.8, #11 |
| 30/11/2026 | Tâche 4.9 : corpus de douze cas fabriqués rejoués par un test ; réponses réelles à collecter à la recette, anonymisées, avec l'accord de l'utilisateur | Lot 4.9, #11 |
| 30/11/2026 | Tâche 4.10 : captures des états « JSON IA » ; mention « Pré-rempli par l'IA » réduite à « IA » dans les champs étroits | Lot 4.10, #11 |
| 30/11/2026 | Clôture du lot 4 : vérifications vertes (439 tests, import IA 81, e2e), TESTS-IPHONE.md (section « Lot 4 »), section 11 (E41 à E46) ; #11 prête à fusionner | Lot 4.11, #11 |

---

## 1. Hypothèses retenues et questions ouvertes

### 1.1 Questions qui changent le plan (réponse recommandée appliquée)

| # | Question | Réponse recommandée, appliquée dans ce plan |
|---|---|---|
| Q1 | Les notifications sont mises de côté le 29/11/2026 : que devient le moteur de rappels ? | Aucun envoi dans les lots 0 à 6. Les règles qui disent quoi rappeler et quand sont écrites dès le lot 1 et alimentent l'écran « À traiter ». Le canal (Telegram recommandé le 28/11/2026, e-mail, Web Push ou SMS) et la tâche planifiée seront décidés au lot 7, replanifié le moment venu (section 5). |
| Q2 | L'application sert aussi sur PC, mais le design ne couvre que l'iPhone (375 et 402 px de large). Quelle mise en page sur grand écran ? | La même mise en page dans une colonne centrée de 720 px au plus, barre d'onglets comprise, avec des états de survol et de focus clavier. Pas de disposition en deux volets en première version. Une demande complémentaire à l'IA de design est prête si tu veux mieux (section 7.8). |
| Q3 | Nom de l'application ? | **Butoir**, le nom porté par le design (icône, écran de connexion, « À propos »). |
| Q4 | Adresse définitive ? | Le sous-domaine gratuit de Vercel, `butoir.vercel.app` s'il est libre, sinon le nom proposé par Vercel (À vérifier au lot 0), ou ton propre domaine si tu en as un. L'adresse est fixée au lot 0 : l'application installée garde sa session et son stockage par adresse. |
| Q5 | Projet Supabase ? | Un nouveau projet gratuit, dans une région de l'Union européenne (liste des régions À vérifier au lot 0). L'offre gratuite autorise deux projets actifs (Vérifié) : si ton autre projet est actif, celui-ci atteindra le quota. |
| Q6 | Où garder la copie quotidienne de la base ? | Dans les artefacts de GitHub Actions du dépôt privé, chiffrée, conservée 90 jours (durée maximale À vérifier au lot 0), plus un export JSON manuel mensuel que tu ranges dans tes fichiers (lot 6). |
| Q7 | Versionner le cahier des charges et le design ? | Oui : `docs/cahier-des-charges.md` (ta demande, telle quelle) et `design/` (l'archive livrée, telle quelle). Les sessions suivantes en ont besoin, et le conteneur de chaque session est éphémère. |
| Q8 | Quelles clés Supabase ? | Les nouvelles clés « publishable » et « secret » : Supabase annonce que les anciennes clés `anon` et `service_role` fonctionnent jusqu'à la fin de 2026 (Vérifié). |

### 1.1 bis Demandes ajoutées en cours de route (30/11/2026, à trancher au lot indiqué)

Exemples réels de l'utilisateur : Alltricks (politique lue par l'IA le 30/11/2026) et Amazon.

| # | Demande | Réponse recommandée, à confirmer avec l'utilisateur au lot 3 |
|---|---|---|
| Q9 | Le délai ou le coût des retours change selon que l'on est abonné ou non (Alltricks+ : 100 jours au lieu de 30 ; Amazon Prime). | Le vendeur reçoit une « offre d'abonnement » facultative : nom (« Alltricks+ »), « Je suis abonné » oui ou non, et pour les abonnés le délai de retour, la gratuité et le coût du retour. Quand « Je suis abonné » est coché, les échéances et les frais utilisent ces valeurs, et l'écran de la commande dit lesquelles s'appliquent. Le prompt « vendeur » demande ce bloc. Migration additive des vendeurs ; règle et tests dans `src/domaine` d'abord. |
| Q10 | Remboursement seulement dans un délai court ; au-delà, seulement un avoir ou un échange (Alltricks : remboursement dans le délai légal de 14 jours, avoir ou échange jusqu'à 30 jours). | La politique distingue deux délais : « remboursement possible jusqu'à » (par défaut le délai de retour) et « avoir ou échange jusqu'à ». La commande affiche les deux dates ; l'urgence suit la date de remboursement tant qu'elle n'est pas passée, puis celle de l'avoir. Au lot 3, un remboursement se note « sur le moyen de paiement » ou « en avoir » (montant, date d'expiration éventuelle). Le prompt « vendeur » demande les deux délais. Règle et tests dans `src/domaine` d'abord, avec le cas Alltricks. |

En attendant : pour un vendeur comme Alltricks, le délai de retour saisi est celui du droit qui compte pour l'utilisateur (14 jours pour être remboursé), et l'autre délai va dans les notes.

### 1.2 Hypothèses (l'option la plus simple compatible avec le cahier des charges)

| # | Hypothèse |
|---|---|
| H1 | Un seul compte, créé à la main dans le tableau de bord de Supabase (e-mail et mot de passe, confirmé d'office), puis inscriptions fermées par le réglage « Allow new users to sign up » (Vérifié : « only existing users can sign in »). Pas de lien magique ni de réinitialisation par e-mail : un lien ouvert depuis Mail s'ouvre dans Safari, pas dans l'application installée, qui a son propre stockage (rapports WebKit ; Connaissance générale pour les versions récentes d'iOS). |
| H2 | Pas d'écriture hors connexion. L'enveloppe de l'application s'ouvre hors connexion grâce au service worker et affiche « Hors connexion » ; la consultation hors ligne des données reste « plus tard ». |
| H3 | Montants stockés en centimes entiers, convertis depuis le JSON (nombre décimal à point) par arrondi au centime, affichés au format `12,90 €` (espace insécable). |
| H4 | Dates métier : type `date` en base, échangées en texte `AAAA-MM-JJ` (l'interface REST de Supabase les renvoie en texte : Connaissance générale, test au lot 0), manipulées par le module de dates en arithmétique entière. « Aujourd'hui » est la date civile à Paris. |
| H5 | Jours fériés : les onze jours fériés nationaux de France métropolitaine. Ceux de l'Alsace et de la Moselle (Vendredi saint, 26 décembre) ne sont pas comptés. |
| H6 | Délai commercial « à compter de l'expédition » : on prend la date d'expédition du colis de l'article (champ `date_expedition` ajouté au colis). Si elle est inconnue, on prend la date de commande, par prudence, et l'écran le signale. |
| H7 | La politique commerciale s'applique aussi aux articles exclus du droit de rétractation ; un article qui ne se retourne pas du tout se marque « conservé ». |
| H8 | La politique qui s'applique est celle du vendeur de la commande (le vendeur tiers sur une place de marché) ; celle du site est affichée pour information. Un vendeur sans délai commercial renseigné n'a que le délai légal ; un particulier sans délai commercial n'a aucune date limite (« Sans échéance »). |
| H9 | Délai légal d'une commande à plusieurs articles : calculé sur les articles non annulés et non exclus. L'arrivée tardive d'un article exclu ne retarde donc pas l'échéance (lecture prudente). |
| H10 | Un article peut être retourné en partie : sa quantité encore « concernée » est sa quantité moins les quantités déjà dans des retours. « Je garde tout » marque « conservées » les lignes reçues, pour leur quantité restante. |
| H11 | Les statuts et les échéances ne sont jamais stockés. Seuls les faits le sont (statuts d'articles, dates, étapes, montants), et tout se recalcule à chaque affichage. |
| H12 | Supprimer une commande supprime en cascade ses articles, colis et retours, après une confirmation qui les liste ; archiver remplit `archive_le`. Un vendeur ou un transporteur déjà utilisé ne se supprime pas (clé étrangère `restrict`) : il s'archive. |
| H13 | Seuils de l'écran « À traiter » : les délais de rappel (7 et 2 jours par défaut, ou ceux du vendeur) classent les éléments en « Bientôt » (au plus 7 jours) et « Urgent » (au plus 2 jours), comme dans le design. |
| H14 | Données de démonstration : celles des maquettes (jeudi 17 décembre 2026), reconstituées dans un fichier pour les tests de bout en bout et la comparaison avec le design, avec des domaines fictifs en `.exemple` (le design affiche `altitude-running.fr` ; le jeu de démonstration ne vise aucun site réel). |
| H15 | Français uniquement ; formats du design : `08/12/2026`, `mar. 08/12/2026`, `12,90 €`, chiffres tabulaires. |
| H16 | Le design fait foi pour l'apparence ; le cahier des charges fait foi pour les règles. Tout écart est consigné en section 7.7. |
| H17 | Une adresse par objet (`/commandes/:id`…) : utile sur PC, et pour les liens des futurs rappels. |
| H18 | Devise : euro par défaut. Une autre devise se saisit en code ISO, sans conversion ; le montant attendu d'un retour est dans la devise de sa commande. |
| H19 | Aucune mesure d'audience et aucun service tiers en dehors de Vercel, Supabase et GitHub. |
| H20 | Une écriture qui touche plusieurs tables (commande avec ses articles et ses colis, retour avec ses articles, réception d'un colis, import JSON complet) passe par une fonction Postgres appelée en une seule requête, pour rester atomique ; elle s'exécute avec les droits de l'utilisateur, donc sous les règles d'accès. |

---

## 2. Architecture

### 2.1 Décision

Trois architectures ont été comparées le 28/11/2026 avec les notifications, puis le 29/11/2026 sans elles. Choix de l'utilisateur, le 29/11/2026 : **option 2, Vercel et Supabase gratuit avec des filets de sécurité dans GitHub Actions**, pour une utilisation sur iPhone et sur PC.

| Option | Résumé | Décision |
|---|---|---|
| 1. Tout dans l'iPhone, comme Balise | Stockage local, export manuel | Écartée : un seul appareil (incompatible avec le PC), pas de compte, sauvegarde manuelle seulement |
| **2. Vercel + Supabase gratuit + GitHub Actions** | Aucun serveur à écrire ni à administrer | **Retenue** : remplit les exigences de sécurité et de sauvegarde, réutilise Atlas et Balise, ne coûte rien, et permet de passer à Supabase Pro (25 $ par mois, Vérifié) sans changer le code |
| 3. VPS + PocketBase | Données chez soi, sans offre gratuite | Écartée : administration du serveur, et suivi des mises à jour d'un logiciel encore en version 0.x |

### 2.2 Schéma

```mermaid
flowchart LR
  subgraph Appareils
    I["iPhone : application installée"]
    P["PC : navigateur"]
  end
  subgraph Vercel
    V["Fichiers statiques : HTML, JavaScript, CSS, service worker, manifeste"]
  end
  subgraph Supabase["Supabase, offre gratuite"]
    A["Authentification : e-mail et mot de passe, inscriptions fermées"]
    R["Interface REST et fonctions d'écriture groupée"]
    D[("Postgres : tables à règles d'accès par ligne")]
  end
  subgraph GitHub
    G["Dépôt Order-Return"]
    CI["Intégration continue : types, lint, tests, construction, tests de la base"]
    M["Migrations, appliquées à la fusion sur main"]
    S["Sauvegarde quotidienne : maintien en activité, copie, chiffrement, artefact"]
    T["Restauration d'essai hebdomadaire"]
  end
  I -- HTTPS --> V
  P -- HTTPS --> V
  I -- "clé publishable + jeton de session" --> A
  P -- "clé publishable + jeton de session" --> A
  I --> R
  P --> R
  R --> D
  G -- "poussée sur main" --> V
  G --> CI
  G --> M --> D
  S -- "session pooler, IPv4" --> D
  S --> T
  S -- "journal des sauvegardes" --> D
```

### 2.3 Composants

Les versions sont figées au lot 0 par `package-lock.json` ; une mise à jour majeure est un changement à part, avec ses tests.

| Composant | Rôle | Technologie | Version ou offre (Vérifié sur le registre npm le 29/11/2026, sauf mention) |
|---|---|---|---|
| Construction | Serveur de développement, construction | Vite, `@vitejs/plugin-react` | 8.4.0 ; 6.3.0 (exige Vite 8) |
| Interface | Écrans et composants | React, React DOM | 19.3.1 |
| Langage | Typage strict | TypeScript | 6.0.3. La 7.0.2 est publiée, mais `typescript-eslint` 8.74.0 exige une version inférieure à 6.1 |
| Styles | Jetons du design | Tailwind CSS 4, `@tailwindcss/vite` | 4.3.5 |
| Composants de base | Dialogues, feuilles, interrupteurs accessibles | shadcn/ui, code copié dans le dépôt | outil `shadcn` 4.23.1 |
| Icônes | Icônes Lucide du design | `lucide-react` | 1.84.0 |
| Installation | Manifeste, service worker, précache | `vite-plugin-pwa` | 2.0.0 (accepte Vite 8) |
| Icônes de l'application | PNG produits depuis `design/icone/icone.svg` | `@vite-pwa/assets-generator` | 2.0.0 |
| Navigation | Une adresse par objet, typée | `@tanstack/react-router`, `@tanstack/router-plugin` | 1.170.46 ; 1.170.0 |
| Accès aux données | Cache, rechargement, états de chargement | `@tanstack/react-query` | 5.108.4 |
| Formulaires | Saisie et validation | `react-hook-form`, `@hookform/resolvers` | 7.92.0 ; 7.0.9 (accepte zod 4) |
| Schémas | Validation partagée : formulaires, import IA, export | zod | 4.6.7 |
| Client Supabase | Compte et données | `@supabase/supabase-js` | 2.119.2 |
| Outil Supabase | Base locale, migrations, tests, copie | `supabase` (ligne de commande) | 3.4.0 |
| Tests | Règles, schémas, import | Vitest | 5.1.2 |
| Tests de bout en bout | Parcours, captures d'écran | `@playwright/test` | 1.65.1. La session cloud fournit Chromium avec Playwright 1.63.0 : voir `CLAUDE.md` |
| Qualité | Lint, mise en forme | ESLint, `typescript-eslint`, Prettier | 10.16.0 ; 8.74.0 ; 3.10.1 |
| Exécution | Construction et outils | Node.js | 22, comme Balise. Fin de maintenance en avril 2027 (Connaissance générale) : à réévaluer avant |
| Hébergement de l'interface | Fichiers statiques, HTTPS, certificats | Vercel, offre Hobby | Gratuite, réservée à un usage personnel non commercial (Connaissance générale) |
| Données | Compte, base, règles d'accès | Supabase, offre gratuite | Pause après 7 jours de faible activité, aucune sauvegarde téléchargeable, 0,5 Go de base, deux projets actifs (Vérifié) |
| Automatisation | Intégration continue, migrations, sauvegardes | GitHub Actions | Tâches planifiées sans horaire garanti (Connaissance générale) |

### 2.4 Organisation du code

Le métier reste indépendant de l'interface et du stockage : `src/domaine` n'importe ni React, ni Supabase, ni les fonctions du navigateur. L'accès aux données passe par une interface unique, `DepotDonnees`, avec deux adaptateurs justifiés : Supabase en production, mémoire pour les tests, le développement et les tests de bout en bout.

```text
Order-Return/
├── CLAUDE.md                       règles permanentes (section 9)
├── TESTS-IPHONE.md                 recette manuelle sur iPhone et PC
├── docs/
│   ├── plan.md                     ce document
│   ├── cahier-des-charges.md       demande initiale, telle quelle
│   └── exploitation.md             procédures : création, secrets, restauration, incidents
├── design/                         archive du design, telle quelle (source visuelle, ne pas modifier)
├── index.html  vite.config.ts  vitest.config.ts  playwright.config.ts  vercel.json
├── package.json  package-lock.json  .nvmrc  tsconfig.json  eslint.config.js  .prettierrc
├── public/icons/                   icônes PNG produites depuis design/icone/icone.svg (versionnées)
├── src/
│   ├── domaine/                    règles pures et leurs tests (section 4)
│   ├── schemas/                    schémas zod : formulaires, import IA, export JSON
│   ├── donnees/                    port DepotDonnees, adaptateurs supabase et memoire, suite de contrat
│   ├── import-ia/                  prompts, lecture tolérante, rapprochement, aperçu (section 6)
│   ├── interface/
│   │   ├── theme/                  tokens.css (copie exacte de design/tokens.css), theme.css (@theme inline)
│   │   ├── composants/             les composants du design (section 7.3)
│   │   └── ecrans/                 un fichier par écran (section 7.2)
│   ├── app/                        racine de composition, configuration, routeur, service worker, mise à jour
│   └── main.tsx
├── supabase/
│   ├── config.toml
│   ├── migrations/                 AAAAMMJJHHMMSS_nom.sql, additives
│   ├── tests/                      tests pgTAP des tables et des règles d'accès
│   └── seed.sql                    jeu de démonstration pour la base locale
├── scripts/
│   ├── base-locale.sh              Postgres local simplifié quand Docker manque (section 2.6)
│   └── sauvegarde/                 copier.sh, restaurer.sh, test-restauration.sh
├── e2e/                            tests de bout en bout Playwright, adaptateur mémoire
└── .github/
    ├── dependabot.yml
    └── workflows/                  ci.yml, base-de-donnees.yml, sauvegarde.yml, restauration.yml
```

### 2.5 Méthode d'installation de l'application

- **Outil.** `vite-plugin-pwa` 2.0.0 (Vérifié), en mode `prompt` comme Balise : une nouvelle version s'annonce par un bandeau « Nouvelle version disponible » et ne s'installe qu'après un appui, pour ne pas recharger l'écran au milieu d'une saisie.
- **Manifeste.** Exporté par `src/app/manifeste.ts` et testé : `name` et `short_name` « Butoir », `lang` « fr », `display` « standalone », `start_url`, `scope` et `id` « / », `background_color` et `theme_color` `#FFFFFF`, icônes 192 et 512 px, plus une icône 512 px « maskable ».
- **Icônes.** Produites une fois depuis `design/icone/icone.svg` par `@vite-pwa/assets-generator` : 180 px pour iOS (`apple-touch-icon`), 192, 512 et 512 « maskable ». Elles sont versionnées dans `public/icons/`.
- **`index.html`.** On y place :
  - `viewport-fit=cover` ;
  - `theme-color` clair (`#FFFFFF`) et sombre (`#000000`), selon `prefers-color-scheme` ;
  - `apple-mobile-web-app-capable` et `apple-mobile-web-app-title` « Butoir » ;
  - le lien `apple-touch-icon`.

  Les zones sûres passent par `env(safe-area-inset-*)`. Les classes `safe-top` et `safe-bottom` des maquettes ne servent qu'au cadre de présentation.
- **Précache.** L'enveloppe de l'application est mise en précache (HTML, JavaScript, CSS, icônes). Les requêtes vers Supabase ne sont jamais mises en cache : les données restent toujours fraîches (H2).
- **Installation sur l'iPhone.** Partager → « Sur l'écran d'accueil » → laisser « Ouvrir comme app web » activé → « Ajouter ». Depuis iOS 26, ce réglage est activé par défaut (source tierce, OneSignal : À vérifier au lot 0 sur ton iPhone). L'écran « Installation » du design guide ces étapes quand l'adresse est ouverte dans Safari (lot 5).
- **Sur PC.** L'application s'utilise dans le navigateur. L'installation depuis Chrome ou Edge reste possible, mais n'est pas exigée.

### 2.6 Déploiement

- **Interface.** Un projet Vercel est relié au dépôt GitHub, comme pour Balise.
  - Construction : `npm run build` ; sortie : `dist` ; installation : `npm ci`.
  - Variables d'environnement, en production et en aperçu : `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`. Cette clé est publique par conception (Vérifié, documentation Supabase).
  - Chaque poussée sur `main` déploie la production ; chaque demande de fusion reçoit une adresse d'aperçu.
  - Les aperçus utilisent la même base que la production : ils servent à relire l'interface. Une fonction qui dépend d'une migration non encore appliquée se teste sur la base locale.
- **Base.**
  - Les migrations de `supabase/migrations` sont appliquées en production par le workflow `base-de-donnees.yml`, à chaque poussée sur `main` qui modifie ce dossier, avec `supabase db push --db-url` (commande exacte À vérifier au lot 0).
  - Règle : une migration est additive, compatible avec la version précédente de l'interface, et n'est jamais modifiée après sa fusion. L'ordre d'arrivée entre le déploiement Vercel et la migration n'a donc pas d'importance.
- **Tests de la base.**
  - Dans l'intégration continue : Supabase local (`supabase start`, Docker) et `supabase test db` (tests pgTAP).
  - Dans une session cloud, Docker n'a pas de démon actif (constaté le 29/11/2026 ; `dockerd` est présent, son démarrage est À vérifier au lot 0). Repli : `scripts/base-locale.sh`. Ce script démarre le PostgreSQL 16 présent dans la session, charge une imitation minimale du schéma `auth` de Supabase (table `auth.users`, fonction `auth.uid()` qui lit `request.jwt.claims`, rôles `anon` et `authenticated`), applique les migrations et lance les tests pgTAP. L'extension pgTAP s'installe par le paquet `postgresql-16-pgtap` (À vérifier au lot 0).
- **Secrets GitHub** (Settings → Secrets and variables → Actions) :
  - `SUPABASE_DB_URL` : chaîne de connexion « Session pooler », mot de passe de la base compris. Le pooler partagé est le seul accès en IPv4 et c'est celui des réseaux qu'on ne contrôle pas (Vérifié) ; les machines de GitHub Actions n'ont pas d'IPv6 (Connaissance générale).
  - `SAUVEGARDE_PHRASE` : phrase de passe de chiffrement des copies, gardée aussi dans ton gestionnaire de mots de passe.
  - Variables, non secrètes : `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`.
- **Reproductibilité.** Tout part du dépôt : `npm ci && npm run build` pour l'interface, `supabase db push` pour la base, les workflows pour le reste. Les quelques gestes manuels (création des projets, compte, fermeture des inscriptions, secrets) sont décrits pas à pas dans `docs/exploitation.md` (lot 0).

### 2.7 Exploitation

- **Sauvegarde quotidienne (`sauvegarde.yml`).** Elle tourne chaque nuit à 03:17 temps universel, et à la demande. Étapes :
  1. Appel de la fonction `ping()` par l'interface REST, avec la clé publishable. La documentation de Supabase juge suffisantes quelques requêtes par jour pour éviter la mise en pause (Vérifié).
  2. Copie des données du schéma `public` par `supabase db dump --data-only` à travers le session pooler, plus le comptage des lignes par table (`comptes.json`).
  3. Archive compressée et chiffrée par `gpg --symmetric --cipher-algo AES256` avec `SAUVEGARDE_PHRASE`.
  4. Dépôt de l'archive en artefact `sauvegarde-AAAA-MM-JJ`, conservé 90 jours (À vérifier).
  5. Écriture d'une ligne dans `journal_sauvegardes`.
- **Restauration d'essai hebdomadaire (`restauration.yml`).** Elle tourne chaque dimanche à 04:41 temps universel, et à la demande. Étapes :
  1. Téléchargement du dernier artefact, puis déchiffrement.
  2. Démarrage de Supabase local et application des migrations du dépôt.
  3. Chargement des données en mode `session_replication_role = replica` (sans déclencheurs ni contrôles de clés étrangères ; ce mode est-il déjà dans la copie ? À vérifier au lot 0).
  4. Comparaison des comptes de lignes avec `comptes.json`, puis ligne « restauration » dans le journal.

  C'est donc l'artefact réel qui est restauré chaque semaine.
- **Alerte.**
  - Un échec de workflow planifié envoie un e-mail de GitHub (Connaissance générale : il va à la personne qui a modifié la planification en dernier).
  - Dans l'application : « Dernière sauvegarde » dans « Plus », et un bandeau « Sauvegarde en retard » sur « À traiter » quand la dernière sauvegarde réussie date de plus de 48 heures. Si la tâche cesse de tourner sans échouer, le bandeau le montre quand même.
  - Supabase prévient aussi par e-mail une semaine avant une mise en pause (Vérifié).
- **Mise en pause malgré tout.** Remise en service en un clic dans le tableau de bord, possible pendant 90 jours (Vérifié), procédure dans `docs/exploitation.md`. Les données ne sont pas perdues.
- **Mises à jour.**
  - Dependabot ouvre chaque semaine des demandes de fusion groupées (npm et actions GitHub), que l'intégration continue teste.
  - Supabase, Vercel et GitHub gèrent les correctifs de leurs plateformes, le HTTPS et le renouvellement des certificats. Pour un domaine personnel, Vercel émet lui-même le certificat (Connaissance générale).
- **Restauration réelle** (base perdue ou projet supprimé), décrite dans `docs/exploitation.md` :
  1. Créer un nouveau projet et appliquer les migrations.
  2. Recréer le compte.
  3. Charger la copie déchiffrée.
  4. Réattribuer les lignes au nouveau compte : `update … set proprietaire = '<nouvel identifiant>'` dans chaque table.
  5. Mettre à jour les variables de Vercel et de GitHub.
- **Sortie de l'offre gratuite.** Passer l'organisation à Supabase Pro (25 $ par mois, Vérifié) supprime la pause et ajoute 7 jours de sauvegardes ; aucun code ne change.

### 2.8 Sécurité

- **Compte.** Un seul utilisateur, inscriptions fermées (H1), mot de passe long tiré d'un gestionnaire de mots de passe. La double authentification n'est pas prévue en première version.
- **Données.**
  - Toutes les tables ont des règles d'accès par ligne réservées à leur propriétaire (section 3.5).
  - Le rôle `anon` n'a accès à aucune table : il ne peut qu'appeler la fonction `ping()`.
  - Des tests pgTAP prouvent ces règles, et l'outil `get_advisors` de Supabase ne doit signaler aucune alerte de sécurité.
- **Secrets.**
  - La clé publishable vit dans l'interface (publique par conception).
  - La clé secrète n'est utilisée nulle part.
  - Le mot de passe de la base et la phrase de chiffrement ne vivent que dans les secrets de GitHub. `.env*` est ignoré par git.
  - Rotation : `docs/exploitation.md`.
- **En-têtes HTTP** (`vercel.json`), repris de Balise :
  - `X-Robots-Tag: noindex, nofollow` ;
  - `Referrer-Policy: no-referrer` ;
  - `X-Content-Type-Options: nosniff` ;
  - `X-Frame-Options: DENY` ;
  - `Permissions-Policy` restrictive ;
  - en plus, une politique de sécurité du contenu : `default-src 'self'; connect-src 'self' https://<projet>.supabase.co; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'` (À vérifier au lot 0 avec le service worker).
- **Minimisation.** Aucun moyen de paiement ni adresse postale complète : seul le code postal de livraison est stocké.

---

## 3. Modèle de données

### 3.1 Conventions

- Tables du schéma `public`. Colonnes communes à toutes les tables, sauf `reglages` et `journal_sauvegardes` :
  - `id uuid primary key default gen_random_uuid()` ;
  - `proprietaire uuid not null default auth.uid() references auth.users(id) on delete cascade` ;
  - `cree_le timestamptz not null default now()` ;
  - `modifie_le timestamptz not null default now()`, mis à jour par le déclencheur `maj_modifie_le`.
- Les valeurs énumérées sont en `text` avec une contrainte `check (… in (…))`, plus simples à faire évoluer qu'un type énuméré.
- Les montants sont en `integer`, en centimes, avec `check (… >= 0)`. Les dates métier sont en `date` ; les horodatages techniques, en `timestamptz`.
- Noms en français sans accents : `snake_case` en base, `camelCase` dans le code ; la conversion se fait dans l'adaptateur Supabase.

### 3.2 Tables

**`vendeurs`** : liste paramétrable des vendeurs et des sites.

| Champ | Type | Contraintes | Rôle |
|---|---|---|---|
| `nom` | text | non nul, non vide | Nom affiché ; clé de rapprochement |
| `site_web` | text | | Adresse du site |
| `domaine` | text | normalisé par `normaliserDomaine` (section 4.2) | Rapprochement de l'import |
| `nature` | text | `boutique`, `place_de_marche`, `vendeur_tiers`, `particulier` ; défaut `boutique` | |
| `delai_retour_jours` | integer | ≥ 0 | Délai commercial |
| `depart_delai` | text | `commande`, `expedition`, `reception_article`, `reception_complete` ; obligatoire si `delai_retour_jours` est renseigné | Point de départ du délai commercial |
| `droit_retractation_legal` | boolean | non nul, défaut vrai ; l'interface propose faux pour un particulier | |
| `retour_gratuit` | boolean | nul = inconnu | |
| `cout_retour_centimes` | integer | ≥ 0 | |
| `modes_retour` | text[] | défaut `{}` ; valeurs parmi `point_relais`, `bureau_de_poste`, `magasin`, `enlevement` | |
| `delai_envoi_jours` | integer | ≥ 0 | Délai d'envoi accordé après la déclaration |
| `delai_remboursement_jours` | integer | ≥ 0 | Délai de remboursement annoncé |
| `lien_portail_retour` | text | | Portail de retour ou « renoncer au contrat ici » |
| `service_client_email`, `service_client_telephone`, `service_client_page` | text | | |
| `transporteur_habituel_id` | uuid | → `transporteurs(id)`, `on delete set null` | |
| `delais_rappel_jours` | integer[] | chaque valeur > 0 | Seuils propres au vendeur |
| `notes` | text | | |
| `politique_source_url` | text | | Source de la politique de retour |
| `politique_verifiee_le` | date | | Date de vérification de la source |
| `archive_le` | timestamptz | nul = actif | |

Index : `(proprietaire, domaine)`, `(proprietaire, nom)`.

**`transporteurs`**

| Champ | Type | Contraintes | Rôle |
|---|---|---|---|
| `nom` | text | non nul, non vide | |
| `modele_url_suivi` | text | contient `{numero}` ; `{code_postal}` facultatif | Lien de suivi construit |
| `motif_numero` | text | expression régulière valide (contrôlée par zod) | Proposer le transporteur d'après le numéro |
| `service_client` | text | | |
| `notes` | text | | |
| `archive_le` | timestamptz | | |

**`commandes`**

| Champ | Type | Contraintes | Rôle |
|---|---|---|---|
| `site_id` | uuid | non nul, → `vendeurs(id)`, `on delete restrict` | Site où la commande a été passée |
| `vendeur_id` | uuid | non nul, → `vendeurs(id)`, `on delete restrict` | Vendeur dont la politique s'applique (H8) ; identique au site par défaut |
| `numero` | text | | Numéro de commande |
| `lien` | text | | Page de la commande sur le site |
| `date_commande` | date | non nul | |
| `montant_total_centimes` | integer | ≥ 0 | Montant total payé |
| `frais_livraison_centimes` | integer | ≥ 0 | |
| `devise` | text | non nul, défaut `EUR`, `^[A-Z]{3}$` | |
| `date_limite_annoncee` | date | | Remplace le délai commercial (section 4.4) |
| `notes` | text | | |
| `archive_le` | timestamptz | | |

Index : `(proprietaire, date_commande desc)`, `(proprietaire, numero)`.

**`colis`** : un ou plusieurs par commande.

| Champ | Type | Contraintes | Rôle |
|---|---|---|---|
| `commande_id` | uuid | non nul, → `commandes(id)`, `on delete cascade` | |
| `transporteur_id` | uuid | → `transporteurs(id)`, `on delete restrict` | |
| `numero_suivi` | text | | |
| `code_postal` | text | | Remplace celui des réglages pour ce colis |
| `url_retrait` | text | | QR code ou code de retrait |
| `date_expedition` | date | | Départ du délai commercial « à l'expédition » (H6) |
| `date_livraison_prevue` | date | | |
| `date_reception` | date | | |

Contrainte `unique (id, commande_id)` : cible des clés étrangères composées ci-dessous.

**`articles`**

| Champ | Type | Contraintes | Rôle |
|---|---|---|---|
| `commande_id` | uuid | non nul, → `commandes(id)`, `on delete cascade` | |
| `colis_id` | uuid | `(colis_id, commande_id)` → `colis(id, commande_id)`, `on delete set null (colis_id)` | Un article ne peut être que dans un colis de sa propre commande |
| `position` | integer | non nul, défaut 0 | Ordre d'affichage |
| `designation` | text | non nul, non vide | |
| `reference` | text | | |
| `variante` | text | | Taille, couleur |
| `quantite` | integer | non nul, défaut 1, > 0 | |
| `prix_unitaire_centimes` | integer | ≥ 0 | |
| `statut` | text | `attendu`, `recu`, `annule`, `conserve` ; défaut `attendu` | `annule` couvre « annulé ou jamais livré » |
| `date_reception` | date | renseignée si et seulement si `statut` vaut `recu` ou `conserve` | |
| `exclu_retractation` | boolean | non nul, défaut faux | |

Contrainte `unique (id, commande_id)`. Une ligne livrée en plusieurs fois se scinde : l'action « Scinder » crée une seconde ligne de même désignation et répartit la quantité.

**`retours`** : plusieurs possibles par commande.

| Champ | Type | Contraintes | Rôle |
|---|---|---|---|
| `commande_id` | uuid | non nul, → `commandes(id)`, `on delete cascade` | |
| `numero_retour` | text | | |
| `motif` | text | | Facultatif |
| `mode_retour` | text | parmi les modes de retour | |
| `declare_le` | date | | Étape « déclaré au vendeur » |
| `envoye_le` | date | renseignée seulement si `declare_le` l'est | Étape « envoyé » |
| `email_remboursement_le` | date | | Étape « e-mail de remboursement reçu » |
| `remboursement_verifie_le` | date | | Étape « remboursement vérifié sur mon compte » |
| `transporteur_id` | uuid | → `transporteurs(id)`, `on delete restrict` | Colis retour |
| `numero_suivi` | text | | |
| `url_etiquette` | text | | Étiquette ou QR code de dépôt |
| `date_limite_envoi` | date | | Date limite d'envoi indiquée par le vendeur |
| `montant_attendu_saisi_centimes` | integer | ≥ 0 | Remplace le montant calculé |
| `montant_annonce_centimes` | integer | ≥ 0 | Montant annoncé dans l'e-mail |
| `montant_constate_centimes` | integer | ≥ 0 | Montant constaté sur le compte |
| `notes` | text | | |
| `archive_le` | timestamptz | | |

Contrainte `unique (id, commande_id)`. Un retour sans étape cochée signifie « je veux retourner ». L'interface propose de cocher les étapes dans l'ordre et pré-remplit la date du jour, modifiable. Seule la règle « envoyé suppose déclaré » est imposée en base ; les autres contrôles d'ordre restent des avertissements de zod.

**`retour_articles`** : articles et quantités d'un retour.

| Champ | Type | Contraintes | Rôle |
|---|---|---|---|
| `retour_id` | uuid | `(retour_id, commande_id)` → `retours(id, commande_id)`, `on delete cascade` | |
| `article_id` | uuid | `(article_id, commande_id)` → `articles(id, commande_id)`, `on delete cascade` | |
| `commande_id` | uuid | non nul | Garantit que le retour et l'article sont de la même commande |
| `quantite` | integer | non nul, > 0 | |
| `proprietaire`, `cree_le` | communs | | |

Clé primaire `(retour_id, article_id)`. Le déclencheur `verifier_quantite_retournee` refuse que la somme des quantités d'un article, tous retours confondus, dépasse `articles.quantite`.

**`reglages`** : une ligne par propriétaire.

| Champ | Type | Contraintes | Rôle |
|---|---|---|---|
| `proprietaire` | uuid | clé primaire, défaut `auth.uid()` | |
| `delais_rappel_jours` | integer[] | non nul, défaut `{7,2}`, valeurs > 0 | Seuils « Bientôt » et « Urgent » |
| `heure_envoi` | time | non nul, défaut `09:00` | Réservé aux rappels (lot 7) ; masqué dans l'interface |
| `code_postal` | text | | `{code_postal}` des liens de suivi |
| `marge_remboursement_jours` | integer | non nul, défaut 3, ≥ 0 | Remboursement en retard |
| `delai_verification_jours` | integer | non nul, défaut 5, ≥ 0 | Remboursement à vérifier |
| `modifie_le` | timestamptz | | |

**`journal_sauvegardes`**

| Champ | Type | Contraintes | Rôle |
|---|---|---|---|
| `id` | bigint | identité | |
| `fait_le` | timestamptz | défaut `now()` | |
| `nature` | text | `sauvegarde`, `restauration` | |
| `statut` | text | `reussie`, `echouee` | |
| `details` | jsonb | | Lignes par table, taille, identifiant de l'exécution GitHub |

La table est écrite par les workflows (rôle `postgres`, à travers `SUPABASE_DB_URL`) et lue par l'utilisateur connecté.

**Fonctions**

| Fonction | Rôle | Droits |
|---|---|---|
| `ping() returns integer` | Renvoie 1 : maintien en activité | Exécutable par `anon` : seule entrée ouverte sans compte |
| `enregistrer_commande(donnees jsonb) returns uuid` | Crée ou met à jour une commande avec ses articles et ses colis, en une transaction | `security invoker` : règles d'accès appliquées ; lot 2 |
| `marquer_colis_recu(colis_id uuid, le date) returns void` | Coche le colis et ses articles à la même date | idem ; lot 2 |
| `enregistrer_retour(donnees jsonb) returns uuid` | Crée ou met à jour un retour avec ses articles | idem ; lot 3 |
| `importer_tout(donnees jsonb) returns jsonb` | Remplace toutes les données par un export JSON, après aperçu | idem ; lot 6 |

### 3.3 Relations

```mermaid
erDiagram
  VENDEURS ||--o{ COMMANDES : "site_id"
  VENDEURS ||--o{ COMMANDES : "vendeur_id"
  TRANSPORTEURS ||--o{ VENDEURS : "transporteur habituel"
  COMMANDES ||--|{ ARTICLES : contient
  COMMANDES ||--o{ COLIS : "expédiée en"
  COLIS ||--o{ ARTICLES : transporte
  TRANSPORTEURS ||--o{ COLIS : achemine
  COMMANDES ||--o{ RETOURS : "fait l'objet de"
  RETOURS ||--|{ RETOUR_ARTICLES : comprend
  ARTICLES ||--o{ RETOUR_ARTICLES : "retourné dans"
  TRANSPORTEURS ||--o{ RETOURS : "colis retour"
```

### 3.4 Statuts calculés

Ils sont calculés par le module de règles et jamais stockés (H11).

| Objet | Valeurs | Règle |
|---|---|---|
| Commande | `en_attente`, `partiellement_recue`, `recue` (avec la date de réception finale), `annulee`, `archivee` | `statutCommande`, section 4.6 |
| Article | `attendu`, `recu`, `annule`, `conserve`, `a_retourner`, `retourne` | `etatArticle` : les deux derniers se déduisent des retours |
| Retour | `a_declarer`, `a_envoyer`, `attente_remboursement`, `a_verifier`, `termine`, `archive` | `etatRetour`, section 4.5 |
| Échéance | `en_retard`, `urgent`, `bientot`, `plus_tard`, `sans_echeance` | `urgence`, section 4.7 |

Filtres de la liste des commandes (design : En cours, À retourner, Retours en cours, Archivées) :
- **En cours** : toute commande non archivée.
- **À retourner** : au moins un retour `a_declarer` ou `a_envoyer`.
- **Retours en cours** : au moins un retour `attente_remboursement` ou `a_verifier`.
- **Archivées** : `archive_le` renseigné.

Filtres de la liste des retours (design) :
- **En cours** : tout retour qui n'est ni `termine` ni `archive`.
- **Terminés** : `termine`.
- **Archivés** : `archive`.

### 3.5 Règles d'accès

- Les règles d'accès par ligne sont activées sur chaque table. Les tables qui ont une colonne `proprietaire` ont quatre règles, en lecture, création, modification et suppression : `using ((select auth.uid()) = proprietaire)` et `with check ((select auth.uid()) = proprietaire)`.
- `journal_sauvegardes` : lecture pour `authenticated` ; aucune règle d'écriture (seul `postgres` écrit).
- `revoke all on all tables in schema public from anon` ; `grant select, insert, update, delete` à `authenticated` sur les tables métier ; `grant execute on function ping() to anon`.
- Les clés étrangères composées interdisent de relier un article à un colis ou à un retour d'une autre commande. Une clé étrangère entre propriétaires différents reste théoriquement possible, mais n'a pas d'effet avec un compte unique et des inscriptions fermées.
- Contrôles :
  - tests pgTAP par table (`anon` ne lit rien ; le propriétaire lit et écrit ; un second utilisateur de test ne voit rien) ;
  - outil `get_advisors` du connecteur Supabase, sans alerte de sécurité ;
  - requête de contrôle : `select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity` doit renvoyer zéro ligne.

### 3.6 Format d'export JSON (lot 6)

```json
{
  "format": "butoir.v1",
  "exporte_le": "2026-12-17T18:40:00+01:00",
  "reglages": { "delais_rappel_jours": [7, 2], "code_postal": "69003", "marge_remboursement_jours": 3, "delai_verification_jours": 5 },
  "transporteurs": [{ "id": "…", "nom": "…", "modele_url_suivi": "…" }],
  "vendeurs": [{ "id": "…", "nom": "…", "politique": { "delai_retour_jours": 14 } }],
  "commandes": [{
    "id": "…", "site_id": "…", "vendeur_id": "…", "date_commande": "2026-11-28",
    "articles": [{ "id": "…", "designation": "…", "quantite": 1, "statut": "recu", "date_reception": "2026-12-05" }],
    "colis": [{ "id": "…", "numero_suivi": "…", "articles": ["<id d'article>"] }],
    "retours": [{ "id": "…", "declare_le": null, "articles": [{ "article_id": "…", "quantite": 1 }] }]
  }]
}
```

Les montants sont exportés en centimes et les identifiants sont conservés. L'import affiche un aperçu (nombre d'objets par type, date de l'export), puis remplace tout après confirmation, par `importer_tout`, en une transaction.

---

## 4. Module de règles

Ces règles vivent dans `src/domaine`, un module pur : il n'importe ni React, ni Supabase, ni les fonctions du navigateur, et il est couvert par des tests à 100 % des lignes (seuil imposé par la configuration de Vitest sur `src/domaine`). Les règles légales ont été vérifiées par l'utilisateur le 28/11/2026 sur service-public.fr ; la fiche F10485 confirme l'exemple « reçu le 3 juin, jusqu'au 17 juin », le départ à la réception du dernier bien et le report au premier jour ouvrable (Vérifié par extrait de recherche le 29/11/2026). Les articles L221-18 à L221-28 du Code de la consommation figurent dans la section 12.

### 4.1 Types

```ts
// src/domaine/types.ts : les faits, tels que les donne le dépôt de données
export type DateCalendaire = string & { readonly __marque: "DateCalendaire" }; // « AAAA-MM-JJ »
export type Centimes = number; // entier
export type StatutArticle = "attendu" | "recu" | "annule" | "conserve";
export type DepartDelai = "commande" | "expedition" | "reception_article" | "reception_complete";

export interface Politique {
  delaiRetourJours: number | null;
  departDelai: DepartDelai | null;        // obligatoire quand delaiRetourJours est renseigné
  droitLegal: boolean;
  delaiEnvoiJours: number | null;
  delaiRemboursementJours: number | null;
  delaisRappelJours: number[] | null;     // seuils propres au vendeur, sinon ceux des réglages
}
export interface ArticleFaits {
  id: string; quantite: number; prixUnitaire: Centimes | null;
  statut: StatutArticle; dateReception: DateCalendaire | null;
  excluRetractation: boolean; dateExpedition: DateCalendaire | null; // celle de son colis
}
export interface RetourFaits {
  id: string; articles: { articleId: string; quantite: number }[];
  declareLe: DateCalendaire | null; envoyeLe: DateCalendaire | null;
  emailRemboursementLe: DateCalendaire | null; remboursementVerifieLe: DateCalendaire | null;
  dateLimiteEnvoiSaisie: DateCalendaire | null;
  montantAttenduSaisi: Centimes | null; montantAnnonce: Centimes | null; montantConstate: Centimes | null;
  archiveLe: string | null;
}
export interface ColisFaits { id: string; dateReception: DateCalendaire | null; dateLivraisonPrevue: DateCalendaire | null; articleIds: string[] }
export interface CommandeFaits {
  id: string; dateCommande: DateCalendaire; dateLimiteAnnoncee: DateCalendaire | null; archiveLe: string | null;
  politique: Politique; articles: ArticleFaits[]; colis: ColisFaits[]; retours: RetourFaits[];
}
export interface ReglagesFaits { delaisRappelJours: number[]; margeRemboursementJours: number; delaiVerificationJours: number }
```

### 4.2 Dates, jours fériés, montants, liens, normalisation

```ts
// src/domaine/dates.ts
export function lireDate(texte: string): DateCalendaire;               // lève ErreurDate : « 2026-02-29 », « 29/02/2028 », « 2026-1-5 »
export function ajouterJours(d: DateCalendaire, n: number): DateCalendaire;
export function ecartEnJours(de: DateCalendaire, a: DateCalendaire): number; // a − de
export function jourDeLaSemaine(d: DateCalendaire): 1 | 2 | 3 | 4 | 5 | 6 | 7; // 1 = lundi
export function plusTardive(...dates: (DateCalendaire | null)[]): DateCalendaire | null;
export function plusProche(...dates: (DateCalendaire | null)[]): DateCalendaire | null;
export function aujourdhuiAParis(instant: Date): DateCalendaire;      // seule fonction qui lit un instant
export function formaterDate(d: DateCalendaire, style: "court" | "avecJour" | "long"): string;
// « 08/12/2026 » | « mar. 08/12/2026 » | « mardi 8 décembre 2026 »

// src/domaine/feries.ts
export function dimancheDePaques(annee: number): DateCalendaire;
export function joursFeries(annee: number): ReadonlyMap<DateCalendaire, string>;
export function estJourOuvrable(d: DateCalendaire): boolean;
export function reporterAuJourOuvrable(d: DateCalendaire): { date: DateCalendaire; motif: string | null };

// src/domaine/montants.ts
export function versCentimes(nombre: number): Centimes;               // 24.9 → 2490, arrondi au centime
export function formaterMontant(c: Centimes, devise: string): string; // « 24,90 € »

// src/domaine/liens.ts
export function lienDeSuivi(modele: string | null, numero: string | null, codePostal: string | null):
  { url: string } | { erreur: "modele_absent" | "numero_absent" | "code_postal_manquant" };

// src/domaine/normalisation.ts
export function normaliserNom(texte: string): string;     // minuscules, sans accents, ponctuation retirée, espaces compactés
export function normaliserDomaine(texte: string): string; // minuscules, sans protocole, sans « www. », sans chemin ni port
```

Pseudo-code :

```text
lireDate(t)            : t correspond à ^\d{4}-\d{2}-\d{2}$ et (a, m, j) existe au calendrier (années bissextiles), sinon ErreurDate.
ajouterJours(d, n)     : versDate(versNumeroDeJour(d) + n), où versNumeroDeJour est l'algorithme « days from civil »
                         de Howard Hinnant (arithmétique entière, sans objet Date ni fuseau).
aujourdhuiAParis(i)    : Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", year, month, day }).formatToParts(i)
                         → « AAAA-MM-JJ ». Aucune autre fonction ne convertit un instant.
dimancheDePaques(a)    : algorithme anonyme grégorien (Meeus, Jones et Butcher).
joursFeries(a)         : 1er janvier ; lundi de Pâques (Pâques + 1) ; 1er mai ; 8 mai ; Ascension (Pâques + 39) ;
                         lundi de Pentecôte (Pâques + 50) ; 14 juillet ; 15 août ; 1er novembre ; 11 novembre ; 25 décembre.
reporterAuJourOuvrable : d ← date ; tant que d est un samedi, un dimanche ou un jour férié : noter la raison, d ← d + 1.
                         motif = null si aucun report ; sinon « week-end », « jour férié (Noël) »,
                         ou « jour férié (Noël) puis week-end ».
lienDeSuivi            : remplacer {numero} ; si {code_postal} figure dans le modèle et qu'aucun code n'est connu
                         (celui du colis, sinon celui des réglages) → code_postal_manquant. Les valeurs sont encodées
                         avec encodeURIComponent.
```

### 4.3 Délai légal de rétractation

```ts
// src/domaine/delais-retour.ts
export type EcheanceLegale =
  | { etat: "non_applicable" }                       // vendeur sans droit légal, ou aucun article éligible
  | { etat: "non_commencee" }                        // un article éligible est encore attendu
  | { etat: "definie"; brute: DateCalendaire; date: DateCalendaire; motifReport: string | null };
export function dateReceptionFinale(articles: ArticleFaits[]): DateCalendaire | null;
export function echeanceLegale(c: CommandeFaits): EcheanceLegale;
```

```text
dateReceptionFinale(articles) :
  nonAnnules ← articles dont statut ≠ annule
  si nonAnnules est vide ou qu'un de ces articles est « attendu » → null
  sinon → la plus tardive des dateReception de nonAnnules

echeanceLegale(c) :
  si non c.politique.droitLegal → non_applicable
  eligibles ← articles dont statut ≠ annule et excluRetractation = faux        (H9)
  si eligibles est vide → non_applicable
  si un éligible est « attendu » → non_commencee
  reception ← la plus tardive des dateReception des éligibles      (dernier bien reçu ; si le dernier attendu a été
                                                                    annulé, c'est la réception la plus récente)
  brute ← reception + 14              (le jour de la réception ne compte pas)
  { date, motif } ← reporterAuJourOuvrable(brute)
  → definie(brute, date, motif)
```

### 4.4 Délai commercial et date limite effective

```ts
export type DateCommerciale =
  | { etat: "aucune" }                                             // pas de délai commercial ni de date annoncée
  | { etat: "non_commencee" }                                      // départ à la réception, pas encore reçu
  | { etat: "definie"; date: DateCalendaire; origine: "commerciale" | "annoncee"; approximation: "expedition_inconnue" | null };
export type DateLimiteArticle =
  | { etat: "non_concerne" }                                       // conservé, annulé, ou entièrement dans des retours
  | { etat: "aucune" }                                             // ni légal ni commercial : « Sans échéance »
  | { etat: "legale_non_commencee"; indicative: DateCalendaire | null }
  | { etat: "definie"; date: DateCalendaire; origine: "legale" | "commerciale" | "annoncee";
      dateRappel: DateCalendaire; legale: EcheanceLegale; commerciale: DateCommerciale };
export type DateLimiteCommande =
  | { etat: "aucune" }
  | { etat: "legale_non_commencee"; indicative: DateCalendaire | null }
  | { etat: "definie"; date: DateCalendaire; origine: "legale" | "commerciale" | "annoncee";
      dateRappel: DateCalendaire; motifReport: string | null; articleIds: string[] };
export function dateCommerciale(a: ArticleFaits, c: CommandeFaits): DateCommerciale;
export function quantiteConcernee(a: ArticleFaits, c: CommandeFaits): number;
export function dateLimiteArticle(a: ArticleFaits, c: CommandeFaits, options?: { ignorerRetours?: boolean }): DateLimiteArticle;
export function dateLimiteCommande(c: CommandeFaits): DateLimiteCommande;
```

```text
dateCommerciale(a, c) :
  si c.dateLimiteAnnoncee → definie(c.dateLimiteAnnoncee, "annoncee")           (remplace le calcul)
  si c.politique.delaiRetourJours est nul → aucune
  depart ← selon c.politique.departDelai :
    commande           → c.dateCommande
    expedition         → a.dateExpedition, sinon c.dateCommande avec approximation = "expedition_inconnue"   (H6)
    reception_article  → a.dateReception, sinon → non_commencee
    reception_complete → dateReceptionFinale(c.articles), sinon → non_commencee
  → definie(depart + delaiRetourJours, "commerciale")                           (aucun report)

quantiteConcernee(a, c) :
  si a.statut ≠ recu → 0                    (attendu : pas encore ; annulé, conservé : plus concerné)
  → max(0, a.quantite − somme des quantités de a dans les retours non archivés de c)

dateLimiteArticle(a, c, options) :
  si a.statut ∈ {annule, conserve} → non_concerne
  si non options.ignorerRetours et a.statut = recu et quantiteConcernee(a, c) = 0 → non_concerne
  legale ← a.excluRetractation ? non_applicable : echeanceLegale(c)
  commerciale ← dateCommerciale(a, c)
  si legale = non_commencee → legale_non_commencee(indicative = commerciale.date si definie)   (aucun rappel)
  si a.statut = attendu → legale_non_commencee(indicative = commerciale.date si definie)
  candidats ← [legale.date si definie, commerciale.date si definie]
  si candidats est vide → aucune
  date ← la plus tardive des candidats
  origine ← "legale" si date = legale.date (priorité en cas d'égalité), sinon commerciale.origine
  dateRappel ← (origine = legale et legale.motifReport ≠ null) ? legale.brute : date    (prudence : avant report)
  → definie(date, origine, dateRappel, legale, commerciale)

dateLimiteCommande(c) :
  si c.archiveLe → aucune
  definies ← dateLimiteArticle(a, c) pour les articles reçus encore concernés, état definie
  si definies n'est pas vide →
    date ← la plus proche des dates effectives (règle du cahier des charges) ; origine et motif de report :
           ceux de l'article qui porte cette date ; articleIds : les articles qui partagent cette date
    dateRappel ← la plus proche des dateRappel de tous les articles de definies (elle peut venir d'un autre
                 article : c'est elle qui sert à l'urgence)
  si un article a l'état legale_non_commencee → legale_non_commencee(indicative = la plus proche des indicatives)
  → aucune
```

### 4.5 Retours : envoi, remboursement, montants, état

```ts
// src/domaine/retours.ts
export function dateLimiteEnvoi(r: RetourFaits, p: Politique): { date: DateCalendaire; origine: "saisie" | "vendeur" | "legale" } | null;
export function dateLegaleRemboursement(r: RetourFaits): DateCalendaire | null;
export function dateRemboursementAttendue(r: RetourFaits, p: Politique): DateCalendaire | null;
export function montantAttendu(r: RetourFaits, articles: ArticleFaits[]): { montant: Centimes; complet: boolean };
export function ecartsMontants(r: RetourFaits, attendu: Centimes):
  { annonceMoinsAttendu: Centimes | null; constateMoinsAnnonce: Centimes | null; constateMoinsAttendu: Centimes | null };
export type EtatRetour = "a_declarer" | "a_envoyer" | "attente_remboursement" | "a_verifier" | "termine" | "archive";
export function etatRetour(r: RetourFaits): EtatRetour;
```

```text
dateLimiteEnvoi(r, p) :
  si r.declareLe est nul → null
  si r.dateLimiteEnvoiSaisie → (dateLimiteEnvoiSaisie, "saisie")       (validité de l'étiquette, consigne du vendeur)
  si p.delaiEnvoiJours non nul → (declareLe + delaiEnvoiJours, "vendeur")
  → (declareLe + 14, "legale")

dateLegaleRemboursement(r) :
  si r.declareLe est nul ou r.envoyeLe est nul → null      (le vendeur peut attendre les biens ou la preuve d'envoi)
  → la plus tardive de (declareLe + 14, envoyeLe)

dateRemboursementAttendue(r, p) :
  legale ← dateLegaleRemboursement(r) ; si nulle → null
  annoncee ← p.delaiRemboursementJours non nul ? r.envoyeLe + delaiRemboursementJours : null
  → la plus tardive de (legale, annoncee)

montantAttendu(r, articles) :
  si r.montantAttenduSaisi non nul → (montantAttenduSaisi, complet = vrai)
  → (somme des quantite × prixUnitaire des articles du retour, complet = aucun prix manquant)

ecartsMontants : chaque différence n'est renseignée que si ses deux montants le sont et qu'elle n'est pas nulle.

etatRetour(r) :
  archiveLe → archive ; remboursementVerifieLe → termine ; emailRemboursementLe → a_verifier ;
  envoyeLe → attente_remboursement ; declareLe → a_envoyer ; sinon → a_declarer
```

### 4.6 Statuts

```ts
// src/domaine/statuts.ts
export type StatutCommande = "en_attente" | "partiellement_recue" | "recue" | "annulee" | "archivee";
export function statutCommande(c: CommandeFaits): { statut: StatutCommande; receptionFinale: DateCalendaire | null };
export function etatArticle(a: ArticleFaits, c: CommandeFaits): "attendu" | "recu" | "annule" | "conserve" | "a_retourner" | "retourne";
```

```text
statutCommande(c) :
  archiveLe → archivee
  nonAnnules ← articles dont statut ≠ annule
  si c.articles n'est pas vide et nonAnnules est vide → annulee
  si nonAnnules n'est pas vide et tous sont recu ou conserve → recue, receptionFinale = dateReceptionFinale
  si l'un d'eux est recu ou conserve → partiellement_recue
  → en_attente                                                     (y compris une commande sans article)

etatArticle(a, c) :
  si a figure dans un retour non archivé : retour envoyé (envoyeLe) → retourne ; sinon → a_retourner
  sinon → a.statut
```

### 4.7 Écran « À traiter » (et, plus tard, sélection des rappels)

```ts
// src/domaine/echeances.ts
export type Urgence = "en_retard" | "urgent" | "bientot" | "plus_tard" | "sans_echeance";
export type TypeElement = "decider_retour" | "declarer_retour" | "envoyer_retour"
  | "relancer_remboursement" | "verifier_remboursement" | "colis_attendu";
export interface ElementATraiter {
  type: TypeElement; commandeId: string; retourId: string | null; colisId: string | null;
  date: DateCalendaire | null;        // échéance affichée
  dateCible: DateCalendaire | null;   // date qui sert à l'urgence et au compte à rebours (avant report par prudence)
  urgence: Urgence; joursRestants: number | null; // négatif quand l'échéance est dépassée
  origine: string | null;             // « Délai légal (14 jours après réception) », « Par prudence (limite légale : … ) »…
}
export function urgence(dateCible: DateCalendaire | null, aujourdhui: DateCalendaire, seuils: number[]): Urgence;
export function elementsATraiter(commandes: CommandeFaits[], reglages: ReglagesFaits, aujourdhui: DateCalendaire): ElementATraiter[];
export function compteurOnglet(elements: ElementATraiter[]): number; // en retard + urgent (pastille « 5 » du design)
```

```text
urgence(cible, aujourdhui, seuils) :            seuils triés en décroissant, par défaut [7, 2]
  si cible est nulle → sans_echeance
  j ← ecartEnJours(aujourdhui, cible)
  j < 0 → en_retard ; j ≤ min(seuils) → urgent ; j ≤ max(seuils) → bientot ; sinon → plus_tard

elementsATraiter(commandes, reglages, aujourdhui) :
  pour chaque commande non archivée :
    seuils ← politique.delaisRappelJours ou reglages.delaisRappelJours
    dl ← dateLimiteCommande(c)
    si dl est definie → decider_retour (date = dl.date, dateCible = dl.dateRappel)          rappel 1
    pour chaque retour non archivé, selon etatRetour :
      a_declarer → declarer_retour (dateCible = la plus proche des dateLimiteArticle(a, c, ignorerRetours).dateRappel
                   des articles du retour)                                                     rappel 2
      a_envoyer  → envoyer_retour (date = dateLimiteEnvoi)                                    rappel 3
      attente_remboursement → si attendue = dateRemboursementAttendue est connue
                   et aujourdhui ≥ attendue + reglages.margeRemboursementJours :
                   relancer_remboursement (date = attendue)                                    rappel 4
      a_verifier → si aujourdhui ≥ emailRemboursementLe + reglages.delaiVerificationJours :
                   verifier_remboursement (date = emailRemboursementLe + délai)                rappel 5
    pour chaque colis non reçu → colis_attendu (date = dateLivraisonPrevue)
    s'il reste des articles attendus hors de tout colis → colis_attendu « pas encore de suivi »
  urgence calculée sur dateCible (date à défaut) ; colis_attendu n'entre pas dans le classement d'urgence
  tri : en_retard (le plus ancien d'abord), urgent, bientot, plus_tard (date croissante) ; colis attendus à part
         à date égale (lot 3, cas T38) : relancer, vérifier, envoyer, déclarer, puis décider (un retour engagé d'abord)
```

Le mode simulation est la même fonction appelée avec une date fictive : l'écran « Simulation » affiche « À traiter » à cette date, sans rien enregistrer. La sélection des rappels du lot 7 (`rappelsDus`, rappels à J−7 et J−2 sur `dateCible`, résumé au-delà de trois) s'appuiera sur `elementsATraiter`.

### 4.8 Cas de test

T1 à T10 sont les cas obligatoires du cahier des charges. Toutes les dates ont été recalculées indépendamment le 29/11/2026, en arithmétique entière, avec l'algorithme de Pâques ci-dessus.

| # | Scénario | Entrée | Résultat attendu |
|---|---|---|---|
| T1 | Exemple de service-public.fr | Reçu le 03/06/2025 | Légale 17/06/2025 (mardi), sans report |
| T2 | Échéance un mardi | Reçu le mardi 01/12/2026 | 15/12/2026 (mardi) |
| T3 | Échéance un samedi | Reçu le samedi 05/12/2026 | Brute samedi 19/12/2026 → reportée au lundi 21/12/2026, motif « week-end » ; `dateRappel` = 19/12/2026 |
| T4 | Échéance un jour férié puis week-end | Reçu le vendredi 11/12/2026 | Brute vendredi 25/12/2026 (Noël) → lundi 28/12/2026, motif « jour férié (Noël) puis week-end » |
| T5 | Lundi de Pâques | Reçu le lundi 15/03/2027 | Brute lundi 29/03/2027 → mardi 30/03/2027 |
| T6 | Livraison en deux fois | A reçu le 02/12/2026, B le 09/12/2026 | Légale commune mercredi 23/12/2026. Avant l'arrivée de B (B attendu) : état `non_commencee` pour la commande, aucun élément `decider_retour` |
| T7 | Délai commercial par article | T6 + vendeur à 30 jours « à compter de la réception de chaque article » | A : commerciale 01/01/2027 (vendredi), effective 01/01/2027, origine commerciale ; B : max(23/12/2026, 08/01/2027) = 08/01/2027 ; commande : 01/01/2027 |
| T8a | Envoi après déclaration, cas légal | Déclaré le 01/12/2026, vendeur sans délai d'envoi | Envoi au plus tard 15/12/2026, origine « legale » |
| T8b | Envoi, délai du vendeur | Déclaré le 01/12/2026, vendeur à 30 jours | Envoi au plus tard 31/12/2026, origine « vendeur » |
| T8c | Remboursement légal | Déclaré le 01/12/2026, envoyé le 03/12/2026 | Remboursement légal au plus tard 15/12/2026 |
| T8d | Remboursement attendu | Vendeur à 30 jours, remboursement annoncé sous 10 jours ; déclaré le 01/12/2026, envoyé le 20/12/2026 | Légale 20/12/2026 ; attendue 30/12/2026 |
| T9 | Recalcul après correction | Reçu le 05/12/2026 (limite 21/12/2026) ; réception corrigée au 01/12/2026 | Limite 15/12/2026. À la date du 14/12/2026, l'élément passe de « bientôt » à « urgent ». Aucune échéance n'est stockée (test du dépôt : aucune colonne calculée) |
| T10 | Article annulé | A reçu le 02/12/2026, B annulé | Statut « recue », réception finale 02/12/2026, légale 16/12/2026 |
| T11 | Armistice | Reçu le mercredi 28/10/2026 | Brute 11/11/2026 → jeudi 12/11/2026 |
| T12 | Lundi de Pentecôte | Reçu le lundi 11/05/2026 | Brute 25/05/2026 → mardi 26/05/2026 |
| T13 | Ascension | Reçu le jeudi 30/04/2026 | Brute jeudi 14/05/2026 → vendredi 15/05/2026 |
| T14 | Noël un samedi | Reçu le samedi 11/12/2027 | Brute 25/12/2027 → lundi 27/12/2027 |
| T15 | Année bissextile | Reçu le mardi 15/02/2028 | 29/02/2028, sans report |
| T16 | Veille du jour de l'an | Reçu le jeudi 17/12/2026 | 31/12/2026, sans report |
| T17 | Pâques | Années 2025 à 2030 | 20/04/2025, 05/04/2026, 28/03/2027, 16/04/2028, 01/04/2029, 21/04/2030 ; Ascension 2026 = 14/05 ; lundi de Pentecôte 2027 = 17/05 |
| T18 | Date à Paris | Instants 2026-12-31T23:30Z, 2026-06-30T22:30Z, 2026-03-29T00:30Z, 2026-10-25T22:59Z, 2026-10-25T23:00Z | 2027-01-01, 2026-07-01, 2026-03-29, 2026-10-25, 2026-10-26 |
| T19 | Lecture de dates | « 2026-02-29 », « 2028-02-29 », « 29/02/2028 », « 2026-1-5 » | Erreur, valide, erreur, erreur |
| T20 | Particulier sans délai commercial | Vendeur `particulier`, droit légal faux, délai nul | Limite `aucune` ; liste : « Sans échéance » ; aucun élément « À traiter » |
| T21 | Article exclu | Exclu, vendeur à 30 jours « réception de l'article », reçu le 05/12/2026 | 04/01/2027, origine commerciale, sans report |
| T22 | Date annoncée | Date limite annoncée 31/01/2027 ; reçu le 05/12/2026 | 31/01/2027, origine « annoncee » |
| T23 | Commercial depuis la commande | 30 jours « date de commande », commandé le 20/11/2026, reçu le 05/12/2026 | Commerciale 20/12/2026 < légale 21/12/2026 → 21/12/2026, origine légale, `dateRappel` 19/12/2026 |
| T24 | Commercial depuis l'expédition | 30 jours « expédition », colis expédié le 03/12/2026 ; second cas sans date d'expédition, commandé le 20/11/2026 | 02/01/2027 ; puis 20/12/2026 avec l'approximation « expedition_inconnue » |
| T25 | Commercial depuis la réception complète | 30 jours « réception complète », A le 02/12/2026, B le 09/12/2026 | Commerciale A et B : 08/01/2027 |
| T26 | Dernier attendu annulé | A reçu le 02/12/2026, B attendu puis annulé | Légale 16/12/2026 |
| T27 | Tout annulé | Tous les articles annulés | Statut « annulee », limite `aucune` |
| T28 | Statuts | Aucun article reçu ; un sur deux ; archivée | « en_attente » ; « partiellement_recue » ; « archivee », prioritaire |
| T29 | Retour partiel | Article en quantité 2, retour d'une unité | Quantité concernée 1 ; la commande garde sa limite ; « Je garde tout » la retire |
| T30 | Montants | 1 × 129,90 € + 2 × 12,50 € ; puis saisi 150,00 € ; annoncé 149,90 € | Attendu 154,90 € (15 490 centimes) ; puis 150,00 € ; écart annoncé − attendu = −0,10 € |
| T31 | Remboursement en retard | Envoyé le 20/12/2026, attendu le 30/12/2026, marge 3 jours | Absent le 01/01/2027 ; présent le 02/01/2027, « en retard · 3 j » compté depuis le 30/12 |
| T32 | Remboursement à vérifier | E-mail le 10/12/2026, délai 5 jours, annoncé 49,90 € pour 54,90 € attendus | Présent dès le 15/12/2026 ; écart −5,00 € |
| T33 | Urgence avec prudence | Légale 21/12/2026 (brute 19/12) | Le 17/12 : « urgent » (2 jours) ; le 12/12 : « bientôt » (7 jours) ; le 11/12 : « plus tard » (8 jours) |
| T34 | Seuils du vendeur | Seuils {10, 3} | À 10 jours : « bientôt » ; à 3 jours : « urgent » |
| T35 | Échéance dépassée | Légale 09/12/2026, consultée le 17/12/2026 | « en retard · 8 j », jusqu'à « Je garde tout » ou l'archivage |
| T36 | Lien de suivi | Modèle `https://suivi.transporteur.exemple/{numero}?cp={code_postal}`, numéro « 6A12345678901 », code postal du colis « 69003 » ; puis sans code dans le colis ni dans les réglages | `https://suivi.transporteur.exemple/6A12345678901?cp=69003` ; puis `code_postal_manquant` |
| T37 | Normalisation | « https://www.Altitude-Running.exemple/fr » ; « Placéo » | « altitude-running.exemple » ; « placeo » |
| T38 | Jeu de démonstration | Données des maquettes, à la date du 17/12/2026 | En retard 3, urgent 2, bientôt 1, colis attendus 2, plus tard 2 ; compteur d'onglet 5 (comme `design/ecrans/a-traiter.html`) |

---

## 5. Notifications (reportées)

**Décision du 29/11/2026 :** les notifications sont mises de côté. Il n'y a aucun envoi dans les lots 0 à 6. Le filet de sécurité est l'écran « À traiter », page d'accueil de l'application, avec son compteur sur l'onglet.

**Déjà prêt pour la reprise :**
- les règles qui disent quoi rappeler et quand (`elementsATraiter`, `dateCible` calée sur l'échéance avant report, section 4.7) ;
- les réglages (délais 7 et 2 jours, heure d'envoi 9 h, marges), déjà en base ;
- le mode simulation (« À traiter » à une date fictive) ;
- l'adresse par objet, que viseront les liens des messages.

**À décider au lot 7**, qui sera replanifié le moment venu :
1. **Canal :** Telegram (recommandé le 28/11/2026 : gratuit, officiel, aucun abonnement par appareil), e-mail, Web Push ou SMS.
2. **Déclencheur :** tâche horaire de GitHub Actions, ou `pg_cron` de Supabase avec une fonction d'envoi.
3. **Table `journal_envois`,** pour n'envoyer chaque rappel qu'une fois.
4. **Fonction `rappelsDus(elements, reglages, date)` :** rappels à J−7 et J−2, vers 9 h heure de Paris, résumé au-delà de trois rappels.
5. **Écran « Notifications » du design** (`design/ecrans/notifications.html`), seulement si le Web Push est retenu.

**Hors périmètre tant que le lot 7 n'est pas planifié :** la pastille de compteur sur l'icône (elle exige la permission de notification), le bouton « Envoyer une notification de test » et la liste des appareils abonnés.

---

## 6. Import par IA

### 6.1 Parcours

L'onglet « JSON IA » existe à l'ajout comme à la modification, pour quatre types d'objets : vendeur, commande et retour (lot 4), transporteur (lot 6). Il suit les quatre étapes du composant `etapes-json-ia` du design :

1. **Copier le prompt.** Le texte est généré par `genererPrompt` et copié dans le presse-papiers ; le bouton affiche « Prompt copié ».
2. **Donner le prompt à une IA,** avec l'e-mail de confirmation, une capture d'écran ou l'adresse de la page. Pour un vendeur, l'adresse du site est saisie dans l'onglet et placée en tête du prompt ; l'IA, si elle peut consulter le web, cherche elle-même les pages des retours.
3. **Coller la réponse.** Collage manuel, ou bouton « Coller » qui lit le presse-papiers ; sur iOS, une bulle de confirmation « Coller » s'affiche (Connaissance générale, À vérifier au lot 4).
4. **Vérifier et pré-remplir.**
   - Le JSON est analysé et validé.
   - Les erreurs sont listées en français, avec le nom de chaque champ.
   - Un JSON d'un autre type est refusé (« Ce JSON décrit un retour, pas une commande »).
   - Si tout est valide, le formulaire est pré-rempli et les champs remplis portent le fond `--ai-filled` et la pastille « Pré-rempli par l'IA ».
   - Rien n'est enregistré avant « Enregistrer ».
   - En modification, l'aperçu des changements (composant `apercu-des-changements`) liste les champs qui changent ; une valeur `null` dans le JSON n'efface jamais une valeur existante.

Ce qui diffère volontairement d'Atlas : Atlas crée l'objet directement, Butoir pré-remplit et laisse relire avant d'enregistrer.

### 6.2 Texte des prompts

Les textes sont constants, dans `src/import-ia/prompts.ts`. Seules les valeurs entre doubles accolades sont injectées :
- `{{DATE_DU_JOUR}}` : `aujourdhuiAParis`, au format AAAA-MM-JJ ;
- `{{VENDEURS}}` et `{{TRANSPORTEURS}}` : les noms non archivés, triés et séparés par des points-virgules, ou « aucun » ;
- `{{COMMANDE}}` : le contexte de la commande, pour un retour créé depuis une commande ;
- `{{ADRESSE}}` : l'adresse du site du vendeur saisie dans l'onglet (prompt « vendeur »).

Un test d'instantané fige le texte produit pour un contexte donné.

**Bloc commun**, inséré à la place de `[BLOC COMMUN]` dans le prompt « transporteur » (lot 6) ; les prompts « vendeur », « commande » et « retour » ont leurs propres consignes, avec `{{TYPE}}` remplacé par le type :

```text
Règles de réponse, à respecter strictement :
1. Réponds uniquement par un objet JSON, sans texte avant ni après et sans balise de bloc de code.
2. Le champ "type" vaut "{{TYPE}}" et le champ "version_schema" vaut 1.
3. Dates au format AAAA-MM-JJ. Montants en nombres décimaux avec un point, sans symbole ni unité (exemple : 24.90). Devise en code ISO à trois lettres (EUR pour l'euro).
4. Écris null pour toute information absente des documents fournis. N'invente rien et ne déduis aucune valeur qui n'est pas écrite.
5. Si un vendeur ou un transporteur cité correspond à l'un des noms enregistrés ci-dessous, reprends ce nom exactement ; sinon, écris le nom tel qu'il apparaît.

Contexte :
- Date du jour : {{DATE_DU_JOUR}}.
- Vendeurs enregistrés : {{VENDEURS}}.
- Transporteurs enregistrés : {{TRANSPORTEURS}}.
```

**Prompt « commande »** (révisé au lot 4, décision D1, sur le modèle TrailRaceAtlas du prompt « vendeur » : consigne, méthode courte, gabarit dont chaque valeur dit quoi écrire ; il n'utilise plus le bloc commun). L'utilisateur colle le document juste après « Document fourni : ».

```text
Tu remplis la fiche d'une commande passée en ligne pour mon suivi d'achats, à partir du document que je colle à la fin de ce message : e-mail de confirmation ou d'expédition, capture d'écran, ou adresse de la page de la commande.

Méthode :
1. Lis tout le document : récapitulatif, lignes d'articles, total, livraison, expédition et suivi.
2. N'écris que ce que tu as lu. Ce qui n'y figure pas reste à null ou []. Ne déduis rien : ni date de livraison, ni numéro de suivi, ni prix.
3. "site" est la boutique ou la place de marché où j'ai commandé. "vendeur" est celui qui expédie et dont la politique de retour s'applique : sur une place de marché, le vendeur tiers (« vendu par … ») ; sinon, reprends le site.
4. Un élément de "articles" par ligne de commande. Un élément de "colis" par expédition annoncée, avec dans "articles" les références, à défaut les désignations exactes, des articles qu'il contient. Si aucun envoi n'est annoncé, "colis" reste [].
5. Si le vendeur ou le transporteur porte l'un des noms que j'ai déjà enregistrés, reprends ce nom exactement : vendeurs : {{VENDEURS}} ; transporteurs : {{TRANSPORTEURS}}.
6. Réponds uniquement avec le JSON ci-dessous, rempli, sans texte autour ni balise de code, avec les adresses web en clair (pas de lien Markdown). Garde "type" et "version_schema" tels quels. Dates au format AAAA-MM-JJ (nous sommes le {{DATE_DU_JOUR}}) ; montants en nombres avec un point, sans symbole ni unité.

{
  "type": "commande",
  "version_schema": 1,
  "site": {
    "nom": "Boutique ou place de marché où la commande a été passée, ex. Altitude Running",
    "domaine": "Domaine du site, sans www, ex. altitude-running.fr"
  },
  "vendeur": {
    "nom": "Vendeur qui expédie (« vendu par … ») ; sinon le même nom que le site",
    "domaine": "Domaine du vendeur s'il a son propre site, sinon null"
  },
  "numero": "Numéro de commande",
  "lien": "Adresse de la page de la commande, ou null",
  "date_commande": "Date de la commande, AAAA-MM-JJ",
  "montant_total": "Nombre : total payé, livraison comprise, ex. 189.90",
  "frais_livraison": "Nombre : frais de livraison, 0 si offerts, ou null",
  "devise": "Code ISO à trois lettres, ex. EUR",
  "date_limite_retour_annoncee": "Date limite de retour précise si le document en annonce une (ex. prolongation de fin d'année), AAAA-MM-JJ ; sinon null",
  "articles": [
    {
      "designation": "Désignation de l'article, telle qu'écrite",
      "reference": "Référence ou code de l'article, ou null",
      "variante": "Taille, couleur ou modèle, ou null",
      "quantite": "Nombre entier : quantité commandée",
      "prix_unitaire": "Nombre : prix d'une unité, ex. 24.90"
    }
  ],
  "colis": [
    {
      "transporteur": "Transporteur de ce colis, ex. Colissimo, ou null",
      "numero_suivi": "Numéro de suivi, ou null",
      "url_retrait": "Adresse du QR code ou du code de retrait, ou null",
      "date_expedition": "Date d'expédition, AAAA-MM-JJ, ou null",
      "date_livraison_prevue": "Date de livraison prévue, AAAA-MM-JJ, ou null",
      "date_livraison": "Date de livraison si le document dit le colis livré, AAAA-MM-JJ ; sinon null",
      "articles": [
        "Référence, à défaut désignation exacte, d'un article de ce colis : un par élément"
      ]
    }
  ],
  "notes": "Information utile absente des autres champs (ex. retour gratuit annoncé dans l'e-mail), ou null",
  "remarques": "Une phrase : ce que le document ne donnait pas"
}

Document fourni :
```

**Prompt « retour »** (révisé au lot 4, D1 et D6).

```text
Tu remplis la fiche d'un retour d'articles (rétractation ou retour commercial) pour mon suivi d'achats, à partir du document que je colle à la fin de ce message : e-mail de confirmation du retour, étiquette, capture d'écran ou page du portail de retour.

Commande concernée : {{COMMANDE}}.

Méthode :
1. Lis tout le document : articles retournés, mode de dépôt, étiquette ou QR code, dates, montant du remboursement.
2. N'écris que ce que tu as lu. Ce qui n'y figure pas reste à null. Une étape n'est datée que si le document la prouve : déclaration confirmée, colis déposé, e-mail de remboursement.
3. Pour chaque article retourné, reprends sa désignation exacte et sa référence si elle figure, avec la quantité retournée.
4. Si le vendeur ou le transporteur porte l'un des noms que j'ai déjà enregistrés, reprends ce nom exactement : vendeurs : {{VENDEURS}} ; transporteurs : {{TRANSPORTEURS}}.
5. Réponds uniquement avec le JSON ci-dessous, rempli, sans texte autour ni balise de code, avec les adresses web en clair (pas de lien Markdown). Garde "type" et "version_schema" tels quels. Dates au format AAAA-MM-JJ (nous sommes le {{DATE_DU_JOUR}}) ; montants en nombres avec un point, sans symbole ni unité.

{
  "type": "retour",
  "version_schema": 1,
  "commande": {
    "numero": "Numéro de la commande concernée",
    "vendeur": "Nom du vendeur, tel qu'écrit"
  },
  "numero_retour": "Numéro ou référence du retour, ou null",
  "motif": "Motif du retour, ou null",
  "mode_retour": "point_relais, bureau_de_poste, magasin ou enlevement, ou null",
  "articles": [
    {
      "designation": "Désignation exacte de l'article retourné",
      "reference": "Référence de l'article, ou null",
      "quantite": "Nombre entier : quantité retournée"
    }
  ],
  "etapes": {
    "declare_le": "Date de déclaration du retour si le document la confirme, AAAA-MM-JJ ; sinon null",
    "envoye_le": "Date de dépôt du colis si le document la prouve, AAAA-MM-JJ ; sinon null",
    "email_remboursement_le": "Date de l'e-mail qui annonce le remboursement, AAAA-MM-JJ ; sinon null"
  },
  "colis_retour": {
    "transporteur": "Transporteur du colis retour, ou null",
    "numero_suivi": "Numéro de suivi du colis retour, ou null",
    "url_etiquette": "Adresse de l'étiquette ou du QR code de dépôt, ou null",
    "date_limite_envoi": "Date limite d'envoi si elle est indiquée, AAAA-MM-JJ ; sinon null"
  },
  "montant_annonce": "Nombre : montant du remboursement annoncé, ex. 54.90, ou null",
  "devise": "Code ISO à trois lettres, ex. EUR",
  "notes": "Information utile absente des autres champs, ou null",
  "remarques": "Une phrase : ce que le document ne donnait pas"
}

Document fourni :
```

`{{COMMANDE}}` vaut « aucune indiquée, lis son numéro et son vendeur dans le document » quand le retour est créé depuis l'onglet « Ajouter ». Depuis une commande, il vaut par exemple : « AR-48213 chez Altitude Running ; articles : Veste coupe-vent de trail (VCV-H-M-BN) × 1 ; Collant long de course (CLC-M) × 1 ».

À la lecture, comme pour le vendeur, une valeur recopiée telle quelle depuis le gabarit vaut `null` et est signalée ; "remarques" s'affiche et n'est jamais enregistré.

**Prompt « vendeur »** (révisé le 30/11/2026 à la demande de l'utilisateur, sur le modèle du prompt de TrailRaceAtlas : l'adresse du site en tête, l'IA cherche elle-même les pages des retours, chaque valeur du gabarit dit quoi écrire). Il n'utilise pas le bloc commun. `{{ADRESSE}}` est l'adresse saisie dans l'onglet ; sans adresse, la ligne devient « Vendeur : voir le document joint à ce message (conditions de retour, CGV ou capture d'écran) » et les étapes 1 et 2 deviennent « 1. Lis le document joint. 2. S'il donne l'adresse du site et que tu peux naviguer, complète avec les pages du site qui parlent des retours : conditions générales de vente (CGV), politique de retour, droit de rétractation, aide, contact. »

```text
Tu remplis la fiche d'un vendeur en ligne pour mon suivi d'achats : sa politique de retour et son service client.

Vendeur : {{ADRESSE}}

Méthode :
1. Pars de cette adresse et trouve toi-même, sur le même site, les pages qui parlent des retours : conditions générales de vente (CGV), politique ou conditions de retour, droit de rétractation, aide ou FAQ « retours et remboursements », livraison, contact. Leurs liens sont souvent en bas de page. Les CGV sont la source la plus complète : ouvre-les, même en PDF.
2. Si tu ne les trouves pas en naviguant, fais une recherche web « nom du vendeur conditions de retour » et ne retiens que les pages du site du vendeur.
3. N'écris que ce que tu as lu. Ce que tu n'as pas trouvé reste à null ou []. Ne déduis rien : un retour n'est gratuit que si c'est écrit.
4. Si les règles varient (produits vendus par le site ou par des vendeurs tiers, catégories d'articles, abonnement…), remplis la fiche pour les produits vendus et expédiés par le site lui-même, et résume les exceptions dans "notes".
5. Si le vendeur ou le transporteur porte l'un des noms que j'ai déjà enregistrés, reprends ce nom exactement : vendeurs : {{VENDEURS}} ; transporteurs : {{TRANSPORTEURS}}.
6. Réponds uniquement avec le JSON ci-dessous, rempli, sans texte autour ni balise de code, avec les adresses web en clair (pas de lien Markdown). Garde "type" et "version_schema" tels quels.

{
  "type": "vendeur",
  "version_schema": 1,
  "nom": "Nom commercial du vendeur, ex. Altitude Running",
  "site_web": "Adresse de la page d'accueil du site",
  "domaine": "Domaine du site, sans www, ex. altitude-running.fr",
  "nature": "boutique (vend ses propres produits), place_de_marche (accueille aussi des vendeurs tiers), vendeur_tiers (professionnel qui vend sur une place de marché) ou particulier",
  "politique": {
    "delai_retour_jours": "Nombre : délai de retour en jours, ou null",
    "depart_delai": "commande, expedition, reception_article ou reception_complete : point de départ de ce délai, ou null",
    "droit_retractation_legal": "true pour un professionnel, false pour un particulier",
    "retour_gratuit": "true ou false, ou null si ce n'est pas écrit",
    "cout_retour": "Nombre en euros avec un point, ex. 4.90, si le retour est payant ; sinon null",
    "modes_retour": [
      "point_relais, bureau_de_poste, magasin ou enlevement : un mode par élément"
    ],
    "delai_envoi_jours": "Nombre : jours accordés pour expédier le colis après la déclaration du retour, ou null",
    "delai_remboursement_jours": "Nombre : délai de remboursement annoncé, en jours, ou null"
  },
  "liens": {
    "portail_retour": "Adresse de la page ou du formulaire pour déclarer un retour, ou null",
    "service_client_email": "E-mail du service client, ou null",
    "service_client_telephone": "Téléphone du service client, ou null",
    "service_client_page": "Adresse de la page de contact, ou null"
  },
  "transporteur_habituel": "Transporteur des retours, s'il est nommé, ou null",
  "notes": "Exceptions utiles : articles non retournables, délais différents selon les produits, ou null",
  "source_politique": {
    "url": "Adresse de la page la plus complète que tu as lue sur les retours (souvent les CGV)",
    "consultee_le": "Date de ta lecture, AAAA-MM-JJ (nous sommes le {{DATE_DU_JOUR}})"
  },
  "remarques": "Une ou deux phrases : ce que tu n'as pas trouvé"
}
```

À la lecture, une valeur recopiée telle quelle depuis le gabarit vaut `null` et est signalée (« L'IA a laissé le texte d'exemple du gabarit pour : … ») ; "remarques" s'affiche dans le bandeau « Remarque de l'IA » et n'est jamais enregistré.

**Prompt « transporteur »**

```text
Tu établis la fiche d'un transporteur de colis à partir de ce que je te fournis à la fin de ce message : son nom, l'adresse de sa page de suivi, un exemple de numéro de suivi ou une capture d'écran.

[BLOC COMMUN]

Précisions :
- "modele_url_suivi" est l'adresse de la page de suivi d'un colis, dans laquelle le numéro de suivi est remplacé par {numero} ; si la page exige le code postal de livraison, remplace-le par {code_postal}. N'écris une adresse que si tu l'as vue dans le document fourni ou sur le site officiel du transporteur.
- "motif_numero" est une expression régulière qui reconnaît les numéros de suivi de ce transporteur, seulement si leur format est documenté.
- "service_client" est l'adresse de la page de contact ou un numéro de téléphone.
- "source" donne l'adresse de la page consultée et la date de consultation.

Gabarit à remplir :
{
  "type": "transporteur",
  "version_schema": 1,
  "nom": null,
  "modele_url_suivi": null,
  "motif_numero": null,
  "service_client": null,
  "notes": null,
  "source": { "url": null, "consultee_le": null }
}

Document fourni :
```

### 6.3 Schémas

Chaque type a un schéma zod d'import, dans `src/schemas/import-*.ts`. Il transforme les montants en centimes et les dates en `DateCalendaire`, puis le résultat est confié au schéma du formulaire. Le formulaire et l'import partagent donc la même validation. Tout champ peut valoir `null` sauf mention contraire.

| Type | Champ | Type | Contrainte |
|---|---|---|---|
| tous | `type` | texte | égal au type de l'onglet ouvert |
| tous | `version_schema` | entier | égal à 1 |
| commande | `site.nom` | texte | non nul, non vide |
| commande | `vendeur.nom` | texte | repris du site s'il est nul |
| commande | `site.domaine`, `vendeur.domaine` | texte | normalisé par `normaliserDomaine` |
| commande | `date_commande` | date | non nulle, AAAA-MM-JJ, valide |
| commande | `montant_total`, `frais_livraison`, `articles[].prix_unitaire` | nombre | ≥ 0, deux décimales au plus |
| commande | `devise` | texte | `^[A-Z]{3}$` ; EUR si nul |
| commande | `articles` | liste | au moins un article ; `designation` non vide ; `quantite` entier > 0 |
| commande | `colis[].articles` | liste de textes | chaque entrée désigne un article de la commande (référence, ou désignation exacte) |
| commande | `lien`, `colis[].url_retrait` | adresse | `https://` ou `http://` |
| retour | `articles` | liste | au moins un article ; `quantite` entier > 0 |
| retour | `mode_retour` | texte | une des quatre valeurs |
| retour | `etapes.*`, `colis_retour.date_limite_envoi` | date | `envoye_le` exige `declare_le` (avertissement) |
| vendeur | `nom` | texte | non nul, non vide |
| vendeur | `nature` | texte | une des quatre valeurs ; `boutique` si nulle |
| vendeur | `politique.depart_delai` | texte | une des quatre valeurs ; exigé si `delai_retour_jours` est renseigné |
| vendeur | `politique.*_jours` | entier | ≥ 0 |
| vendeur | `politique.modes_retour` | liste | valeurs parmi les quatre modes |
| vendeur | `source_politique` | objet | `url` adresse, `consultee_le` date ; conseillé, signalé s'il manque |
| vendeur | `remarques` | texte | ce que l'IA n'a pas trouvé ; affiché, jamais enregistré |
| tous | valeurs de texte | texte | un lien Markdown seul (« [https://a.fr](https://a.fr) ») ou une adresse entre chevrons se réduit à l'adresse ; une valeur d'exemple du gabarit recopiée telle quelle vaut `null` (avertissement) |
| transporteur | `nom` | texte | non nul, non vide |
| transporteur | `modele_url_suivi` | texte | contient `{numero}` |
| transporteur | `motif_numero` | texte | expression régulière compilable |

### 6.4 Exemples remplis

Les données sont fictives et reprennent le jeu de démonstration du design, avec des domaines en `.exemple` (H14).

```json
{
  "type": "commande",
  "version_schema": 1,
  "site": { "nom": "Altitude Running", "domaine": "altitude-running.exemple" },
  "vendeur": { "nom": "Altitude Running", "domaine": "altitude-running.exemple" },
  "numero": "AR-48213",
  "lien": null,
  "date_commande": "2026-11-28",
  "montant_total": 189.90,
  "frais_livraison": 0,
  "devise": "EUR",
  "date_limite_retour_annoncee": null,
  "articles": [
    { "designation": "Veste coupe-vent de trail — Homme", "reference": "VCV-H-M-BN", "variante": "M — Bleu nuit", "quantite": 1, "prix_unitaire": 129.90 },
    { "designation": "Collant long de course", "reference": "CLC-M", "variante": "M", "quantite": 1, "prix_unitaire": 60.00 }
  ],
  "colis": [
    { "transporteur": "Colissimo", "numero_suivi": "6A12345678901", "url_retrait": null, "date_expedition": "2026-12-02", "date_livraison_prevue": "2026-12-05", "articles": ["VCV-H-M-BN", "CLC-M"] }
  ],
  "notes": null
}
```

```json
{
  "type": "retour",
  "version_schema": 1,
  "commande": { "numero": "AR-48213", "vendeur": "Altitude Running" },
  "numero_retour": "RET-48213-1",
  "motif": "Taille trop grande",
  "mode_retour": "point_relais",
  "articles": [ { "designation": "Veste coupe-vent de trail — Homme", "reference": "VCV-H-M-BN", "quantite": 1 } ],
  "etapes": { "declare_le": "2026-12-18", "envoye_le": null, "email_remboursement_le": null },
  "colis_retour": { "transporteur": "Mondial Relay", "numero_suivi": "48291077", "url_etiquette": "https://suivi.transporteur.exemple/etiquette/48291077", "date_limite_envoi": "2027-01-01" },
  "montant_annonce": null,
  "devise": "EUR",
  "notes": null
}
```

```json
{
  "type": "vendeur",
  "version_schema": 1,
  "nom": "Altitude Running",
  "site_web": "https://altitude-running.exemple",
  "domaine": "altitude-running.exemple",
  "nature": "boutique",
  "politique": {
    "delai_retour_jours": 14,
    "depart_delai": "reception_complete",
    "droit_retractation_legal": true,
    "retour_gratuit": true,
    "cout_retour": null,
    "modes_retour": ["point_relais", "bureau_de_poste"],
    "delai_envoi_jours": null,
    "delai_remboursement_jours": 10
  },
  "liens": { "portail_retour": "https://altitude-running.exemple/retours", "service_client_email": "contact@altitude-running.exemple", "service_client_telephone": null, "service_client_page": "https://altitude-running.exemple/contact" },
  "transporteur_habituel": "Colissimo",
  "notes": null,
  "source_politique": { "url": "https://altitude-running.exemple/conditions-de-retour", "consultee_le": "2026-11-28" }
}
```

```json
{
  "type": "transporteur",
  "version_schema": 1,
  "nom": "Mondial Relay",
  "modele_url_suivi": "https://suivi.transporteur.exemple/{numero}?cp={code_postal}",
  "motif_numero": "^[0-9]{8}$",
  "service_client": null,
  "notes": "Le suivi demande le code postal de livraison.",
  "source": { "url": "https://suivi.transporteur.exemple/aide", "consultee_le": "2026-11-28" }
}
```

### 6.5 Lecture tolérante et messages d'erreur

```ts
// src/import-ia/lecture.ts
export function extraireObjetJson(texte: string): { ok: true; objet: unknown } | { ok: false; erreur: ErreurImport };
export function analyserReponse<T extends TypeImport>(texte: string, typeAttendu: T, contexte: ContexteImport): ResultatImport<T>;
// ResultatImport = { ok: true; valeurs: ValeursFormulaire<T>; rapprochements: Rapprochement[]; avertissements: string[] }
//                | { ok: false; erreurs: ErreurImport[] }                 // toutes les erreurs, pas seulement la première
```

```text
extraireObjetJson(texte) :
  1. Retirer les balises de bloc de code (```json … ```), le BOM, les espaces de largeur nulle ; remplacer les espaces insécables.
  2. Trouver la première « { » et l'accolade fermante qui lui correspond, en tenant compte des chaînes et des échappements ;
     ignorer le texte autour. S'il y a plusieurs objets au premier niveau → erreur « plusieurs objets JSON ».
  3. JSON.parse ; en cas d'échec → erreur avec la ligne, la colonne et un extrait de 40 caractères.
analyserReponse(texte, typeAttendu) :
  4. "type" absent → « Type : champ manquant » ; différent → « Ce JSON décrit un retour, pas une commande ».
  5. "version_schema" ≠ 1 → « Version du schéma : 1 attendu, 2 reçu ».
  6. Schéma d'import, puis schéma du formulaire ; collecter toutes les erreurs ; traduire chaque chemin en libellé
     (table libellesChamps) : « Article 2 — Prix unitaire : nombre attendu, par exemple 24.90 ».
  7. Rapprochements (section 6.6) ; produire les valeurs du formulaire et les propositions de création.
```

| Cas | Message affiché |
|---|---|
| Aucun objet | « Aucun objet JSON trouvé dans la réponse. Recopiez toute la réponse de l'IA. » |
| JSON invalide | « JSON illisible, ligne 4, colonne 18 : … » |
| Mauvais type | « Ce JSON décrit un {type reçu}, pas un {type attendu} » (accord du déterminant dans `libellesTypes`) |
| Montant non numérique | « {Champ} : nombre attendu, par exemple 24.90 » |
| Montant avec virgule (« 24,90 ») | « {Champ} : nombre attendu avec un point, par exemple 24.90 » |
| Date invalide | « {Champ} : date attendue au format AAAA-MM-JJ, par exemple 2026-12-17 » |
| Valeur hors liste | « {Champ} : valeur inconnue « {valeur} » ; valeurs possibles : … » |
| Champ obligatoire nul | « {Champ} : obligatoire » |

### 6.6 Rapprochement

```ts
// src/import-ia/rapprochement.ts
export function rapprocherVendeur(nom: string | null, domaine: string | null, vendeurs: Vendeur[]):
  { trouve: Vendeur; par: "domaine" | "nom"; archive: boolean } | { inconnu: { nom: string; domaine: string | null } };
export function rapprocherTransporteur(nom: string | null, numeroSuivi: string | null, transporteurs: Transporteur[]):
  { trouve: Transporteur; par: "nom" | "motif" } | { inconnu: { nom: string } } | { aucun: true };
export function rapprocherArticles(articlesImport: ArticleImport[], articlesCommande: Article[]):
  { articleImport: ArticleImport; article: Article | null; par: "reference" | "designation" | "inclusion" | null }[];
export function apercuDesChangements<T>(actuel: T, importe: Partial<T>): { champ: string; avant: unknown; apres: unknown }[];
```

- **Vendeur.** On compare d'abord `normaliserDomaine` du JSON au domaine des vendeurs, actifs puis archivés. À défaut, on compare `normaliserNom`, qui ignore la casse et les accents. Si rien ne correspond, l'écran propose « Créer ce vendeur », pré-rempli avec le nom et le domaine (état « Vendeur inconnu » du design). Pour une commande, le site et le vendeur sont rapprochés séparément ; un vendeur nul reprend le site.
- **Transporteur.** On compare d'abord `normaliserNom`. À défaut, on cherche le premier transporteur dont `motif_numero` reconnaît le numéro de suivi. Si rien ne correspond, l'écran propose « Créer ce transporteur ».
- **Articles d'un retour.** Pour chaque article du JSON, dans l'ordre :
  1. référence normalisée égale ;
  2. désignation normalisée égale ;
  3. une désignation contient l'autre, si c'est le cas d'un seul article ;
  4. sinon, l'article reste « non rapproché » et l'utilisateur le choisit dans une liste.

  La quantité retournée est plafonnée à la quantité encore concernée, avec un avertissement si elle la dépasse.
- **Commande d'un retour créé depuis « Ajouter ».** Numéro de commande normalisé égal, avec le même vendeur ; sinon, choix manuel parmi les commandes non archivées.
- **Colis d'une commande.** Chaque entrée de `colis[].articles` désigne un article par sa référence, ou à défaut par sa désignation exacte ; une entrée sans correspondance produit un avertissement.
- **Modification.** `apercuDesChangements` ne liste que les champs non nuls du JSON qui diffèrent de la valeur actuelle. Un champ nul ne propose jamais d'effacer.

---

## 7. Écrans, parcours et design

### 7.1 Le design livré

Le design a été livré le 29/11/2026 et est versionné tel quel dans `design/`. Lire `design/LISEZMOI.md` avant tout travail d'interface.

- **Direction.** « G4-J, Bento Apple Store — Action pleine largeur ». Tuiles grises sans bordure, une seule action principale en pilule pleine largeur par carte, action secondaire en lien centré.
- **Signature : le « jalon segmenté ».** Barre en quatre segments avec un cran de report (week-end ou jour férié) et une barre d'arrêt, le butoir ; elle est reprise dans l'icône.
- **Jetons.** `design/tokens.css` : 39 jetons par thème (clair et sombre), 3 jetons ajoutés (barre d'onglets, voile) et 26 jetons communs (typographie, espacements, rayons, mouvement). Les noms sont ceux de shadcn/ui, complétés par `--urgency-*`, `--success`, `--warning`, `--info` et `--ai-filled`.
- **Contrastes.** 52 paires vérifiées par l'IA de design, conformes au niveau AA des règles d'accessibilité WCAG 2.2 (selon `LISEZMOI.md`).
- **Composants.** 37 composants dans `design/composants.html`, repérés par l'attribut `data-composant`, plus `carte-de-retour` dans `retours.html`.
- **Écrans.** 20 écrans en 147 cadres, en clair et en sombre, avec les états de chargement et d'erreur, une version pleine hauteur et une largeur réduite à 375 px.
- **Typographie et icônes.** Pile de polices système d'Apple ; icônes Lucide, trait de 1,75 px ; cibles tactiles d'au moins 44 × 44 px.
- **Technique des maquettes.** HTML statique et Tailwind CSS 4, chargé par le script `@tailwindcss/browser@4` depuis jsdelivr ; il n'y a aucun autre script.
- **Données fictives.** Datées du jeudi 17 décembre 2026 ; elles fondent le jeu de démonstration (H14).

### 7.2 Inventaire des écrans

| Écran | Adresse | Maquette | Contenu | États à couvrir | Lot |
|---|---|---|---|---|---|
| Connexion | `/connexion` | `connexion.html` | Nom Butoir, e-mail, mot de passe, « Se connecter » ; aucun lien d'inscription | Contenu, identifiants refusés, connexion en cours, hors connexion, chargement, erreur | 0 (fonctionnel), 5 (finitions) |
| Sonde (provisoire) | `/sonde` | — | Code postal des réglages et dernière sauvegarde : preuve du lot 0 | — | 0, retirée au lot 3 |
| À traiter (accueil) | `/` | `a-traiter.html` | Date du jour ; sections En retard, Urgent, Bientôt, Colis attendus, Plus tard (repliée) ; par élément, une action principale et un lien secondaire ; bandeau « Sauvegarde en retard » | Contenu, vide, premier lancement, message éphémère, chargement, erreur, sombre, 375 px. États « alerte notifications » et « alerte rappels » masqués (section 7.7) | 3 |
| Ajouter | feuille depuis l'onglet | `ajouter.html` | Commande, Retour, Vendeur, Transporteur | Contenu, chargement, erreur | 2 (commande, vendeur, transporteur), 3 (retour) |
| Commandes | `/commandes` | `commandes.html` | Filtres (section 3.4) ; cartes de commande : monogramme, vendeur (« vendu par »), montant, articles, date, statut, colis, retours, puce d'échéance ; recherche au lot 6 | Contenu, vide, aucun résultat, alerte, chargement, erreur, sombre | 2 |
| Commande | `/commandes/:id` | `commande-detail.html` | Numéro, site et vendeur, date, montant, livraison ; bloc d'échéance (date, urgence, report, origine, prudence, jalon) ; « Créer un retour », « Je garde tout » ; articles ; colis ; retours liés ; politique du vendeur ; portail de retour, page de la commande ; Archiver, Supprimer | Les 14 états de la maquette : reçue avec report, place de marché à deux colis, partiellement reçue, délai dépassé, particulier, tout conservé, archivée, dialogue de suppression, etc. | 2 |
| Commande, formulaire | `/commandes/nouvelle`, `/commandes/:id/modifier` | `commande-formulaire.html` | Onglets Manuel et JSON IA ; site et vendeur (sélecteur avec recherche, création à la volée), numéro, lien, date, montants, devise, date limite annoncée, articles (scinder une ligne), colis, notes | Les 15 états de la maquette | 2 (Manuel), 4 (JSON IA) |
| Retours | `/retours` | `retours.html` | Filtres En cours, Terminés, Archivés ; cartes : vendeur, article, montant, étapes, puce | Contenu, vide, aucun résultat, alerte, chargement, erreur, sombre | 3 |
| Retour | `/retours/:id` | `retour-detail.html` | Bloc d'échéance ; étapes datées ; colis retour (suivi, étiquette ou QR code) ; montants attendu, annoncé, constaté et écarts | À déclarer, déclaré à envoyer, envoyé en retard, e-mail reçu à vérifier avec écart, terminé, archivé, chargement, erreur | 3 |
| Retour, formulaire | `/retours/nouveau?commande=…`, `/retours/:id/modifier` | `retour-formulaire.html` | Onglets Manuel et JSON IA ; commande, articles et quantités, numéro, motif, mode, colis retour, date limite d'envoi, montants | Les 7 états de la maquette | 3 (Manuel), 4 (JSON IA) |
| Vendeurs | `/vendeurs` | `vendeurs.html` | Liste avec monogramme, nature, politique résumée ; archivés | Contenu, vide, aucun résultat, chargement, erreur | 1 |
| Vendeur | `/vendeurs/:id` | `vendeur-detail.html` | Identité, politique, liens, transporteur habituel, source et date de vérification, Archiver | Contenu, politique non renseignée, archivé, chargement, erreur | 1 |
| Vendeur, formulaire | `/vendeurs/nouveau`, `/vendeurs/:id/modifier` | `vendeur-formulaire.html` | Onglets Manuel et JSON IA | Les 6 états de la maquette | 1 (Manuel), 4 (JSON IA) |
| Transporteurs | `/transporteurs` | `transporteurs.html` | Liste | Contenu, vide, chargement, erreur | 1 |
| Transporteur, formulaire | `/transporteurs/nouveau`, `/transporteurs/:id/modifier` | `transporteur-formulaire.html` | Nom, modèle d'adresse de suivi avec bouton « Tester le lien », motif, service client, notes | Contenu, erreur de modèle, chargement, erreur | 1 (Manuel), 6 (JSON IA) |
| Plus | `/plus` | `plus.html` | Vendeurs, Transporteurs, Réglages, Simulation, Données, Compte (e-mail, « Se déconnecter »), À propos (version), Dernière sauvegarde | Contenu, alerte, chargement, erreur | 1, complété aux lots 3 et 6 |
| Réglages | `/reglages` | `reglages.html` | Seuils « Bientôt » et « Urgent », code postal de livraison, retard de remboursement, délai de vérification ; « Heure d'envoi » masquée | Contenu, enregistrement, chargement, erreur | 2 (code postal), 3 (le reste) |
| Simulation | `/simulation` | `simulation.html` | Date fictive → « À traiter » à cette date, sans rien enregistrer | Contenu, chargement, erreur | 3 |
| Données | `/donnees` | `donnees.html` | Exporter en JSON (date du dernier export) ; importer (aperçu, puis remplacement) | Contenu, aperçu de l'import, erreur de fichier, chargement, erreur | 6 |
| Installation | `/installation` | `installation.html` | Les quatre étapes d'installation, affichées dans Safari quand l'application n'est pas installée | Contenu, chargement, erreur | 5 |
| Notifications | — | `notifications.html` | Non intégré | — | 7 |

Navigation : barre d'onglets du design, avec À traiter (pastille du compteur), Commandes, Ajouter, Retours et Plus. Les formulaires s'ouvrent en feuille plein écran, sans barre d'onglets ; chaque écran secondaire a un bouton de retour.

### 7.3 Composants

Chaque composant React reproduit le HTML et les classes de `design/composants.html` et garde l'attribut `data-composant` de la maquette, ce qui permet de cibler les composants dans les tests et de tracer la correspondance. Les composants restent neutres : ils reçoivent des données déjà calculées et n'appellent ni le module de règles ni le dépôt.

| Lot | Composants du design |
|---|---|
| 1 | `en-tete-grand-titre`, `en-tete-compact`, `en-tete-de-feuille`, `barre-d-onglets`, `liste-groupee`, `bouton`, `bouton-icone`, `champ`, `interrupteur`, `controle-segmente`, `puces-choix-multiples`, `selecteur-recherche`, `feuille-bas-d-ecran`, `dialogue-de-confirmation`, `message-ephemere`, `bandeau`, `etat-vide`, `squelette`, `erreur-de-chargement`, `liste-erreurs-validation`, `monogramme`, `ligne-de-vendeur`, `ligne-de-transporteur` |
| 2 | `carte-de-commande`, `puce-echeance`, `bloc-echeance-detaille`, `jalon-segmente`, `ligne-d-article`, `case-recu`, `carte-de-colis`, `badge-statut` |
| 3 | `element-a-traiter`, `carte-de-retour`, `etapes-de-retour`, `montants-de-retour` |
| 4 | `etapes-json-ia`, `indicateur-de-rapprochement`, `apercu-des-changements` |

### 7.4 Intégration des jetons

- **Copie exacte.** `src/interface/theme/tokens.css` est une copie exacte de `design/tokens.css` ; un test compare les deux fichiers octet par octet.
- **Correspondance avec Tailwind.** `src/interface/theme/theme.css` importe Tailwind et reprend le bloc `@theme inline` des maquettes (de `--color-background` à `--ease-standard`). Les classes des maquettes (`bg-card`, `text-body`, `rounded-lg`, `min-h-11`…) fonctionnent donc telles quelles.
- **Thème sombre.** La classe `theme-dark` est posée sur `<html>` d'après `prefers-color-scheme` au démarrage et à chaque changement (`src/app/theme.ts`).
- **Hors de l'application.** `design/cadre/cadre.css` n'est pas importé ; les zones sûres passent par `env(safe-area-inset-*)`.
- **Aucune valeur en dur.** Le script `npm run audit:jetons` refuse toute couleur hexadécimale et toute taille en pixels écrites dans `src/interface` ailleurs que dans les deux fichiers de thème. Il fait partie de `npm run verifier` dès le lot 1.

### 7.5 Méthode de vérification visuelle

1. **Captures.** Pour chaque écran livré, un test de bout en bout l'affiche avec le jeu de démonstration, à la date du 17/12/2026 et avec l'adaptateur mémoire. Il enregistre des captures en 402 × 874 et en 375 × 812, en clair et en sombre, plus en 1280 × 800 à partir du lot 5.
2. **Comparaison.** Je compare ces captures à celles des maquettes, rendues par le même Playwright depuis `design/ecrans/*.html`. Leur script Tailwind vient de jsdelivr : est-il joignable ? À vérifier au lot 1. À défaut, je compare au code HTML de la maquette.

   Il n'y a pas de comparaison automatique au pixel près : les polices diffèrent entre un iPhone (SF Pro) et la session Linux.
3. **Contrôles structurels.** Les tests de bout en bout vérifient la présence et le nombre des composants (`data-composant`) attendus sur les écrans de démonstration. Par exemple, trois `element-a-traiter` dans « En retard » au 17/12/2026.
4. **Recette sur ton iPhone et sur PC.** Elle suit `TESTS-IPHONE.md`.

### 7.6 Parcours « ajouter une commande depuis un e-mail en moins d'une minute »

Sur iPhone (les durées sont des estimations, chronométrées à la recette du lot 4) :

| Étape | Geste | Durée |
|---|---|---|
| 1 | Dans l'application de messagerie, ouvrir l'e-mail de confirmation : appui long, « Tout sélectionner », « Copier » (ou faire une capture d'écran) | 10 s |
| 2 | Butoir : onglet « Ajouter », « Commande », onglet « JSON IA », « Copier le prompt » | 5 s |
| 3 | Application de l'IA : coller le prompt, qui se termine par « Document fourni : », puis coller l'e-mail ou joindre la capture ; envoyer | 10 s |
| 4 | Attendre la réponse | 10 à 20 s |
| 5 | Copier la réponse ; Butoir : « Coller », « Vérifier et pré-remplir » | 5 s |
| 6 | Relire les champs marqués « IA » et le vendeur reconnu ; « Enregistrer » | 10 s |
| | **Total** | **50 à 60 s** |

Sur PC, c'est le même parcours, avec copier-coller au clavier et l'IA ouverte dans un autre onglet.

Critère : moins d'une minute sur trois essais consécutifs, avec un e-mail réel dont le vendeur est déjà enregistré.

### 7.7 Écarts entre le design et ce plan

1. **Notifications reportées.**
   - Masqués : l'entrée « Notifications » de « Plus », les états « Alerte notifications » et « Alerte rappels » de « À traiter », le champ « Heure d'envoi » des réglages.
   - « Simulation des rappels » devient « Simulation » : c'est « À traiter » à une date fictive.
   - L'écran « Installation » perd la phrase sur les rappels.
   - L'écran de connexion dit « retrouver vos commandes et vos retours ».
2. **Sauvegarde.** « Dernier passage des rappels », dans « Plus », devient « Dernière sauvegarde ». Le bandeau « Sauvegarde en retard » (composant `bandeau`, variante alerte) s'affiche sur « À traiter » au-delà de 48 heures.
3. **Grand écran.** Colonne centrée de 720 px au plus (Q2), avec focus clavier visible (anneau `--ring`) et états de survol.
4. **Polices.** La pile système d'Apple n'existe que sur les appareils Apple ; sur PC, `system-ui` s'applique (Segoe UI sous Windows, Connaissance générale).
5. **Domaines du jeu de démonstration.** En `.exemple` (H14).
6. **Extension du cahier des charges.** La section « Colis attendus » de « À traiter » vient du design : elle est retenue, car elle sert l'objectif 4 (suivi et QR code en un appui).
7. **Lot 1 (constatés le 30/11/2026, captures de `npm run captures`).**
   - Listes de vendeurs et de transporteurs triées par nom (sans accents ni majuscules) ; la maquette suit un ordre libre.
   - Lien de la source de la politique libellé « Source » (la maquette écrit « CGV » : le document n'est pas toujours des CGV).
   - « 3 commandes » sur la fiche d'un vendeur : au lot 2, avec les commandes.
   - Onglets « Manuel » et « JSON IA » des formulaires : l'onglet « JSON IA » arrive au lot 4 (vendeur) et au lot 6 (transporteur) ; d'ici là, pas de contrôle segmenté.
   - Formulaire du vendeur : la maquette ne montre que quelques champs ; tous ceux de la section 3.2 sont regroupés en tuiles (Identité, Politique, Liens, Transporteur et rappels, Source, Notes). Nature et point de départ en contrôle segmenté de deux colonnes, pour qu'aucun libellé ne soit tronqué à 375 px.
   - Contrôle segmenté posé dans une tuile : fond `--background` et segment choisi en `--card` (inverse de la maquette, où il est posé sur le fond).
   - Barre d'onglets : « Commandes », « Ajouter » et « Retours » inactifs jusqu'aux lots 2 et 3 ; « À traiter » mène à la Sonde jusqu'au lot 3 (décision D1).
8. **Lot 2 (constatés le 30/11/2026, captures de `npm run captures`).**
   - Bloc d'échéance : une seule ligne « Origine : … » quel que soit l'état (la maquette en varie la forme d'un état à l'autre) ; la légende du jalon n'apparaît qu'en cas de report.
   - Carte de commande : « vendu par » écrit en entier (« Placéo · vendu par Cycles Rhône Pro »), coupé par « … » si la place manque.
   - Fiche : la case « Reçu » de chaque article reste visible une fois reçu, pour corriger la date (critère 6) ; le message éphémère après « Marquer reçu » n'a que « Annuler » (« Modifier la date » passe par la case de l'article).
   - Politique résumée : reprend le libellé des frais de la fiche du vendeur (« retour gratuit (point relais ou bureau de poste) »).
   - Formulaire de commande : la maquette ne montre que l'onglet JSON IA et quelques champs ; l'onglet Manuel regroupe tous les champs de la section 3.2 en tuiles (Commande, Articles, Colis, Notes).
   - Libellés d'onglet : coupés par « … » seulement si une police plus large que celle de l'iPhone ne laisse pas la place.
   - Oubli : « N commandes » sur la fiche d'un vendeur, prévu au lot 2, rattrapé au lot 3 (tâche 3.11).

### 7.8 Demande complémentaire à l'IA de design (facultative)

À coller dans l'IA qui a produit le design, avec l'archive `design/` en pièce jointe :

```text
Tu as produit le design « Butoir » (direction G4-J) joint en archive. Complète-le sans rien renommer ni modifier dans tokens.css :
1. Grand écran (1280 × 800, puis 1024 × 768) pour « À traiter », « Commandes », « Commande » et « Commande, formulaire » : la même direction, une colonne centrée de 720 px au plus et la barre d'onglets en bas ; montre les états de survol et de focus clavier.
2. Dans « Plus », remplace la ligne « Dernier passage des rappels » par « Dernière sauvegarde : aujourd'hui à 04:17 », et ajoute sur « À traiter » un bandeau d'alerte « Sauvegarde en retard : dernière copie le lun. 14/12/2026 ».
3. Retire de « Plus » l'entrée « Notifications », et des écrans les états qui parlent de rappels envoyés.
Livre les pages HTML modifiées et un LISEZMOI.md qui liste chaque changement, avec les mêmes règles qu'avant : aucune valeur en dur hors de tokens.css, français, données fictives du jeudi 17 décembre 2026.
```

---

## 8. Lots

| Lot | Objectif | Dépend de | Ce qui devient utilisable |
|---|---|---|---|
| 0 | Balle traçante : publiée, installée, connectée, protégée, sauvegardée | — | Rien de métier : la preuve que la chaîne tient sur l'iPhone et le PC |
| 1 | Règles de calcul complètes, socle du design, vendeurs et transporteurs | 0 | Tenir la liste des vendeurs (avec leur politique) et des transporteurs |
| 2 | Commandes, articles, colis, réceptions, échéances par commande | 1 | Suivre ses commandes et voir chaque date limite de retour |
| 3 | Retours, remboursements, écran « À traiter », réglages, simulation | 2 | L'application complète, saisie à la main |
| 4 | Import par IA des vendeurs, commandes et retours | 3 | Une commande saisie en moins d'une minute |
| 5 | Finitions : états, installation, grand écran, accessibilité | 4 | Recette complète sur iPhone et PC |
| 6 | Souhaitables : recherche, export et import JSON, import IA des transporteurs | 5 | Retrouver, sauvegarder soi-même, tout importer par IA |
| 7 | Notifications, à replanifier | décision de l'utilisateur | Rappels envoyés |

**Commandes communes**, définies au lot 0 dans `package.json` :

| Commande | Effet |
|---|---|
| `npm run verifier` | Types (`tsc --noEmit`), lint, tests unitaires, construction ; plus l'audit des jetons dès le lot 1 |
| `npm test` | Tests Vitest ; `npm test -- <chemin>` pour un seul fichier |
| `npm run test:db` | Tests pgTAP sur Supabase local (intégration continue, Docker) |
| `npm run test:db:local` | Les mêmes tests sur le PostgreSQL de la session, si Docker manque |
| `npm run test:integration` | Adaptateur Supabase contre Supabase local (intégration continue) |
| `npm run e2e` | Tests de bout en bout Playwright avec l'adaptateur mémoire ; `npm run e2e -- <nom>` pour un seul fichier |

**Contrôles de production** que je lance moi-même :
- `curl` vers l'adresse de production ;
- les outils du connecteur Supabase : `execute_sql` en lecture seule, `get_advisors` ;
- l'état des workflows par le connecteur GitHub (`actions_list`, `get_job_logs`).

### Lot 0 — Balle traçante

**Objectif.** Prouver sur l'iPhone et sur le PC la chaîne la plus risquée, avant toute fonctionnalité métier :
- l'application est publiée en HTTPS à son adresse définitive, et installée sur l'écran d'accueil ;
- le compte unique reste connecté dans l'application installée ;
- une donnée écrite sur l'iPhone se relit sur le PC, à travers les règles d'accès ;
- l'inscription est impossible ;
- une copie quotidienne existe hors de Supabase, et sa restauration d'essai réussit.

**Prérequis à ta charge** (environ 20 minutes, estimation) :
- (a) Accepter que je crée le projet Supabase par le connecteur, ou le créer toi-même : offre gratuite, région de l'Union européenne.
- (b) Créer ton compte dans Authentication → Users → « Add user », avec confirmation d'office, puis désactiver « Allow new users to sign up ».
- (c) Créer les secrets `SUPABASE_DB_URL` et `SAUVEGARDE_PHRASE` dans les réglages GitHub du dépôt (section 2.6).
- (d) Autoriser l'application GitHub de Vercel sur le dépôt, si le connecteur Vercel ne suffit pas.

#### Tâche 0.1 — Socle du dépôt, configuration et intégration continue

**Fichiers.**
- À créer : `package.json`, `package-lock.json`, `.nvmrc` (22), `tsconfig.json` (repris de Balise : `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, alias `@/*`), `eslint.config.js`, `.prettierrc` (Balise), `.gitignore` (ajouter `.env*`, `dist`, `supabase/.temp`), `vitest.config.ts`, `index.html`, `src/main.tsx`, `src/app/configuration.ts`, `src/app/configuration.test.ts`, `.github/workflows/ci.yml`, `.github/dependabot.yml`.
- ESLint interdit `new Date(` et `Date.parse(` dans `src/domaine`, sauf dans `dates.ts` (règle `no-restricted-syntax`).

**Interface produite.**
```ts
export type Configuration = { mode: "supabase"; url: string; clePublique: string } | { mode: "memoire" };
export function lireConfiguration(env: Record<string, string | undefined>): Configuration;
```

- [ ] **Écrire le test qui échoue** (`src/app/configuration.test.ts`) :
  ```ts
  it("choisit Supabase quand l'adresse et la clé sont fournies", () =>
    expect(lireConfiguration({ VITE_SUPABASE_URL: "https://abc.supabase.co", VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x" }))
      .toEqual({ mode: "supabase", url: "https://abc.supabase.co", clePublique: "sb_publishable_x" }));
  it("choisit la mémoire sans configuration", () => expect(lireConfiguration({})).toEqual({ mode: "memoire" }));
  it("refuse une configuration à moitié remplie", () =>
    expect(() => lireConfiguration({ VITE_SUPABASE_URL: "https://abc.supabase.co" })).toThrow("VITE_SUPABASE_PUBLISHABLE_KEY manquante"));
  ```
- [ ] **Le voir échouer :** `npm test -- src/app/configuration.test.ts` → échec, module introuvable.
- [ ] **Écrire le code :** `lireConfiguration`.
- [ ] **Le voir réussir :** `npm test -- src/app/configuration.test.ts` → 3 tests réussis.
- [ ] **Vérifier l'ensemble :** `npm run verifier` → code de sortie 0.
- [ ] **Intégration continue :** `ci.yml`, déclenché à chaque poussée et demande de fusion.
  - Tâche « vérification » : `npm ci`, `npm run verifier`, `npx playwright install --with-deps chromium`, `npm run e2e`.
  - Tâche « base » : action `supabase/setup-cli`, `supabase start`, `npm run test:db`, `npm run test:integration`.

  Vérification : après la poussée, le connecteur GitHub (`actions_list`) montre l'exécution « CI » réussie.
- [ ] **Commit.**

#### Tâche 0.2 — Application installable

**Fichiers.**
- À créer : `src/app/manifeste.ts`, `src/app/manifeste.test.ts`, `vite.config.ts` (`VitePWA` en mode `prompt`, manifeste importé, précache de l'enveloppe, aucune mise en cache des requêtes vers Supabase), `pwa-assets.config.ts`, `public/icons/` (180, 192, 512, 512 « maskable », produits depuis `design/icone/icone.svg`), `vercel.json` (en-têtes de la section 2.8, réécriture des adresses vers `index.html`, règles de cache de Balise), `src/app/MiseAJour.tsx` (bandeau « Nouvelle version disponible »), `playwright.config.ts`, `e2e/installation.spec.ts`.
- À modifier : `index.html` (balises de la section 2.5).

**Interface produite.** `export const manifeste: Partial<ManifestOptions>`.

- [ ] **Écrire le test qui échoue :**
  ```ts
  it("décrit une application française en plein écran", () => {
    expect(manifeste).toMatchObject({ name: "Butoir", short_name: "Butoir", lang: "fr", display: "standalone", start_url: "/", scope: "/", id: "/" });
    expect(manifeste.icons?.map((i) => i.sizes)).toEqual(["192x192", "512x512", "512x512"]);
    expect(manifeste.icons?.some((i) => i.purpose === "maskable")).toBe(true);
  });
  ```
  Et `e2e/installation.spec.ts`, sur `vite preview` : la page contient `link[rel=manifest]` ; `navigator.serviceWorker.ready` répond en moins de 10 s ; le manifeste servi contient `"lang":"fr"`.
- [ ] **Le voir échouer :** `npm test -- src/app/manifeste.test.ts` → échec.
- [ ] **Écrire le code :** manifeste, configuration de Vite, icônes, en-têtes.
- [ ] **Le voir réussir :**
  - `npm test -- src/app/manifeste.test.ts` → réussi ;
  - `npm run build && ls dist/manifest.webmanifest dist/sw.js` → les deux fichiers existent ;
  - `npm run e2e -- installation` → réussi.
- [ ] **Commit.**

#### Tâche 0.3 — Socle de la base et tests des règles d'accès

**Fichiers.**
- À créer : `supabase/config.toml` (`npx supabase init`), `supabase/migrations/20261201000000_socle.sql`, `supabase/tests/socle.test.sql`, `scripts/base-locale.sh`, `supabase/tests/aide/auth-minimal.sql` (imitation du schéma `auth`, réservée au repli de la session).
- La migration contient : le déclencheur `maj_modifie_le` ; les tables `reglages` et `journal_sauvegardes` ; la fonction `ping()` ; les règles d'accès et les droits de la section 3.5.

- [ ] **Écrire le test qui échoue** (pgTAP, `supabase/tests/socle.test.sql`). Changement d'identité par `set local role` et `request.jwt.claims` (mécanique À vérifier au lot 0).
  ```sql
  begin; select plan(6);
  -- en anon :
  select is_empty($$ select * from reglages $$, 'anon ne lit aucun réglage');
  select results_eq($$ select ping() $$, $$ values (1) $$, 'ping ouvert à anon');
  -- en utilisateur A :
  select lives_ok($$ insert into reglages (code_postal) values ('69003') $$, 'A crée ses réglages');
  select results_eq($$ select code_postal from reglages $$, $$ values ('69003'::text) $$, 'A relit ses réglages');
  select throws_ok($$ insert into journal_sauvegardes (nature, statut) values ('sauvegarde', 'reussie') $$, '42501', null, 'A ne peut pas écrire le journal');
  -- en utilisateur B :
  select is_empty($$ select * from reglages $$, 'B ne voit pas les réglages de A');
  select * from finish(); rollback;
  ```
- [ ] **Le voir échouer :** `npm run test:db:local` (ou `npm run test:db` si Docker démarre) → échec, la table `reglages` n'existe pas.
- [ ] **Écrire la migration.**
- [ ] **Le voir réussir :** `npm run test:db:local` → 6 tests réussis ; dans l'intégration continue, la tâche « base » est verte.
- [ ] **Commit.**

#### Tâche 0.4 — Projet Supabase de production, compte unique, inscriptions fermées

**Fichiers.** À créer : `.github/workflows/base-de-donnees.yml` (poussée sur `main` qui touche `supabase/migrations/**`, ou déclenchement manuel : `supabase db push --db-url "$SUPABASE_DB_URL"`) et `docs/exploitation.md` (création du projet, compte, fermeture des inscriptions, secrets, rotation, mise en pause, restauration réelle).

- [ ] **Créer le projet** (prérequis a), puis appliquer la migration par le workflow, en déclenchement manuel la première fois.
- [ ] **Créer le compte et fermer les inscriptions** (prérequis b, à ta charge).
- [ ] **Vérifier**, chaque commande avec son résultat attendu :
  - `execute_sql` : `select count(*) from auth.users` → `1`.
  - `execute_sql` : la requête de contrôle des règles d'accès (section 3.5) → aucune ligne.
  - `get_advisors` (sécurité) → aucune alerte sur les règles d'accès.
  - `curl -s -X POST "$SUPABASE_URL/auth/v1/signup" -H "apikey: $SUPABASE_PUBLISHABLE_KEY" -H "Content-Type: application/json" -d '{"email":"essai@example.invalid","password":"un-mot-de-passe-long"}'` → refus. Le libellé exact (« Signups not allowed for this instance ») est À vérifier.
  - `curl -s -X POST "$SUPABASE_URL/rest/v1/rpc/ping" -H "apikey: $SUPABASE_PUBLISHABLE_KEY"` → `1`.
  - `curl -s "$SUPABASE_URL/rest/v1/reglages" -H "apikey: $SUPABASE_PUBLISHABLE_KEY"` → `[]`, ou erreur de droits ; jamais une ligne.
- [ ] **Commit.**

#### Tâche 0.5 — Connexion et sonde de bout en bout

**Fichiers.** À créer :
- `src/donnees/depot.ts` (port), `src/donnees/depot-memoire.ts`, `src/donnees/depot-supabase.ts` ;
- `src/donnees/contrat-depot.ts` (suite de contrat commune aux deux adaptateurs), `src/donnees/depot-memoire.test.ts`, `src/donnees/depot-supabase.integration.test.ts` ;
- `src/app/composition.ts` (choisit l'adaptateur selon `lireConfiguration`), `src/app/routeur.tsx` ;
- `src/interface/ecrans/Connexion.tsx`, `src/interface/ecrans/Sonde.tsx` ;
- `e2e/sonde.spec.ts`.

**Interface produite**, enrichie à chaque lot :
```ts
export interface Session { utilisateurId: string; email: string }
export class ErreurIdentifiants extends Error {}
export interface DepotDonnees {
  sessionCourante(): Promise<Session | null>;
  seConnecter(email: string, motDePasse: string): Promise<Session>;   // rejette ErreurIdentifiants
  seDeconnecter(): Promise<void>;
  lireReglages(): Promise<Reglages>;                                  // valeurs par défaut sans ligne en base
  enregistrerReglages(modif: Partial<Reglages>): Promise<Reglages>;
  derniereSauvegarde(): Promise<{ faitLe: string; statut: "reussie" | "echouee" } | null>;
}
```

- [ ] **Écrire le test qui échoue :** `executerContratDepot(fabrique)` vérifie trois choses.
  - `lireReglages` renvoie `{ delaisRappelJours: [7, 2], margeRemboursementJours: 3, delaiVerificationJours: 5, codePostal: null }` quand aucune ligne n'existe.
  - Après `enregistrerReglages({ codePostal: "69003" })`, `lireReglages` relit `"69003"`.
  - `seConnecter` avec un mauvais mot de passe rejette `ErreurIdentifiants`.

  La suite s'exécute contre la mémoire (`depot-memoire.test.ts`) et contre Supabase local (`depot-supabase.integration.test.ts`). L'adaptateur mémoire est construit avec un compte de test (`moi@exemple.fr`, l'adresse des maquettes, et un mot de passe fourni par le test). Le parcours `e2e/sonde.spec.ts` : `/` renvoie à `/connexion` ; après la connexion, `/sonde` ; code postal 69003 saisi, « Enregistré » affiché.
- [ ] **Le voir échouer :** `npm test -- src/donnees` → échec.
- [ ] **Écrire le code :** les adaptateurs, les deux écrans ; `react-query` pour les lectures.
- [ ] **Le voir réussir :**
  - `npm test -- src/donnees` → réussi ;
  - `npm run e2e -- sonde` → réussi ;
  - tâche « base » de l'intégration continue → `test:integration` réussi.
- [ ] **Commit.**

#### Tâche 0.6 — Déploiement à l'adresse définitive

- [ ] **Créer le projet Vercel relié au dépôt** (connecteur Vercel, ou tableau de bord en prérequis d), avec les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` en production et en aperçu, puis déployer `main`. Consigner l'adresse dans `docs/exploitation.md` et dans `CLAUDE.md`.
- [ ] **Vérifier :**
  - `curl -sI https://<adresse>/` → `200`, avec `x-robots-tag: noindex, nofollow` et `content-security-policy` ;
  - `curl -s https://<adresse>/manifest.webmanifest` → contient `"lang":"fr"` ;
  - Playwright sur la production : `/connexion` affiche « Se connecter ».
- [ ] **Commit** de la documentation.

#### Tâche 0.7 — Sauvegarde quotidienne et restauration d'essai

**Fichiers.** À créer :
- `scripts/sauvegarde/copier.sh` (copie des données et `comptes.json`), `scripts/sauvegarde/restaurer.sh` (migrations, chargement, comparaison des comptes), `scripts/sauvegarde/test-restauration.sh` ;
- `.github/workflows/sauvegarde.yml` et `.github/workflows/restauration.yml` (section 2.7) ;
- `src/interface/composants/EtatSauvegarde.tsx` (« Dernière sauvegarde : aujourd'hui à 04:17 » ; bandeau au-delà de 48 heures).

- [ ] **Écrire le test qui échoue :** `scripts/sauvegarde/test-restauration.sh` charge `supabase/seed.sql` dans la base locale, puis copie, restaure dans une seconde base et compare. Résultat attendu : « Restauration conforme : N tables, lignes identiques ».
- [ ] **Le voir échouer :** `bash scripts/sauvegarde/test-restauration.sh` → échec, scripts absents.
- [ ] **Écrire les scripts et les workflows.**
- [ ] **Le voir réussir :** `bash scripts/sauvegarde/test-restauration.sh` → « Restauration conforme ».
- [ ] **Vérifier en production :**
  - déclencher `sauvegarde.yml` (connecteur GitHub, `actions_run_trigger`) → exécution réussie, artefact `sauvegarde-AAAA-MM-JJ` présent ;
  - `execute_sql` : `select nature, statut, fait_le from journal_sauvegardes order by fait_le desc limit 1` → `sauvegarde`, `reussie`, aujourd'hui ;
  - déclencher `restauration.yml` → exécution réussie, ligne `restauration`, `reussie`.
- [ ] **Vérifier au bout de 48 heures** que les exécutions planifiées ont bien tourné seules.
- [ ] **Commit.**

#### Tâche 0.8 — Recette sur l'iPhone et le PC

**Fichiers.** À créer : `TESTS-IPHONE.md`, sur le modèle de Balise. Ses sections : installation, session, données entre appareils, hors connexion, sauvegarde.

**Critères d'acceptation sur l'iPhone :**
1. L'application s'installe à l'écran d'accueil, avec l'icône et le nom du design, et s'ouvre sans barre de Safari.
2. Connexion dans l'application installée. Après fermeture, puis réouverture le lendemain, la session est toujours ouverte.
3. Le code postal 69003, saisi sur l'iPhone, s'affiche sur le PC après rechargement ; une modification faite sur le PC s'affiche sur l'iPhone.
4. En mode avion, l'application s'ouvre, affiche « Hors connexion », et aucun écran blanc n'apparaît.
5. Aucun moyen de s'inscrire ; je vérifie aussi le refus de l'interface de Supabase (tâche 0.4).
6. Après la première nuit : « Dernière sauvegarde : aujourd'hui », avec l'heure de la copie (heure de Paris).

**Commandes de vérification du lot.** `npm run verifier` ; `npm run test:db:local` ; `npm run e2e` ; puis les contrôles de production des tâches 0.4, 0.6 et 0.7.

**Risques du lot.**
- Session perdue dans l'application installée : critère 2.
- Docker indisponible dans la session : repli `test:db:local`, la vérification complète passe par l'intégration continue.
- Incompatibilité entre `pg_dump` et le session pooler.
- Nom de projet déjà pris chez Vercel.
- Tâches planifiées de GitHub qui ne tournent pas sur un dépôt privé : contrôle à 48 heures.

**Consigne de démarrage, à coller dans une session neuve :**
```text
Lis CLAUDE.md, puis docs/plan.md : sections 1, 2, 3.5 et « Lot 0 ». Exécute le lot 0 tâche par tâche, tel qu'il est détaillé, en tests d'abord, avec un commit par tâche sur la branche de cette session. Avant chaque création de projet (Supabase, Vercel) ou chaque déclenchement de workflow, demande-moi mon accord. Dis-moi exactement quand faire les prérequis (a) à (d). À la fin, lance les commandes de vérification du lot, montre-moi leur sortie, mets à jour TESTS-IPHONE.md et la section 11 du plan, puis ouvre une demande de fusion en brouillon.
```

### Lot 1 — Règles de calcul, socle du design, vendeurs et transporteurs

**Objectif.** Livrer le module de règles complet (section 4) et ses tests ; le socle visuel du design ; des vendeurs et des transporteurs utilisables.

**Contenu.**
- **Module de règles :** `src/domaine/*` (sections 4.1 à 4.7), cas T1 à T37, seuil de couverture de 100 % des lignes sur `src/domaine`.
- **Base :** migration des tables `vendeurs` et `transporteurs`, avec leurs tests pgTAP (règles d'accès, contraintes, suppression refusée pour un vendeur utilisé, testée au lot 2).
- **Dépôt :** méthodes `listerVendeurs`, `lireVendeur`, `enregistrerVendeur`, `archiverVendeur`, `supprimerVendeur`, et leurs équivalents pour les transporteurs.
- **Socle du design :** `tokens.css`, `theme.css`, thème sombre, `audit:jetons`, et les composants du lot 1 (section 7.3).
- **Écrans :** Plus (partiel), Vendeurs, Vendeur, Vendeur formulaire (Manuel), Transporteurs, Transporteur formulaire (Manuel, avec « Tester le lien »).

**Critères d'acceptation sur l'iPhone et le PC.**
1. Créer « Altitude Running » avec sa politique (14 jours après réception complète, retour gratuit en point relais et en bureau de poste, remboursement sous 10 jours) et la retrouver sur le PC.
2. Archiver un vendeur : il passe dans les archivés et peut être réactivé.
3. Créer un transporteur avec `{numero}` et `{code_postal}` : « Tester le lien » ouvre l'adresse avec le numéro et le code postal remplacés.
4. Le thème sombre suit le réglage de l'iPhone. En 375 px, aucun libellé n'est tronqué.

**Commandes de vérification.**
- `npm run verifier` → code 0, audit des jetons à 0 violation.
- `npx vitest run --coverage src/domaine` → T1 à T37 réussis, 100 % des lignes.
- `npm run test:db:local` → tests des tables `vendeurs` et `transporteurs` réussis.
- `npm run e2e -- referentiels` → réussi.
- Captures comparées à `vendeurs.html`, `vendeur-detail.html`, `vendeur-formulaire.html`, `transporteurs.html` et `transporteur-formulaire.html`.

**Risques.**
- Volume du lot : le module de règles se fait en premier, entièrement testé, avant les écrans.
- Fidélité des composants au design : contrôle structurel par `data-composant`.

**Consigne de démarrage :**
```text
Lis CLAUDE.md, puis docs/plan.md : sections 1, 3, 4, 7 et « Lot 1 ». Exécute le lot 1 : détaille-le d'abord tâche par tâche sur le modèle du lot 0 (fichiers, interfaces, test écrit d'abord, commande de vérification et résultat attendu) et soumets-moi ce détail ; après mon accord, exécute-le en tests d'abord, un commit par tâche. Commence par le module de règles et ses tests T1 à T37. À la fin, lance les commandes de vérification du lot et montre-moi leur sortie, mets à jour TESTS-IPHONE.md et la section 11, puis ouvre une demande de fusion en brouillon.
```

### Lot 2 — Commandes, articles, colis et réceptions

**Objectif.** Saisir une commande à la main avec ses articles et ses colis, cocher les réceptions, voir la date limite, son origine et son motif de report.

**Contenu.**
- **Base :** migrations des tables `commandes`, `articles` et `colis`, avec les clés composées et les fonctions `enregistrer_commande` et `marquer_colis_recu`, testées par pgTAP.
- **Dépôt :** commandes avec articles et colis.
- **Écrans :**
  - Commandes, avec les filtres « En cours » et « Archivées » ; « À retourner » et « Retours en cours » prennent leur sens au lot 3.
  - Commande, avec tous ses états.
  - Commande, formulaire (Manuel), avec création d'un vendeur à la volée.
  - La feuille « Ajouter ».
- **Actions :**
  - cocher un article reçu : date du jour, modifiable ;
  - cocher un colis reçu : ses articles sont cochés à la même date ;
  - « Je garde tout », « Scinder », « Archiver », « Supprimer » avec la liste de ce qui part ;
  - liens de suivi et de retrait ;
  - proposition automatique du transporteur dès la saisie d'un numéro de suivi, par le motif de numéro.
- **Réglages :** code postal.
- **Jeu de démonstration :** reconstitué depuis les maquettes dans `e2e/donnees-demonstration.ts` (H14). Quand une maquette n'affiche pas une date, elle se déduit de l'échéance affichée : par exemple une réception le 05/12/2026 pour une limite au 21/12/2026, reportée du 19/12.
- **Composants :** ceux du lot 2.

**Critères d'acceptation sur l'iPhone et le PC.**
1. Saisir la commande AR-48213 (deux articles, un colis) en moins de 3 minutes (estimation).
2. Cocher le colis reçu le 05/12/2026 : la date limite affiche « lun. 21/12/2026 », « reportée du samedi 19/12 au lundi 21/12 (week-end) », « Origine : délai légal (14 jours après réception) ».
3. « Suivre le colis » ouvre la page du transporteur ; « Code de retrait » ouvre l'adresse enregistrée.
4. « Je garde tout » retire l'échéance.
5. Supprimer une commande affiche la liste des colis et retours supprimés avec elle.
6. Corriger une date de réception recalcule aussitôt la date limite (T9).

**Commandes de vérification.**
- `npm run verifier`.
- `npm run test:db:local` → clés composées ; contrainte statut et date ; atomicité de `enregistrer_commande` (un article invalide annule toute l'écriture).
- `npm run e2e -- commandes` → les états de `commande-detail.html` reproduits avec le jeu de démonstration.
- `execute_sql` : `select column_name from information_schema.columns where table_schema = 'public' and table_name = 'commandes'` → aucune colonne de statut ni d'échéance (H11).

**Risques.**
- Complexité du formulaire (articles, colis, rattachement) : sous-formulaires testés à part.
- Fuseau horaire au moment de cocher « aujourd'hui » : `aujourdhuiAParis` (T18).

**Consigne de démarrage :** celle du lot 1, avec « Lot 2 » et les sections 3, 4.3 à 4.6 et 7.

### Lot 3 — Retours, remboursements et écran « À traiter »

**Objectif.** L'application complète, en saisie manuelle : retours sur tout ou partie des articles, étapes datées, dates limites d'envoi et de remboursement, montants et écarts, écran « À traiter », réglages, simulation.

**Contenu.**
- **Base :** migrations des tables `retours` et `retour_articles`, avec le déclencheur de quantité et la fonction `enregistrer_retour`.
- **Écrans :**
  - Retours, avec les filtres En cours, Terminés et Archivés.
  - Retour.
  - Retour, formulaire (Manuel), avec un retour créé depuis une commande, articles et quantités présélectionnables.
  - À traiter, en page d'accueil, avec la pastille du compteur.
  - Réglages, complet hors « Heure d'envoi ».
  - Simulation.
  - Plus : « Dernière sauvegarde ».
- **Sonde :** retirée.
- **Filtres** « À retourner » et « Retours en cours » de la liste des commandes.
- **Composants :** ceux du lot 3.
- **Seuils :** les délais de rappel propres au vendeur, champ du formulaire du vendeur.

**Critères d'acceptation sur l'iPhone et le PC.**
1. Créer un retour sur un article sur deux : la commande garde la date limite de l'article restant.
2. Cocher « Déclaré au vendeur » : « Envoyer le retour » apparaît avec la date limite d'envoi et son origine.
3. Cocher « Envoyé » : le remboursement attendu s'affiche (T8).
4. Saisir un montant annoncé différent de l'attendu : l'écart est signalé.
5. La simulation au 17/12/2026, avec le jeu de démonstration, reproduit `a-traiter.html` : En retard 3, Urgent 2, Bientôt 1, Colis attendus 2, Plus tard 2, pastille 5.
6. Modifier un seuil dans les réglages change le classement.

**Commandes de vérification.**
- `npm run verifier`.
- `npx vitest run src/domaine/echeances.test.ts` → T29 à T35 et T38 réussis.
- `npm run test:db:local` → déclencheur de quantité, clés composées.
- `npm run e2e -- a-traiter retours`.

**Risques.**
- Lisibilité de « À traiter » avec beaucoup d'éléments : section « Plus tard » repliée, tri strict.
- Ordre des étapes : avertissements plutôt que blocages (section 3.2).

**Consigne de démarrage :** celle du lot 1, avec « Lot 3 » et les sections 3, 4.5, 4.7 et 7.

### Lot 4 — Import par IA des vendeurs, des commandes et des retours

**Objectif.** Une commande saisie en moins d'une minute grâce à l'onglet « JSON IA », à l'ajout comme à la modification.

**Contenu.**
- `src/import-ia/*` (section 6) et ses tests.
- Un corpus d'au moins dix réponses d'IA réelles, collectées pendant le lot avec ton accord et débarrassées de toute donnée personnelle, dans `src/import-ia/__corpus__/`.
- L'onglet « JSON IA » des formulaires vendeur, commande et retour.
- Les composants du lot 4 ; les champs pré-remplis marqués ; la proposition de créer un vendeur ou un transporteur inconnu ; l'aperçu des changements en modification.

**Critères d'acceptation sur l'iPhone et le PC.**
1. Le parcours de la section 7.6 en moins d'une minute, sur trois essais.
2. Un JSON d'un autre type est refusé avec le message prévu.
3. Toutes les erreurs sont listées, en français, avec le nom des champs.
4. Un vendeur inconnu donne lieu à « Créer ce vendeur », pré-rempli.
5. En modification, l'aperçu liste les champs qui changent, et une valeur `null` n'efface rien.

**Commandes de vérification.**
- `npm run verifier`.
- `npx vitest run src/import-ia` → corpus, balises de bloc de code, texte autour de l'objet, virgule décimale, mauvais type, rapprochements de la section 6.6.
- `npm run e2e -- import`.

**Risques.**
- Réponses d'IA variables : lecture tolérante et corpus réel.
- Valeurs inventées par l'IA : règle du `null`, relecture obligatoire, champs marqués.

**Consigne de démarrage :** celle du lot 1, avec « Lot 4 » et la section 6.

### Lot 5 — Finitions, installation et grand écran

**Objectif.** Recette complète sur l'iPhone et le PC : chaque écran dans tous ses états, l'écran d'installation, la mise en page pour grand écran, l'accessibilité et la mise à jour de l'application.

**Contenu.**
- États vide, chargement, erreur et alerte vérifiés sur chaque écran (section 7.2).
- Écran « Installation » affiché dans Safari quand l'application n'est pas installée (détection du mode autonome).
- Colonne centrée de 720 px avec focus clavier et survol (Q2).
- Libellés accessibles : contrôle au lecteur d'écran VoiceOver et par les rôles dans les tests Playwright ; agrandissement du texte jusqu'à 200 %.
- Bandeau de mise à jour.
- Le cas échéant, les maquettes complémentaires de la section 7.8.

**Critères d'acceptation sur l'iPhone et le PC.**
1. `TESTS-IPHONE.md` entièrement coché.
2. Dans Safari, l'adresse non installée affiche l'écran « Installation ».
3. Sur PC (Chrome ou Edge), chaque action se fait au clavier.
4. Une nouvelle version publiée propose le bandeau, puis s'installe après l'appui.

**Commandes de vérification.**
- `npm run verifier`.
- `npm run e2e` → captures de tous les écrans et états, en 402, 375 et 1280 px.
- `npm run audit:jetons` → 0 violation.

**Risques.**
- Écarts de rendu entre la session Linux et l'iPhone : la recette sur l'iPhone fait foi.

**Consigne de démarrage :** celle du lot 1, avec « Lot 5 » et la section 7.

### Lot 6 — Souhaitables

**Objectif.** Recherche, export et import JSON de toutes les données, import par IA des transporteurs.

**Contenu.**
- **Recherche** dans Commandes et Retours : vendeur, article, numéro de commande, numéro de suivi, avec `normaliserNom`.
- **Écran Données :** export `butoir-sauvegarde-AAAA-MM-JJ.json` par la feuille de partage ; import avec aperçu et remplacement par `importer_tout`. La date du dernier export s'affiche ; un rappel dans « Plus » propose l'export mensuel (Q6).
- **Onglet JSON IA** du formulaire du transporteur.

**Critères d'acceptation sur l'iPhone et le PC.**
1. Retrouver une commande par son numéro de suivi.
2. Exporter sur l'iPhone, ranger le fichier dans Fichiers, puis réimporter sur le PC : aperçu, remplacement, données identiques.
3. Créer un transporteur par JSON IA.

**Commandes de vérification.**
- `npm run verifier`.
- `npm run test:db:local` → `importer_tout` atomique ; un fichier invalide ne change rien.
- `npm run e2e -- donnees recherche`.

**Risques.**
- Un import qui remplace tout : aperçu obligatoire, et une sauvegarde serveur existe de toute façon.

**Consigne de démarrage :** celle du lot 1, avec « Lot 6 » et les sections 3.6 et 6.

### Lot 7 — Notifications (à replanifier)

Prérequis : ta décision sur le canal. Le lot se détaille alors comme le lot 0, avec sa propre balle traçante : un message reçu sur l'iPhone, envoyé par la tâche planifiée. Voir la section 5.

**Plus tard, hors lots :** pastille de compteur sur l'icône, flux de calendrier des échéances, rappel de livraison en retard, consultation hors ligne, prompts modifiables dans les réglages, extraction directe par une IA appelée depuis l'application.

---

## 9. CLAUDE.md

Texte à écrire à la racine du dépôt après l'approbation du plan, sur le modèle de l'`AGENTS.md` de Balise. Il est court, et limité à ce qui ne se devine pas en lisant le code.

```markdown
# Butoir — règles permanentes

Application web installable (iPhone, écran d'accueil) et utilisable sur PC, qui suit les achats en ligne :
commandes, colis, retours et remboursements. Un seul utilisateur, français uniquement.

Avant tout lot : lire `docs/plan.md` (hypothèses, architecture, section du lot). Cahier des charges :
`docs/cahier-des-charges.md`. Design : `design/` (source visuelle, ne pas modifier ; lire `design/LISEZMOI.md`).
Procédures d'exploitation : `docs/exploitation.md`. Adresse de production : consignée au lot 0 dans `docs/exploitation.md`.

## Architecture
- Application monopage Vite, React, TypeScript strict, Tailwind CSS 4, publiée sur Vercel ; compte et données chez
  Supabase (supabase-js, règles d'accès par ligne). Aucun serveur à écrire.
- `src/domaine` : les règles métier, pures et testées ; n'importe ni React, ni Supabase, ni le navigateur.
- `src/donnees` : port `DepotDonnees`, adaptateurs `supabase` et `memoire` (tests, tests de bout en bout, développement).
- Statuts et échéances jamais stockés : ils se recalculent à partir des faits.
- Écriture sur plusieurs tables : une fonction Postgres en une requête (`enregistrer_commande`…), jamais plusieurs appels.

## Commandes
- `npm ci` ; `npm run dev` (port 8080) ; `npm run verifier` (types, lint, tests, construction, et audit des jetons à partir du lot 1).
- `npm test -- <chemin>` ; `npm run e2e -- <nom>` (Playwright, adaptateur mémoire).
- Base : `npm run test:db` (Supabase local, Docker) ; sans Docker dans la session : `npm run test:db:local`.
- Playwright : la session cloud fournit Chromium ; si `@playwright/test` diffère de la version installée, lancer avec
  `executablePath: '/opt/pw-browsers/chromium'`.

## Règles du domaine
- Dates métier : texte `AAAA-MM-JJ` (type `DateCalendaire`), calculées en arithmétique entière dans `dates.ts`.
  « Aujourd'hui » = `aujourdhuiAParis()`. ESLint refuse `new Date(` et `Date.parse(` ailleurs dans `src/domaine`.
- Montants : centimes entiers ; affichage `12,90 €` par `formaterMontant`.
- Délai légal : réception du dernier article non annulé et non exclu + 14 jours, reporté au premier jour qui n'est ni
  samedi, ni dimanche, ni l'un des 11 jours fériés de métropole ; urgence et rappels calés sur l'échéance avant report.
- Une règle change : son test change d'abord, dans `src/domaine`, avec le cas du cahier des charges qui le justifie.
- Import IA : rien n'est enregistré sans relecture ; une valeur `null` n'efface jamais une valeur existante.

## Base de données
- Migrations `supabase/migrations` : additives, compatibles avec la version précédente de l'interface, jamais modifiées
  après fusion ; appliquées en production par `base-de-donnees.yml` à la fusion sur `main`.
- Chaque table : colonne `proprietaire`, règles d'accès par ligne, test pgTAP dans `supabase/tests`.
- Seule la clé publishable va dans l'interface (`VITE_SUPABASE_PUBLISHABLE_KEY`). Mot de passe de la base et phrase de
  chiffrement : secrets GitHub uniquement, jamais dans le dépôt.

## Interface
- `src/interface/theme/tokens.css` est une copie exacte de `design/tokens.css` ; aucune couleur ni taille en pixels en dur
  ailleurs (`npm run audit:jetons`).
- Un composant = un `data-composant` de `design/composants.html`, dont il garde l'attribut. Cibles tactiles ≥ 44 px,
  champs ≥ 16 px ; urgence = couleur + libellé + icône Lucide, toujours ensemble.
- Formats : `08/12/2026`, `mar. 08/12/2026`, `12,90 €` (espace insécable), chiffres tabulaires.

## Livraison
- Dépendance ajoutée : `package.json` et `package-lock.json` (Vercel installe avec `npm ci`).
- Construction fonctionnelle à chaque commit ; ne modifier que ce que le lot demande ; n'inventer aucune donnée.
- Fin de lot : `npm run verifier` vert, `TESTS-IPHONE.md` à jour, colonne « État » de la section 11 du plan à jour.
```

---

## 10. Risques et parades

| # | Risque | Probabilité | Impact | Parade | Lot |
|---|---|---|---|---|---|
| R1 | **Notifications sur iOS.** Elles sont reportées : une échéance peut passer si l'application n'est pas ouverte | Moyenne | Fort | « À traiter » en page d'accueil, pastille du compteur, échéances dépassées affichées jusqu'à leur traitement ; reprise du sujet au lot 7 | 3, 7 |
| R2 | **Installation de l'application.** L'application installée a un stockage et une session séparés de Safari ; un service worker ancien peut servir une version périmée | Moyenne | Moyen | Connexion par mot de passe, sans lien envoyé par e-mail (H1) ; mode `prompt` et bandeau de mise à jour ; `sw.js`, `index.html` et le manifeste sans cache ; recette de la tâche 0.8 | 0, 5 |
| R3 | **Exploitation et offre gratuite.** Mise en pause du projet, quota de projets, changement des conditions | Faible à moyenne | Moyen | Maintien en activité quotidien, alerte de Supabase, remise en service en un clic pendant 90 jours, passage à Pro sans changer le code (section 2.7) | 0 |
| R4 | **Sécurité.** Une règle d'accès oubliée exposerait des données, car la clé publique est dans l'interface | Faible | Fort | Tests pgTAP par table, contrôle des règles et `get_advisors` à chaque lot, `anon` sans droits | 0 à 6 |
| R5 | **Secrets.** Mot de passe de la base dans GitHub ; anciennes clés de Supabase arrêtées fin 2026 | Faible | Fort | Secrets GitHub uniquement, rotation documentée, nouvelles clés dès le lot 0 (Q8) | 0 |
| R6 | **Sauvegarde.** Copie illisible ou tâche planifiée silencieusement arrêtée | Faible | Fort | Restauration d'essai hebdomadaire de l'artefact réel, journal en base, bandeau au-delà de 48 heures, export JSON mensuel | 0, 6 |
| R7 | **Fiabilité des données extraites par l'IA.** Valeurs inventées ou mal lues | Moyenne | Moyen | Règle du `null`, validation complète, champs marqués « IA », relecture obligatoire, rapprochements explicites, source et date de la politique d'un vendeur | 4 |
| R8 | **Décalages de dates.** Une conversion en temps universel décale d'un jour | Moyenne sans parade | Fort | Type `DateCalendaire`, arithmétique entière, `aujourdhuiAParis` seule porte d'entrée, règle ESLint, tests T18 et T19, dates de Supabase reçues en texte (H4, test au lot 0) | 0, 1 |
| R9 | **Intégration d'un design produit par une autre IA.** Design limité à l'iPhone, notifications dessinées, polices propres à Apple | Certaine | Faible | Écarts listés (section 7.7), colonne centrée sur PC, demande complémentaire prête (section 7.8), copie exacte des jetons testée, audit des valeurs en dur | 1 à 5 |
| R10 | **Règles légales mal transcrites ou modifiées.** | Faible | Fort | Module unique, cas de test datés et sourcés, sources en section 12 ; une modification passe d'abord par un test | 1 |
| R11 | **Tâches planifiées de GitHub.** Retard, abandon en période de charge, désactivation après 60 jours d'inactivité d'un dépôt public | Faible | Moyen | Dépôt privé, rattrapage le lendemain, bandeau de l'application, contrôle à 48 heures (tâche 0.7) | 0 |
| R12 | **Dépendance à Vercel Hobby.** Usage personnel non commercial | Faible | Faible | L'application est statique : elle se déplace sur un autre hébergeur sans changer le code | — |

---

## 11. Traçabilité exigence → lot

La colonne « État » est tenue à jour à chaque fin de lot (« à faire », « fait », « reporté »).

| # | Exigence (section du cahier des charges) | Lot | Preuve | État |
|---|---|---|---|---|
| E1 | 3 · Vendeurs : liste paramétrable, ajouter, modifier, archiver ; un vendeur utilisé s'archive au lieu de se supprimer | 1 (suppression refusée : test au lot 2) | pgTAP, e2e `referentiels` | fait (suppression d'un vendeur utilisé refusée : lot 2, pgTAP et contrat du dépôt) |
| E2 | 3 · Vendeur : nom, site web, domaine, nature (4 valeurs) | 1 | Schéma, e2e | fait |
| E3 | 3 · Politique : délai, point de départ (4), droit légal (oui par défaut, non pour un particulier), retour gratuit ou payant avec coût, modes (4), délai d'envoi, délai de remboursement | 1 | Schéma, pgTAP, e2e | fait |
| E4 | 3 · Liens : portail de retour ou rétractation en ligne ; service client (e-mail, téléphone, page) | 1 | e2e | fait |
| E5 | 3 · Transporteur habituel, délais de rappel propres, notes, source de la politique (lien et date) | 1 (seuils utilisés au lot 3) | e2e, T34 | fait |
| E6 | 3 · Transporteurs : liste paramétrable ; modèle d'adresse `{numero}` et `{code_postal}` (réglages, modifiable par colis) ; motif de numéro ; service client ; notes | 1, 2 (code postal du colis) | T36, e2e | fait (code postal du colis et des réglages dans le lien de suivi : lot 2) |
| E7 | 3 · Commandes : ajouter, modifier, archiver ; supprimer après confirmation listant colis et retours | 2 | e2e `commandes` | fait (retours listés dans le dialogue de suppression : lot 3) |
| E8 | 3 · Site et vendeur choisis dans la liste, identiques par défaut ; création d'un vendeur à la volée | 2 | e2e | fait au lot 2 |
| E9 | 3 · Numéro, lien, date, montant total, frais de livraison, devise (euro par défaut), date limite annoncée, notes | 2 | Schéma, e2e | fait au lot 2 |
| E10 | 3 · Articles : désignation, référence, variante, quantité, prix, statut (attendu, reçu, annulé ou jamais livré, conservé), date de réception, exclu ; scission ; « à retourner » et « retourné » déduits des retours | 2, 3 (états déduits) | pgTAP, `etatArticle` | fait (« à retourner » et « retourné » déduits des retours au lot 3) |
| E11 | 3 · Colis multiples : transporteur, suivi, lien construit, QR ou code de retrait, livraison prévue, articles contenus, réception ; cocher un colis coche ses articles | 2 | `marquer_colis_recu` (pgTAP), e2e | fait au lot 2 |
| E12 | 3 · « Reçu » : date du jour modifiable ; « Je garde tout » | 2 | e2e, T29 | fait au lot 2 |
| E13 | 3 · Statut calculé de la commande (5 valeurs, date de réception finale) | 2 | T10, T27, T28 | fait au lot 2 (badge et carte) |
| E14 | 3 · Retours : ajouter, modifier, supprimer, archiver ; plusieurs par commande ; tout ou partie des articles et des quantités | 3 | pgTAP (déclencheur de quantité), e2e | fait au lot 3 (déclencheur de quantité, `enregistrer_retour`, formulaire, fiche, archivage, suppression) |
| E15 | 3 · Retour : commande, articles, numéro, motif, mode | 3 | e2e | fait au lot 3 |
| E16 | 3 · Étapes datées (date du jour par défaut) ; retour sans étape = « je veux retourner » | 3 | `etatRetour`, e2e | fait au lot 3 (étapes cochables à la date du jour, modifiable) |
| E17 | 3 · Colis retour : transporteur, suivi, lien, étiquette ou QR de dépôt, date limite d'envoi indiquée | 3 | e2e | fait au lot 3 |
| E18 | 3 · Montants attendu (calculé, modifiable), annoncé, constaté ; écarts signalés | 3 | T30, T32 | fait au lot 3 (critère 4) |
| E19 | 3 · Réglages : délais par défaut (7 et 2 jours), code postal, marges de remboursement | 2, 3 | e2e | fait (code postal au lot 2 ; seuils, retard toléré et vérification au lot 3) |
| E20 | 3 · Réglages : heure d'envoi (9 h, heure de Paris), appareils abonnés, notification de test | 7 (colonne `heure_envoi` créée au lot 0) | — | reporté |
| E21 | 4 · Module pur, indépendant de l'interface et du stockage, entièrement couvert | 1 | Couverture de 100 % des lignes, règle ESLint | fait |
| E22 | 4 · Dates calendaires en heure de Paris, sans conversion en temps universel | 1 | T18, T19, H4 | fait |
| E23 | 4 · Délai légal de 14 jours, jour de réception non compté | 1 | T1, T2 | fait |
| E24 | 4 · Plusieurs biens : dernier bien ; pas commencé tant qu'un article non annulé est attendu ; dernier attendu annulé | 1 | T6, T26 | fait |
| E25 | 4 · Report samedi, dimanche, férié (lundi de Pâques, Ascension, lundi de Pentecôte compris) | 1 | T3, T4, T5, T11 à T17 | fait |
| E26 | 4 · Ni vendeur sans droit légal, ni article exclu | 1 | T20, T21 | fait |
| E27 | 4 · Délai commercial sans report ; date annoncée qui le remplace | 1 | T7, T22 à T25 | fait |
| E28 | 4 · Date effective la plus tardive ; légal non commencé : pas de date effective, date commerciale indicative, aucun rappel | 1 | T6, T7 | fait |
| E29 | 4 · Date limite de la commande : la plus proche des articles concernés ; origine et motif de report affichés | 1, 2 (affichage) | T7, e2e | fait (affichage du lot 2 : bloc d'échéance de la commande) |
| E30 | 4 · Rappels calés sur l'échéance avant report | 1, 3 | T3, T23, T33 | fait (règle ; À traiter : lot 3) |
| E31 | 4 · Date limite d'envoi : saisie, sinon délai du vendeur, sinon 14 jours | 1 | T8a, T8b | fait |
| E32 | 4 · Date légale de remboursement = la plus tardive de déclaration + 14 jours et date d'envoi | 1 | T8c, T8d | fait |
| E33 | 4 · Date de remboursement attendue | 1 | T8d | fait |
| E34 | 4 · Les dix cas de test obligatoires | 1 | T1 à T10 | fait |
| E35 | 5 · Canal Web Push, VAPID, écran d'activation, appareils, nettoyage ; repli par e-mail | 7 | — | reporté |
| E36 | 5 · Moteur : tâche planifiée, calcul à chaque passage, journal d'envoi unique, rattrapage | 7 | — | reporté |
| E37 | 5 · Mode simulation avec date fictive | 3 (« À traiter » simulé), 7 (messages) | e2e `a-traiter` | partiel : « À traiter » à une date fictive fait au lot 3 ; messages au lot 7 |
| E38 | 5 · Vers 9 h heure de Paris, résumé au-delà de trois rappels, appui qui ouvre l'objet | 7 (adresse par objet prête au lot 2) | — | reporté |
| E39 | 5 · Rappels 1 à 5 avec les délais du vendeur, sinon ceux par défaut | 3 (éléments « À traiter »), 7 (envoi) | T31 à T35 | partiel : éléments de « À traiter » faits au lot 3 ; envoi au lot 7 |
| E40 | 5 · Écran « À traiter » : mêmes échéances, triées par urgence, dépassées comprises | 3 | T35, T38, e2e | fait au lot 3 (critères 5 et 6) |
| E41 | 6 · Onglet « JSON IA » pour vendeur, transporteur, commande, retour, à l'ajout et à la modification ; « Copier le prompt » | 4 (vendeur, commande, retour), 6 (transporteur) | e2e `import` | partiel : vendeur, commande et retour faits, à l'ajout et à la modification (`e2e/import-ia-vendeur.spec.ts`, `import-ia-commande.spec.ts`, `import-ia-retour.spec.ts`) ; transporteur au lot 6 |
| E42 | 6 · Prompt généré : date du jour, noms des vendeurs et transporteurs, schéma | 4 | Test d'instantané des prompts | fait pour vendeur, commande et retour (`src/import-ia/prompts.test.ts`, instantanés) ; transporteur au lot 6 |
| E43 | 6 · Consignes à l'IA (objet unique, `type`, `version_schema`, dates, nombres, devise ISO, `null`, source de la politique) | 4 | Section 6.2, instantané | fait pour vendeur, commande et retour (consignes propres à chaque prompt, modèle TrailRaceAtlas) ; bloc commun du transporteur au lot 6 |
| E44 | 6 · Lecture tolérante, même schéma que le formulaire, toutes les erreurs en français, refus d'un autre type | 4 | Corpus, tests de `lecture.ts` | fait pour vendeur, commande et retour (`lecture.test.ts`, `import-*.test.ts`, `analyse*.test.ts`, corpus de douze cas fabriqués) ; dix réponses réelles à ajouter au corpus à la recette |
| E45 | 6 · Pré-remplissage puis enregistrement après relecture ; aperçu des changements en modification | 4 | e2e | fait pour vendeur, commande et retour (pré-remplissage marqué, relecture, aperçu « Ce que l'IA change » ; fusion sans suppression en modification) |
| E46 | 6 · Rapprochements (vendeur, transporteur, articles d'un retour) ; création proposée pré-remplie | 4 | Tests de `rapprochement.ts` | fait (vendeur, site, transporteur, articles d'un retour, commande d'un retour, articles des colis ; « Créer ce vendeur » et « Créer ce transporteur » pré-remplis) |
| E47 | 7 · Logique séparée de la présentation ; composants neutres ; thème par jetons | 1 | Organisation du code, test de copie des jetons, audit | fait |
| E48 | 7 · Cahier de design tôt dans le plan | Sans objet : design livré le 29/11/2026 | Section 7 | fait |
| E49 | 7 · Mobile d'abord, zones sûres, cibles tactiles larges, français, `JJ/MM/AAAA`, `12,90 €`, états vide, chargement, erreur et alerte | 1 à 5 | Captures, `TESTS-IPHONE.md` | à faire |
| E50 | 8 · Filtres (en cours, à retourner, retours en cours, archivées) | 2, 3 | e2e | fait (« À retourner » et « Retours en cours » au lot 3) |
| E51 | 8 · Recherche par vendeur, article, numéro de commande, numéro de suivi | 6 | e2e `recherche` | à faire |
| E52 | 8 · Sécurité : compte à mon nom, données visibles de moi seul, secrets jamais dans le dépôt | 0 | Tâches 0.3 et 0.4, `get_advisors` | fait |
| E53 | 8 · HTTPS et renouvellement automatique du certificat | 0 | Tâche 0.6 (Vercel) | fait |
| E54 | 8 · Redémarrage automatique des services | 0 | Sans objet : services gérés par Vercel et Supabase | fait |
| E55 | 8 · Sauvegarde quotidienne hors du serveur, restauration testée | 0 | Tâche 0.7 | à faire |
| E56 | 8 · Mises à jour de sécurité | 0 | Dependabot ; plateformes gérées | fait |
| E57 | 8 · Alerte si la tâche planifiée cesse de tourner | 0 | Journal, bandeau au-delà de 48 heures, e-mail de GitHub | à faire |
| E58 | 8 · Déploiement reproductible depuis le dépôt | 0 | Section 2.6, `docs/exploitation.md` | fait |
| E59 | 8 · Export et import de toutes les données en JSON | 6 | e2e `donnees`, `importer_tout` | à faire |
| E60 | 8 · Installation : manifeste français, icônes, plein écran, adresse définitive fixée au lot 0 | 0 | Tâches 0.2, 0.6, 0.8 | à faire |
| E61 | 8 · Tests automatiques des règles et de la sélection des rappels ; recette manuelle de l'installation sur l'iPhone | 0, 1, 3 ; notifications au lot 7 | `npm run verifier`, `TESTS-IPHONE.md` | à faire |
| E62 | Ajout du 29/11/2026 · Utilisation sur PC | 0 (données partagées), 5 (grand écran) | Critère 3 du lot 0, lot 5 | à faire |

État au 30/11/2026, à la clôture du lot 0 (demande de fusion du lot 0) :
- **E52, E53, E54, E56, E58 : faits.** Règles d'accès prouvées par pgTAP et contrôlées en production (tâche 0.4), HTTPS et HSTS servis par Vercel (tâche 0.6), Dependabot actif, déploiement reproductible décrit dans `docs/exploitation.md`.
- **E55 et E57 : à faire jusqu'à la première sauvegarde réelle.** La chaîne copie → restauration est verte en local et dans l'intégration continue ; `sauvegarde.yml` et `restauration.yml` ne peuvent être lancés qu'une fois fusionnés sur `main` (branche par défaut), puis contrôlés à 48 heures.
- **E60, E61, E62 : à faire jusqu'à la recette** de `TESTS-IPHONE.md` sur l'iPhone et le PC (installation, session, données entre appareils), après la fusion.

État au 30/11/2026, à la clôture du lot 1 (demande de fusion du lot 1) :
- **E1 à E6, E21 à E34, E47 : faits.** Module de règles complet (T1 à T37, 100 % des lignes de `src/domaine`), tables
  `vendeurs` et `transporteurs` (pgTAP), dépôt (suite de contrat en mémoire et contre Supabase local), socle du design
  (jetons, thème sombre, audit à 0 violation, 23 composants), écrans des vendeurs et des transporteurs (e2e
  `referentiels`, captures en 402 et 375 px). Restent pour les lots suivants : la suppression refusée d'un vendeur
  utilisé (E1) et le code postal propre au colis (E6) au lot 2, l'affichage de la date limite (E29) au lot 2,
  l'écran « À traiter » (E30) au lot 3.

---

## 12. Sources

Lues le 28 ou le 29/11/2026. Les pages marquées « extrait » ont été lues par un moteur de recherche ou par l'outil de recherche documentaire du fournisseur, sans ouverture directe de la page.

- **Supabase.**
  - [Project Pausing](https://supabase.com/docs/guides/platform/free-project-pausing) : pause après 7 jours, quelques requêtes par jour suffisent, restauration pendant 90 jours (outil documentaire officiel). Un résumé de recherche cite une autre page qui évoquerait un an : écart non résolu, la page officielle lue dit 90 jours.
  - [Database Backups](https://supabase.com/docs/guides/platform/backups) : sauvegardes quotidiennes des offres payantes, 7 jours en Pro, export conseillé en gratuit.
  - [Production Checklist](https://supabase.com/docs/guides/deployment/going-into-prod) : sauvegardes non téléchargeables en gratuit, durabilité des disques.
  - [Manage Compute usage](https://supabase.com/docs/guides/platform/manage-your-usage/compute) : Pro à 25 $, 10 $ de crédits de calcul.
  - [Billing FAQ](https://supabase.com/docs/guides/platform/billing-faq) : deux projets gratuits, projets en pause non comptés (extrait).
  - [General configuration](https://supabase.com/docs/guides/auth/general-configuration) : « Allow new users to sign up » (page lue le 29/11/2026).
  - [Connecting to Postgres](https://supabase.com/docs/guides/database/connecting-to-postgres) : pooler partagé uniquement en IPv4, mode session (page lue le 29/11/2026).
  - [Tutoriel Next.js](https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs) : clé publique exposée par conception, anciennes clés jusqu'à la fin de 2026.
  - [Changelog : 0,5 Go par projet gratuit](https://supabase.com/changelog/33121-relaxing-database-size-limit-on-free-plan-0-5-gb-database-size-per-project) (extrait).
- **Vercel.**
  - [Cron Jobs, usage and pricing](https://vercel.com/docs/cron-jobs/usage-and-pricing) (extrait).
  - [Schedules](https://vercel.com/docs/schedules/limits), en bêta publique (outil documentaire officiel ; utile au lot 7).
- **GitHub.** [Disable and enable workflows](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows) : désactivation après 60 jours, documentée pour les dépôts publics (extrait).
- **Droit.**
  - [service-public.gouv.fr, fiche F10485](https://www.service-public.gouv.fr/particuliers/vosdroits/F10485) : exemple du 3 au 17 juin, dernier bien, report au jour ouvrable (vérifiée par l'utilisateur le 28/11/2026 ; extrait relu le 29/11/2026).
  - [Légifrance, articles L221-18 à L221-28 du Code de la consommation](https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006069565/LEGISCTA000032221365/) (référence, non relue en détail).
- **Apple et WebKit.**
  - [Updates to Storage Policy](https://webkit.org/?p=14403) : quota et éviction (extrait).
  - [Bogue WebKit 181849](https://bugs.webkit.org/show_bug.cgi?id=181849) : stockage de l'application installée séparé de Safari, par choix de conception.
  - [Forum Apple 710157](https://developer.apple.com/forums/thread/710157) : l'application installée échappe à l'effacement après 7 jours.
  - [OneSignal, Web Push for iOS](https://documentation.onesignal.com/docs/web-push-for-ios) : « Ouvrir comme app web » activé par défaut depuis iOS 26 (source tierce).
- **Registre npm**, interrogé le 29/11/2026 : versions de la section 2.3, et dépendances d'appairage de `vite-plugin-pwa` 2.0.0, `@vitejs/plugin-react` 6.3.0, `@hookform/resolvers` 7.0.9 et `typescript-eslint` 8.74.0.
- **Balise**, dépôt `Dietoreborn/ultra-companion` lu le 28/11/2026 : `AGENTS.md`, `package.json`, `vite.config.ts`, `vercel.json`, `index.html`, `tsconfig.json`, `TESTS-IPHONE.md`.
- **Design** livré le 29/11/2026 : `design/LISEZMOI.md`, `tokens.css`, `composants.html`, `ecrans/*.html`.
- **Pour le lot 7, comparaison des canaux du 28/11/2026 :** [Telegram, interface des robots](https://core.telegram.org/bots/api), [Pushover, tarifs](https://pushover.net/pricing), [WebKit, Web Push pour iOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), [WebKit, Declarative Web Push](https://webkit.org/blog/16535/meet-declarative-web-push/).
