# Lot 3 bis — détail d'exécution

**Reporté à la demande de l'utilisateur le 30/11/2026** ; les décisions D1 à D7 restent à trancher quand il le demandera.

Abonnement (Q9) et remboursement ou avoir (Q10). Détail tâche par tâche, sur le modèle des lots précédents. Rédigé le
30/11/2026, **à valider par l'utilisateur avant tout code** (décisions D1 à D7).

Sources :
- `docs/plan.md`, section 1.1 bis (Q9 et Q10), sections 3.2, 4.4 et 4.7 ;
- la réponse de l'IA pour Alltricks du 30/11/2026, transmise par l'utilisateur (politique lue sur
  `alltricks.fr/surl/retour-articles` et dans les CGV, non revérifiée par Claude).

## Ce que dit le cas Alltricks (fondement des règles)

Selon la réponse de l'IA (non vérifiée par Claude) :
- **Remboursement :** le remboursement sur le moyen de paiement est limité au délai légal de 14 jours.
- **Avoir ou échange :** le délai de 30 jours, ou 100 jours pour les abonnés Alltricks+ (9,99 €/an), vaut seulement
  pour un retour en avoir ou en échange.
- **Frais :** l'avoir et le retour en magasin sont gratuits ; un remboursement après un envoi par colis est à la charge
  du client, sauf erreur d'Alltricks.

Conséquences pour le modèle :
- **Deux délais distincts :** il faut un délai de remboursement et un délai d'avoir ou d'échange.
- **Effet de l'abonnement :** chez Alltricks, il allonge le délai d'avoir, pas celui du remboursement. Chez un autre
  vendeur, il peut changer le délai, la gratuité ou le coût.
- **Amazon Prime :** je ne sais pas si Prime change le délai ou le coût des retours chez Amazon ; le prompt le
  demandera à l'IA, sans hypothèse de ma part.

## Ce qui existe déjà

- **Politique d'un vendeur :** un seul délai commercial (`delai_retour_jours` et son point de départ), un coût, une
  gratuité.
- **Date limite d'un article :** la plus tardive du légal et du commercial (`dateLimiteArticle`, plan 4.4).
- **Retours :** étapes, montants et écarts ; la nature du remboursement (moyen de paiement ou avoir) n'est pas notée.
- **Prompt « vendeur » :** révisé sur le modèle TrailRaceAtlas, il ne demande ni l'abonnement ni le délai d'avoir.

## Décisions proposées (à valider avec ce détail)

- **D1. Où se coche « abonné ».** Proposition : sur la **commande**, par la case « Commande passée en tant qu'abonné
  (Alltricks+) », pré-cochée d'après le vendeur (« Je suis abonné »). Raison : un abonnement commence et s'arrête ; une
  commande garde les conditions du jour d'achat (hypothèse à vérifier vendeur par vendeur). Alternative plus simple :
  sur le vendeur seulement, au risque de changer les échéances des commandes passées quand l'abonnement change.
- **D2. Deux délais (Q10).** Le délai de retour actuel devient le **délai de remboursement**, sans changement pour les
  vendeurs déjà saisis. Un **délai d'avoir ou d'échange** facultatif s'y ajoute : même point de départ, au moins égal au
  délai de remboursement. Vide : le vendeur n'a qu'un délai, comme aujourd'hui.
- **D3. Conditions d'abonné (Q9).** Sur le vendeur, un bloc facultatif comprend :
  - le nom de l'offre (« Alltricks+ ») et la case « Je suis abonné » ;
  - les valeurs qui remplacent celles de base pour une commande d'abonné : délai de remboursement, délai d'avoir,
    retour gratuit, coût du retour.

  Un champ vide garde la valeur de base. La fiche de la commande dit quelles conditions s'appliquent.
- **D4. Forme du retour.** Le retour note « Remboursement », « Avoir » ou « Échange ».
  - Un remboursement demandé après la date limite de remboursement donne un avertissement, jamais un blocage.
  - Un avoir peut avoir une date d'expiration facultative.
  - Les étapes restent les mêmes, avec des libellés adaptés (« Avoir reçu » au lieu de « E-mail de remboursement »).
- **D5. Avoir à utiliser.** Un avoir avec une date d'expiration crée l'élément « Utiliser l'avoir » dans « À traiter »,
  classé sur cette date comme les autres échéances. Alternative : aucun suivi de l'avoir.
- **D6. Coût selon la forme** (avoir gratuit, remboursement payant chez Alltricks) : **non modélisé** dans ce lot, pour
  ne pas compliquer la saisie ; il va dans les notes du vendeur. À reprendre si d'autres vendeurs le demandent.
