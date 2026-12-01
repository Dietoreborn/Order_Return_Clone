# Lot 4 — détail d'exécution

Import par IA des commandes et des retours : l'onglet « JSON IA » des formulaires de commande et de retour, à l'ajout
comme à la modification. Détail tâche par tâche, sur le modèle des lots précédents. Rédigé le 30/11/2026, **approuvé
par l'utilisateur le même jour** (« Ok » : décisions D1 à D7 telles que proposées). Le lot 3 bis (Q9, Q10) est reporté à la demande de
l'utilisateur ; son détail reste dans `docs/lots/lot-3-bis.md`.

Sources :
- `docs/plan.md` : sections 6 (import par IA), 7.6 (parcours en moins d'une minute) et 8 (lot 4) ;
- `design/ecrans/commande-formulaire.html` : quinze états, dont « Prompt copié », « Réponse collée »,
  « Erreurs JSON », « Mauvais type JSON », « Succès pré-rempli IA », « Vendeur inconnu » et « Modification + aperçu
  IA » ;
- `design/ecrans/retour-formulaire.html` : sept états, dont « Création (JSON IA) », « Succès pré-rempli IA » et
  « Erreur JSON » ;
- `design/composants.html`.

## Ce qui existe déjà (avance du lot 4, partie vendeur)

- **`src/import-ia/lecture.ts` :**
  - `extraireObjetJson`, qui tolère les balises de code, le texte autour de l'objet et les espaces invisibles, et
    situe l'erreur par ligne et colonne ;
  - `verifierEnTete`, qui contrôle le type et la version ;
  - `retirerExemples`, qui ramène à `null` une valeur d'exemple du gabarit recopiée telle quelle.
- **`src/schemas/import-commun.ts` :** champs d'import (texte, jours, montant, date, booléen, choix, bloc), avec les
  liens Markdown réduits à l'adresse.
- **`src/import-ia/rapprochement.ts` :** `rapprocherVendeur` (domaine, puis nom), `rapprocherTransporteur` (nom, puis
  motif du numéro) et `apercuDesChangements`.
- **Composants :** `EtapesJsonIa` (« Copier le prompt », « Coller », « Vérifier et pré-remplir »),
  `IndicateurDeRapprochement`, `ApercuDesChangements`, mention « Pré-rempli par l'IA » des champs.
- **Formulaire de commande :** création d'un vendeur à la volée, transporteur proposé d'après le numéro de suivi.
- **Formulaire de retour :** articles plafonnés à la quantité encore concernée ; choix de la commande depuis
  « Ajouter ».

Le lot 4 étend donc surtout aux commandes et aux retours ce qui est éprouvé pour les vendeurs.

## Décisions proposées (à valider avec ce détail)

- **D1. Prompts sur le modèle TrailRaceAtlas.** Les prompts « commande » et « retour » prennent la forme du prompt
  « vendeur » révisé le 30/11/2026 :
  - consigne en tête, puis une méthode courte ;
  - un gabarit dont chaque valeur dit quoi écrire ;
  - les valeurs d'exemple recopiées sont retirées à la lecture.

  Ce gabarit remplace celui à `null` de la section 6.2, qui sera mise à jour. Le document (e-mail, capture, adresse
  de la page) reste à coller à la fin du message.
- **D2. Vendeur ou site inconnu.** Le formulaire affiche « Vendeur inconnu : Trail Market » et le bouton « Créer ce
  vendeur », pré-rempli avec le nom et le domaine (état « Vendeur inconnu » du design). Un vendeur créé ainsi n'a pas
  encore de politique de retour ; la commande le signale (« Politique inconnue : seul le délai légal compte ») et
  propose de compléter la fiche du vendeur par son propre import IA.
- **D3. Transporteur inconnu.** Le colis garde le numéro de suivi, et « Créer ce transporteur » propose une fiche
  avec le nom seul. Le modèle d'adresse de suivi se complète dans la fiche ; son import IA est au lot 6.
- **D4. État des articles importés.** Tous les articles arrivent « Attendu » : un e-mail de commande ne prouve pas la
  réception. Exception : un colis que le document dit livré, avec sa date, est coché reçu à cette date, et le champ
  porte la mention « Pré-rempli par l'IA ».
- **D5. Modifier une commande par JSON** (cas courant : l'e-mail d'expédition ajoute un numéro de suivi). L'import ne
  supprime jamais rien :
  - il met à jour les champs d'en-tête non nuls ;
  - il complète les articles reconnus (par référence, puis par désignation exacte) ;
  - il ajoute les articles et les colis nouveaux ; un colis est reconnu par son numéro de suivi.

  L'aperçu « Ce que l'IA change » liste tout, et une valeur `null` n'efface rien (règle de `CLAUDE.md`).
- **D6. Retour.**
  - Créé depuis une commande, le prompt reçoit le contexte de la commande (`{{COMMANDE}}`). Les articles sont
    rapprochés par référence, puis par désignation exacte, puis par inclusion si un seul article correspond (section
    6.6) ; un article non rapproché se choisit dans la liste.
  - Créé depuis « Ajouter », la commande est rapprochée par son numéro et son vendeur, sinon choisie à la main. Si
    elle n'est pas enregistrée, le message dit d'enregistrer d'abord la commande.
- **D7. Corpus de réponses réelles** (au moins dix, exigé par le plan).
  - Je ne peux pas le constituer seul : il demande vos e-mails de commande, traités par votre IA.
  - Proposition : je fournis d'abord des cas fabriqués à partir des pièges connus (balises de code, texte autour,
    virgule décimale, lien Markdown, mauvais type, valeurs d'exemple laissées).
  - Pendant la recette, vous collez dix réponses réelles ; je les anonymise avant tout commit (noms, adresses, numéros
    de commande et de suivi remplacés) et je les ajoute dans `src/import-ia/__corpus__/`, où un test les rejoue.
  - Aucune réponse n'est ajoutée sans votre accord.

## Ordre et principe

Prompts (4.1), lecture et schémas (4.2, 4.3), rapprochements et analyse (4.4, 4.5), écrans (4.6 à 4.8), corpus
(4.9), parcours et captures (4.10), clôture (4.11). Chaque tâche suit le cycle habituel :
- test d'abord, vu en échec ;
- code, puis test vu en succès ;
- `npm run verifier` vert ;
- commit, avec la section « État d'avancement » du plan à jour dans le même commit.

Rien n'est enregistré sans relecture.

## Dépendances ajoutées

Aucune prévue.

---

## Tâche 4.1 — Prompts « commande » et « retour »

**Fichiers.** `src/import-ia/prompts.ts`, son test d'instantané ; plan, section 6.2.

**Contenu.**
- `TypeImport` passe à `"vendeur" | "commande" | "retour"`.
- Gabarits explicatifs (D1), méthode courte et contexte : date du jour, vendeurs et transporteurs enregistrés, et
  `{{COMMANDE}}` pour un retour.
- Le prompt se termine par « Document fourni : », pour que l'on colle l'e-mail juste après (parcours 7.6).

**Test qui échoue d'abord.** Instantané des deux prompts pour un contexte donné ; présence de la date, des noms
enregistrés et du contexte de la commande ; « aucune » quand le retour vient de « Ajouter ».

- [x] Fait : `gabaritCommande`, `gabaritRetour`, `genererPrompt` pour les trois types ; instantanés figés ; texte reporté
      en section 6.2 du plan. Ajout au gabarit de la commande : `colis[].date_livraison` (D4) et `remarques`.

## Tâche 4.2 — Lecture d'une commande importée

**Fichiers.** `src/schemas/import-commande.ts` et son test.

**Contenu.**
- **Champs :** site et vendeur (le vendeur reprend le site s'il est nul), numéro, lien, date de commande
  (obligatoire), montants en centimes, devise (EUR par défaut), date limite annoncée, articles (au moins un,
  désignation non vide, quantité entière > 0) et colis (transporteur, suivi, retrait, dates, articles désignés).
- **Messages :** libellés français par chemin (« Article 2 — Prix unitaire : nombre attendu, par exemple 24.90 ») ; un
  message à part pour la virgule décimale.

**Test qui échoue d'abord.** L'exemple de la section 6.4 (AR-48213) est lu ; chaque piège du tableau 6.5 donne son
message ; toutes les erreurs sont listées, pas seulement la première.

- [x] Fait : `lireCommandeImportee` ; champs communs ajoutés (`adresseImport`, `deviseImport`, `quantiteImport`,
      `listeImport`, `obligatoireImport`). Quantité nulle : 1 (valeur par défaut du formulaire) ; devise nulle : EUR.

## Tâche 4.3 — Lecture d'un retour importé

**Fichiers.** `src/schemas/import-retour.ts` et son test.

**Contenu.** Commande (numéro, vendeur), numéro de retour, motif, mode, articles et quantités, étapes datées,
colis retour, montant annoncé, notes ; « envoyé » sans « déclaré » donne un avertissement, pas une erreur (D2 du
lot 3).

- [x] Fait : `lireRetourImporte` (commande, articles et transporteur à rapprocher ; valeurs du formulaire). Un article
      doit avoir une désignation ou une référence ; quantité nulle : 1.

## Tâche 4.4 — Rapprochements

**Fichiers.** `src/import-ia/rapprochement.ts` et son test.

**Contenu.**
- `rapprocherArticles` (D6) ;
- `rapprocherCommande` (numéro normalisé et vendeur) ;
- les articles de chaque colis ;
- la fusion d'une commande en modification (D5) ;
- le plafond des quantités d'un retour, avec un avertissement en cas de dépassement.

**Test qui échoue d'abord.** Les cas de la section 6.6 : référence, désignation, inclusion unique, ambiguïté,
article inconnu, colis reconnu par son numéro ; une valeur `null` n'efface rien.

- [x] Fait : `rapprocherArticles`, `rapprocherCommande`, `articlesDuColis`, `fusionnerCommande` (aperçu en libellés
      français). En modification, l'inclusion de désignation ne sert pas : seuls la référence et la désignation exacte
      reconnaissent un article, pour ne rien compléter à tort. Un colis livré rend ses articles attendus « reçus » à sa
      date (D4).

## Tâche 4.5 — Analyse d'une réponse « commande » ou « retour »

**Fichiers.** `src/import-ia/analyse.ts` (généralisé aux trois types) et ses tests.

**Contenu.**
- Valeurs du formulaire, champs pré-remplis et aperçu des changements ;
- rapprochements (vendeur, site, transporteurs, articles, commande) et propositions de création ;
- avertissements : valeurs d'exemple laissées, articles non rapprochés, quantité plafonnée, colis sans article
  reconnu.

**Test qui échoue d'abord.**
- Un JSON « retour » collé dans l'onglet de la commande est refusé : « Ce JSON décrit un retour, pas une commande »
  (critère 2).
- Toutes les erreurs sont listées, en français, avec le nom des champs (critère 3).

- [x] Fait : `analyserCommande` (`analyse-commande.ts`) et `analyserRetour` (`analyse-retour.ts`), à côté de
      l'analyse du vendeur. `retirerExemples` descend désormais dans les listes (articles, colis). Un transporteur au
      nom inconnu est reconnu par le motif de son numéro, comme le prévoit la section 6.6. Libellés du formulaire de
      retour regroupés dans `libellesChampsRetour`.

## Tâche 4.6 — Formulaire de commande : onglet « JSON IA » à l'ajout

**Contenu.**
- Le contrôle segmenté offre « Manuel » et « JSON IA », et l'ajout s'ouvre sur « JSON IA », comme dans le design ;
  les étapes réutilisent `EtapesJsonIa`.
- Les champs pré-remplis portent leur mention ; le bandeau dit « Pré-rempli par l'IA : relisez avant d'enregistrer ».
- Un vendeur inconnu donne « Créer ce vendeur » (critère 4) ; un transporteur reconnu s'affiche « Colissimo
  (reconnu) ».
- Rien n'est enregistré avant « Enregistrer ».

- [x] Fait : onglet « JSON IA » ouvert d'office à l'ajout ; étapes, champs pré-remplis marqués (contexte
      `PreRemplis`), indicateur de rapprochement (site, vendeur, transporteur de chaque colis) avec « Créer ce
      vendeur » (nom et site web pré-remplis) et « Créer ce transporteur ». Un vendeur ainsi créé est signalé sans
      politique (D2). Test de bout en bout `import-ia-commande` (critères 2, 3, 4). Les tests du formulaire manuel
      passent d'abord sur l'onglet « Manuel ».

## Tâche 4.7 — Formulaire de commande : modification par JSON

L'aperçu « Ce que l'IA change » suit l'état « Modification + aperçu IA » du design : ancienne valeur → nouvelle, avec
les colis et articles ajoutés (D5). Critère 5.

- [x] Fait : en modification, le formulaire s'ouvre sur « Manuel » ; l'onglet « JSON IA » fusionne la réponse (D5)
      et l'aperçu « Ce que l'IA change » liste chaque changement, dates au format 13/01/2027. Critère 5 vérifié de
      bout en bout sur AR-48213 : numéro et total gardés quand le JSON les laisse à `null`, date limite annoncée
      ajoutée, aucun article ajouté pour un article reconnu.

## Tâche 4.8 — Formulaire de retour : onglet « JSON IA »

- **Depuis une commande :** le prompt porte le contexte de la commande ; les articles sont rapprochés et cochés, les
  quantités plafonnées.
- **Depuis « Ajouter » :** la commande est rapprochée, ou choisie à la main.
- **Pré-remplissage :** étapes, colis retour et montant annoncé ; « Erreur JSON » et « Succès pré-rempli IA » du
  design.

- [x] Fait : onglet « JSON IA » du formulaire de retour, avec le contexte de la commande dans le prompt (articles encore
      retournables) ; articles cochés et plafonnés, champs marqués, transporteur reconnu ou à créer, aperçu en
      modification. Depuis « Ajouter », la commande est retrouvée dans le document, sinon le message renvoie au choix
      manuel. **Écart au design :** le formulaire de retour s'ouvre sur « Manuel », car un retour commence souvent
      avant tout document (« je veux retourner ») ; celui de la commande s'ouvre bien sur « JSON IA ».

## Tâche 4.9 — Corpus

**Fichiers.** `src/import-ia/__corpus__/` (une réponse par fichier, avec le résultat attendu), un test qui les
rejoue.

**Contenu.** Cas fabriqués d'abord (D7). Ensuite, les réponses réelles de la recette, anonymisées, avec votre accord.

- [x] Fait (partie fabriquée) : douze cas dans `src/import-ia/__corpus__/` (réponse collée et résultat attendu), rejoués
      par `corpus.test.ts` ; procédure de collecte et d'anonymisation dans `__corpus__/LISEZMOI.md`. **Reste, à la
      recette :** au moins dix réponses réelles fournies par l'utilisateur, anonymisées, avec son accord.

## Tâche 4.10 — Parcours de bout en bout et captures

- **Tests de bout en bout `import` :** commande depuis un e-mail fictif, vendeur inconnu, mauvais type, erreurs,
  modification avec l'aperçu, retour depuis une commande et depuis « Ajouter ».
- **Captures :** états JSON IA des deux formulaires, en 402 et 375 px, clair et sombre, avec le contrôle DejaVu Sans.

- [x] Fait : captures du lot 4 (`test-results/captures-lot-4`, 402 et 375 px, clair et sombre, contrôle DejaVu Sans) :
      onglet « JSON IA » de la commande, mauvais type, erreurs, vendeur inconnu pré-rempli, modification avec l'aperçu,
      onglet « JSON IA » du retour, retour pré-rempli. Corrigé : la mention « Pré-rempli par l'IA » débordait des champs
      en demi-largeur (jusqu'à 21 px) ; dans un conteneur de moins de 20 rem, elle devient « IA », comme la maquette du
      formulaire de commande, et le texte complet reste lu par les lecteurs d'écran.

## Tâche 4.11 — Clôture

- **Vérifications :** `npm run verifier`, `npx vitest run src/import-ia`, `npm run e2e`.
- **Documents :** `TESTS-IPHONE.md`, section « Lot 4 », avec le chronométrage du parcours 7.6 sur trois essais, la
  bulle « Coller » d'iOS (à vérifier) et la collecte du corpus ; section 11 du plan.
- **Livraison :** demande de fusion vers `main`, puis contrôle de la production après fusion.

- [x] Fait le 30/11/2026 : `npm run verifier` (439 tests), `npx vitest run src/import-ia`, `npm run e2e` ;
      `TESTS-IPHONE.md` (section « Lot 4 ») ; section 11 du plan (E41 à E46). **Restent, avec l'utilisateur :** le
      chronométrage du critère 1 sur l'iPhone (trois essais), la bulle « Coller » d'iOS, et les dix réponses réelles du
      corpus.

## Critères d'acceptation (plan, section 8)

1. Le parcours de la section 7.6 en moins d'une minute, sur trois essais (recette sur l'iPhone).
2. Un JSON d'un autre type est refusé avec le message prévu.
3. Toutes les erreurs sont listées, en français, avec le nom des champs.
4. Un vendeur inconnu donne lieu à « Créer ce vendeur », pré-rempli.
5. En modification, l'aperçu liste les champs qui changent, et une valeur `null` n'efface rien.

## Estimation

Onze tâches, une quinzaine de commits. Risques :
- **Réponses d'IA variables :** lecture tolérante, cas fabriqués, puis corpus réel.
- **Valeurs inventées :** règle du `null`, valeurs d'exemple retirées, mention des champs pré-remplis, relecture
  obligatoire.
- **Fusion en modification (D5) :** elle n'ajoute ni ne remplace jamais sans le montrer dans l'aperçu.
- **Pas de base à migrer :** aucune table ne change, donc aucun risque pour les données de production.