- **D7. Import IA.** `version_schema` reste 1. Les nouvelles clés sont facultatives : `politique.delai_avoir_jours` et
  un bloc `abonnement` (nom, délais, gratuité, coût). Une réponse ancienne reste lisible.

## Ordre et principe

Règles d'abord (3b.1), puis base (3b.2), données (3b.3), écrans (3b.4 à 3b.7), import IA (3b.8), démonstration et
parcours (3b.9), clôture (3b.10). Chaque tâche suit le cycle habituel :
- test d'abord, vu en échec ;
- code, puis test vu en succès ;
- `npm run verifier` vert ;
- commit, avec la section « État d'avancement » du plan à jour dans le même commit.

Une règle change : son test change d'abord, dans `src/domaine`, avec le cas qui la justifie.

## Dépendances ajoutées

Aucune prévue.

---

## Tâche 3b.1 — Règles : délai d'avoir et conditions d'abonné

**Fichiers.** `src/domaine/types.ts` (politique étendue), `src/domaine/delais-retour.ts`, `src/domaine/echeances.ts`,
leurs tests ; plan, sections 4.4 et 4.7 et tableau des cas.

**Contenu.**
- **Politique de la commande :** les faits reçoivent la politique effective. Pour une commande d'abonné, ce sont les
  conditions d'abonné quand elles sont renseignées, sinon celles de base.
- **Dates limites :** `dateLimiteArticle` reste la date limite de remboursement. `dateLimiteAvoir(a, c)` donne la date
  d'avoir ou d'échange : délai d'avoir, même point de départ, jamais reporté (comme le commercial).
- **Éléments de « À traiter » :**
  - « Garder ou retourner » vise la date de remboursement tant qu'elle n'est pas passée, puis la date d'avoir (nouveau
    type d'élément `decider_avoir`) ;
  - « Utiliser l'avoir » vise l'expiration d'un avoir (D5) ;
  - le tri reste celui de 4.7.

**Cas** (Alltricks, réception complète le mar. 01/12/2026 ; à vérifier sur les vraies CGV à la recette) :

| # | Situation | Attendu |
|---|---|---|
| T39 | Sans abonnement : délai de remboursement vide (légal), délai d'avoir 30 jours après réception complète | Remboursement jusqu'au mar. 15/12/2026 (légal) ; avoir ou échange jusqu'au jeu. 31/12/2026 |
| T40 | Même commande, abonné (délai d'avoir d'abonné 100 jours) | Remboursement jusqu'au mar. 15/12/2026 ; avoir ou échange jusqu'au jeu. 11/03/2027 |
| T41 | T39 vu le jeu. 10/12/2026, seuils 7 et 2 jours | « Garder ou retourner », cible le 15/12, Bientôt (5 jours) |
| T42 | T39 vu le mer. 16/12/2026 | `decider_avoir`, cible le 31/12, Plus tard (15 jours) |
| T43 | T39 vu le ven. 01/01/2027 | `decider_avoir` en retard |
| T44 | Vendeur sans délai d'avoir ni abonnement | Résultats inchangés (T1 à T38 restent verts) |
| T45 | Retour en avoir, expiration le 30/11/2027, vu le 25/11/2027 | « Utiliser l'avoir », Bientôt |

## Tâche 3b.2 — Base : migration additive et fonctions

**Fichiers.** `supabase/migrations/20261205000000_abonnement_avoir.sql`, tests pgTAP.

**Contenu.**
- **`vendeurs` :** `delai_avoir_jours` ; `abonnement_nom` ; `abonne` (booléen, faux par défaut) ;
  `abonnement_delai_retour_jours` ; `abonnement_delai_avoir_jours` ; `abonnement_retour_gratuit` ;
  `abonnement_cout_retour_centimes`.
- **`commandes` :** `abonne` (booléen, faux par défaut).
- **`retours` :** `forme` (`remboursement`, `avoir` ou `echange`, vide autorisé) et `avoir_expire_le`.
- **Contrôles :** valeurs positives ou nulles ; délai d'avoir au moins égal au délai de remboursement quand les deux
  sont renseignés.
- **Fonctions :** `enregistrer_commande` et `enregistrer_retour` lisent et écrivent les nouveaux champs. Une ancienne
  interface qui ne les envoie pas garde le comportement actuel (compatibilité).
- **pgTAP :** structure, contrôles, compatibilité.

## Tâche 3b.3 — Schémas, dépôt, faits

Les schémas des formulaires du vendeur, de la commande et du retour, les deux adaptateurs et la suite de contrat
reçoivent les nouveaux champs ; `versFaits` applique la politique effective (D1, D3).

## Tâche 3b.4 — Vendeur : formulaire et fiche

- **Formulaire :** champ « Délai d'avoir ou d'échange » sous le délai de retour (renommé « Délai de remboursement ») ;
  bloc repliable « Offre d'abonnement » avec le nom, « Je suis abonné » et les quatre valeurs d'abonné.
- **Fiche :** la politique résumée dit les deux délais et les conditions d'abonné.

## Tâche 3b.5 — Commande : abonné et deux dates

- **Formulaire :** la case « Commande passée en tant qu'abonné (nom de l'offre) » n'apparaît que si le vendeur a une
  offre ; elle est pré-cochée d'après « Je suis abonné ».
- **Fiche :** le bloc d'échéance montre « Remboursement jusqu'au … » puis « Avoir ou échange jusqu'au … », et dit
  « Conditions Alltricks+ » quand elles s'appliquent.
- **Liste :** la carte suit l'échéance en cours (remboursement, puis avoir).

## Tâche 3b.6 — Retour : forme et avoir

- **Formulaire :** « Remboursement », « Avoir » ou « Échange » ; date d'expiration de l'avoir ; avertissement si un
  remboursement est demandé hors délai.
- **Fiche :** libellés d'étapes et de montants adaptés à la forme ; expiration de l'avoir affichée.

## Tâche 3b.7 — « À traiter » et simulation

Libellés des nouveaux éléments :
- **« Avoir ou échange seulement » :** retour possible en avoir jusqu'au …, remboursement passé le … ;
- **« Utiliser l'avoir » :** avant le … ; action « Avoir utilisé », qui archive le retour, avec « Annuler ».

La simulation en profite sans changement.

## Tâche 3b.8 — Import IA du vendeur

- **Prompt :** il demande le délai d'avoir ou d'échange et l'offre d'abonnement (nom, prix pour information dans les
  notes, délais, gratuité et coût pour les abonnés), avec la consigne « null si la page n'en parle pas ».
- **Lecture :** gabarit, schéma d'import, libellés et aperçu des changements mis à jour.
- **Test :** la réponse Alltricks réécrite au nouveau format pré-remplit 30 et 100 jours.
- **Compatibilité :** une réponse au format actuel reste valide.

## Tâche 3b.9 — Démonstration, parcours, captures

- **Démonstration :** vendeur fictif `alltricks.exemple` (aucun site réel visé, H14) et une commande Alltricks reçue le
  01/12/2026 (une abonnée, une non).
- **Tests de bout en bout :** critères 1 à 6.
- **Captures :** 402 et 375 px, clair et sombre, avec le contrôle DejaVu Sans.

## Tâche 3b.10 — Clôture

- **Vérifications :** `npm run verifier`, `test:db:local`, `test:db`, `test:integration`, `npm run e2e`.
- **Documents :** `TESTS-IPHONE.md` (section « Lot 3 bis ») et section 11 du plan.
- **Livraison :** demande de fusion vers `main`, puis contrôle de la production après fusion.

## Critères d'acceptation

1. Un vendeur Alltricks sans abonnement, commande reçue le 01/12/2026 : la fiche montre « Remboursement jusqu'au mar.
   15/12/2026 » et « Avoir ou échange jusqu'au jeu. 31/12/2026 ».
2. La même commande cochée « abonné » : avoir ou échange jusqu'au jeu. 11/03/2027, « Conditions Alltricks+ ».
3. La simulation au 16/12/2026 montre « Avoir ou échange seulement », échéance le 31/12/2026.
4. Un retour en avoir qui expire le 30/11/2027 apparaît en « Utiliser l'avoir » quand l'expiration approche.
5. La réponse IA d'Alltricks au nouveau format pré-remplit le délai d'avoir (30) et l'offre d'abonnement (100 jours),
   après relecture.
6. Les vendeurs, commandes et retours déjà enregistrés gardent exactement leurs échéances (migration additive, T1 à
   T38 inchangés).

## Données déjà saisies

Si vous avez saisi Alltricks en production avec 14 jours et l'autre délai en notes (consigne de la section 1.1 bis),
rien ne change à la migration. Après le lot, il suffira de renseigner le délai d'avoir (30 jours) et l'offre
Alltricks+, à la main ou en relançant l'import IA.

## Estimation

Dix tâches, une douzaine de commits. Risques :
- **Lisibilité :** deux dates par commande ; le bloc d'échéance garde une date principale, l'autre en dessous.
- **Fiabilité des politiques :** les politiques lues par l'IA sont fausses ou incomplètes ; tout passe par la relecture
  et la source de la politique, comme aujourd'hui.
