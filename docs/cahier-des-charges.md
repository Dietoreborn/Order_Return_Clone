# Cahier des charges — demande initiale

> Demande de l'utilisateur du 28/11/2026, reproduite telle quelle. Les décisions prises ensuite (architecture Vercel + Supabase, notifications reportées, utilisation sur PC, design livré le 29/11/2026) sont dans `docs/plan.md`, sections 1 et 2 : en cas d'écart, le plan fait foi.

---

Mission
Tu es architecte logiciel et chef de projet. Prépare le plan d'exécution d'une application web installable (PWA) qui suit mes achats en ligne : commandes, colis, retours et remboursements, avec des rappels automatiques avant la fin des délais de retour. Livre uniquement le plan et le fichier CLAUDE.md : c'est toi qui écriras ensuite le code, lot par lot, dans des sessions séparées qui reliront ce plan. Le design graphique sera produit à part par une autre IA.
Travaille en deux étapes :

1. Architecture : présente les trois meilleures architectures dans un tableau comparatif (section 10, point 2), avec ta recommandation motivée, puis attends mon choix.
2. Plan : avec l'architecture choisie, produis le plan complet (section 10). Quand un point reste ambigu, retiens l'option la plus simple compatible avec ce document et inscris-la dans les hypothèses. Quand une question change vraiment le plan, inscris-la en tête avec ta réponse recommandée, et applique cette réponse.

Une fois le plan approuvé, enregistre-le dans docs/plan.md, écris CLAUDE.md et fais un commit. Si les skills superpowers (plan d'implémentation, tests d'abord, vérification avant d'annoncer) et architecture-logicielle sont disponibles dans ta session, applique-les.

1. Contexte

* Utilisateur unique : moi, sur iPhone, avec l'application ajoutée à l'écran d'accueil depuis Safari, interface en français. Usage : saisir vite une commande, cocher les réceptions, ne jamais rater une date limite de retour ni un remboursement.
* Hébergement : j'ai un VPS. [À COMPLÉTER : fournisseur, système, mémoire, services qui y tournent déjà, nom de domaine disponible ou non.] Comptes existants : GitHub, Vercel (mon application Balise y est déployée) et Supabase (relié à Vercel). Vérifié le 28 novembre 2026 : l'offre gratuite de Supabase met en pause un projet peu actif pendant 7 jours et n'inclut pas de sauvegarde automatique ; l'un de mes deux projets Supabase est à l'état inactif.
* Références à considérer, pas à imposer :
   * « Trail Race Atlas » : TanStack Start, React, TypeScript, Tailwind CSS, shadcn/ui, PostgreSQL via Supabase (Lovable Cloud), zod, date-fns, vitest, comptes par e-mail et mot de passe. Sa fenêtre d'ajout a trois onglets : Manuel, GPX, JSON IA. L'onglet JSON IA propose un bouton « Copier le prompt » (texte constant), une zone où coller la réponse de l'IA et un bouton « Importer » qui retire les balises de bloc de code, valide le JSON avec un schéma zod et crée l'objet directement. Reprends ce principe avec les améliorations de la section 6.
   * « Balise » (dépôt GitHub Dietoreborn/ultra-companion) : application Vite monopage sans serveur, rendue installable par vite-plugin-pwa (manifeste en français, icônes générées par script), déployée sur Vercel ; ses règles permanentes sont dans AGENTS.md.

2. Objectifs et hors périmètre

Objectifs :

1. Aucune date limite de retour manquée : chaque commande reçue affiche sa date limite et déclenche des rappels.
2. Une commande saisie en moins d'une minute grâce à l'import par IA.
3. Chaque remboursement suivi jusqu'à sa vérification sur mon compte.
4. Le suivi transporteur et le QR code de retrait accessibles en un appui.

Hors périmètre de la première version : lecture automatique de mes e-mails ; suivi automatique de l'état des colis (l'application ouvre la page du transporteur) ; appel d'une IA depuis l'application (l'import passe par copier-coller, sans clé d'API) ; plusieurs utilisateurs ; échanges (un échange = un retour + une nouvelle commande) ; garanties légales ; prolongation du délai de rétractation pour défaut d'information du vendeur ; achats de services.

3. Objets et données

Vendeurs (liste paramétrable : ajouter, modifier, archiver ; un vendeur déjà utilisé s'archive au lieu de se supprimer) :

* nom, site web, domaine (sert au rapprochement), nature : boutique, place de marché, vendeur professionnel tiers d'une place de marché, ou particulier ;
* politique de retour : délai commercial en jours ; point de départ de ce délai (date de commande, date d'expédition, réception de chaque article, ou réception complète de la commande) ; droit de rétractation légal applicable (oui par défaut, non pour un particulier) ; retour gratuit ou payant, avec son coût ; modes de retour (point relais, bureau de poste, magasin, enlèvement) ; délai d'envoi accordé après la déclaration d'un retour (souvent bien plus long que les 14 jours légaux) ; délai de remboursement annoncé ;
* liens : portail de retour ou fonctionnalité de rétractation en ligne (« renoncer au contrat ici »), service client (e-mail, téléphone, page) ;
* transporteur habituel, délais de rappel propres au vendeur (facultatif), notes, source de la politique de retour (lien et date de vérification).

Transporteurs (liste paramétrable, mêmes actions) : nom ; modèle d'URL de suivi avec le marqueur {numero} et, quand le transporteur l'exige, {code_postal} (code postal de livraison des réglages, modifiable par colis) ; motif reconnaissable des numéros de suivi (facultatif, pour proposer le transporteur automatiquement) ; service client ; notes.

Commandes (ajouter, modifier, archiver ; supprimer après une confirmation qui liste les colis et retours supprimés avec elle) :

* site où j'ai commandé et vendeur, choisis tous deux dans la liste des vendeurs (identiques par défaut ; sur une place de marché, le vendeur tiers diffère et c'est en général sa politique qui s'applique) ; création d'un vendeur à la volée ;
* numéro de commande, lien vers la commande sur le site, date de commande, montant total payé, frais de livraison, devise (euro par défaut), date limite de retour annoncée par le vendeur (facultative, par exemple une prolongation de fin d'année), notes ;
* articles : désignation, référence, variante (taille, couleur), quantité, prix unitaire, statut (attendu, reçu, annulé ou jamais livré, conservé), date de réception, exclu du droit de rétractation (oui ou non). Une ligne livrée en plusieurs fois se scinde en deux lignes. Les états « à retourner » et « retourné » se déduisent des retours ;
* colis, un ou plusieurs par commande (multi-expédition) : transporteur, numéro de suivi, lien de suivi construit automatiquement, URL du QR code ou du code de retrait, date de livraison prévue, articles contenus, date de réception. Cocher un colis reçu coche ses articles à la même date ;
* cocher « reçu » inscrit la date du jour, modifiable, car je coche parfois après coup ; l'action « Je garde tout » marque les articles reçus comme conservés et coupe leurs rappels ;
* statut calculé : en attente, partiellement reçue, reçue (avec sa date de réception finale, celle du dernier article non annulé), annulée, archivée.

Retours (ajouter, modifier, supprimer, archiver ; plusieurs retours possibles par commande, chacun sur tout ou partie des articles et des quantités) :

* commande et articles concernés, numéro de retour, motif (facultatif), mode de retour ;
* étapes à cocher, chacune datée (date du jour par défaut, modifiable) : déclaré au vendeur, envoyé, e-mail de remboursement reçu, remboursement vérifié sur mon compte. Un retour créé sans étape cochée signifie « je veux retourner » ;
* colis retour : transporteur, numéro de suivi, lien de suivi, URL de l'étiquette ou du QR code de dépôt, date limite d'envoi indiquée par le vendeur (facultative) ;
* montants : attendu (calculé à partir des articles retournés, modifiable), annoncé dans l'e-mail, constaté sur le compte ; tout écart est signalé.

Réglages : délais de rappel par défaut (7 et 2 jours avant l'échéance), heure d'envoi (9 h, heure de Paris), code postal de livraison, marges des rappels de remboursement, appareils abonnés aux notifications, bouton « Envoyer une notification de test ».

4. Règles de calcul (source unique)

Ces règles vivent dans un module pur, indépendant de l'interface et du stockage, entièrement couvert par des tests. Règles légales vérifiées le 28 novembre 2026 sur service-public.fr (fiche « Achat à distance : droit de rétractation du consommateur »).

Dates : toute date métier est une date calendaire sans heure, comprise en heure de Paris et stockée comme telle. Une date seule ne passe jamais par une conversion en temps universel, source classique de décalage d'un jour.

Délai légal de rétractation (Code de la consommation, articles L221-18 et L221-19 ; achat à distance d'un bien auprès d'un professionnel) :

* 14 jours calendaires ; le jour de la réception ne compte pas : échéance = date de réception + 14 jours ;
* commande de plusieurs biens livrés séparément : le délai court à partir de la réception du dernier bien. Tant qu'un article non annulé reste attendu, le délai légal n'a pas commencé. Si le dernier article attendu est finalement annulé, retenir la date de réception la plus récente des articles reçus (lecture prudente) ;
* une échéance qui tombe un samedi, un dimanche ou un jour férié est reportée au premier jour suivant qui n'est ni un samedi, ni un dimanche, ni un jour férié (jours fériés de France métropolitaine, lundi de Pâques, Ascension et lundi de Pentecôte compris) ;
* la règle ne s'applique ni aux vendeurs sans droit légal ni aux articles exclus.

Délai commercial : date de départ choisie dans le paramétrage du vendeur + nombre de jours, sans report. Une date limite annoncée sur la commande remplace ce calcul.

Date limite effective d'un article : la plus tardive des dates applicables. Si le délai légal s'applique mais n'a pas commencé, l'article n'a pas encore de date effective : afficher « délai légal pas encore commencé » et la date commerciale à titre indicatif, sans rappel. La date limite d'une commande est la plus proche des dates effectives de ses articles encore concernés (ni conservés, ni dans un retour, ni annulés). Afficher l'origine de chaque date et le motif d'un report. Par prudence, quand la date effective est une date légale reportée, les rappels se calent sur l'échéance avant report, car un vendeur peut ne pas appliquer le report.

Après la déclaration d'un retour au vendeur :

* date limite d'envoi : la date indiquée sur le retour si je la saisis (validité de l'étiquette, consigne du vendeur) ; sinon déclaration + délai d'envoi du vendeur s'il est renseigné ; sinon déclaration + 14 jours (délai légal) ;
* date légale de remboursement : le vendeur rembourse au plus tard 14 jours après la déclaration, mais peut attendre de récupérer les biens ou d'avoir la preuve de leur envoi ; elle vaut donc la plus tardive entre déclaration + 14 jours et date d'envoi ;
* date de remboursement attendue, qui sert aux rappels : la plus tardive entre la date légale et date d'envoi + délai de remboursement annoncé par le vendeur, s'il est renseigné.

Cas de test obligatoires, en plus des tiens :

1. Reçu le 3 juin 2025 → échéance légale le 17 juin 2025 (exemple publié par service-public.fr).
2. Reçu le mardi 1er décembre 2026 → mardi 15 décembre 2026.
3. Reçu le samedi 5 décembre 2026 → échéance brute samedi 19 décembre, reportée au lundi 21 décembre 2026 ; rappels calés sur le 19.
4. Reçu le vendredi 11 décembre 2026 → échéance brute vendredi 25 décembre (Noël), reportée au lundi 28 décembre 2026.
5. Reçu le lundi 15 mars 2027 → échéance brute lundi 29 mars 2027 (lundi de Pâques), reportée au mardi 30 mars 2027.
6. Article A reçu le 2 décembre 2026, article B le 9 décembre 2026 → échéance légale commune le mercredi 23 décembre 2026 ; avant l'arrivée de B, délai légal non commencé et aucun rappel.
7. Même commande, vendeur à 30 jours « à compter de la réception de chaque article » → date commerciale de A le 1er janvier 2027, qui devient sa date effective (plus tardive que le 23 décembre).
8. Retour déclaré le 1er décembre 2026 : sans délai d'envoi propre au vendeur, envoi au plus tard le 15 décembre ; chez un vendeur qui accorde 30 jours, au plus tard le 31 décembre. Envoyé le 3 décembre : remboursement légal au plus tard le 15 décembre. Envoyé le 20 décembre chez le vendeur à 30 jours, qui annonce un remboursement sous 10 jours : date légale le 20 décembre, remboursement attendu le 30 décembre.
9. Modifier une date de réception recalcule toutes les échéances et tous les rappels.
10. Un article annulé ne bloque pas le passage de la commande à « reçue ».

5. Notifications

* Canal principal : Web Push standard (service worker, clés VAPID) vers l'application installée sur l'écran d'accueil (iOS 16.4 ou plus récent). iOS n'accepte la demande de permission qu'à la suite d'un appui dans l'application installée : prévoir un écran d'activation, l'enregistrement de chaque appareil abonné et le nettoyage des abonnements expirés. Repli : un e-mail récapitulatif quotidien, seulement si le lot 0 montre que le Web Push n'est pas fiable sur mon iPhone.
* Moteur : une tâche planifiée côté serveur (sur le VPS, sauf si l'architecture choisie justifie mieux) calcule à chaque passage les rappels dus à partir des règles de la section 4, sans calendrier figé en base, et inscrit chaque envoi dans un journal pour n'envoyer chaque rappel qu'une fois. Un rappel manqué part au passage suivant tant que l'échéance n'est pas dépassée. Un mode simulation, avec une date fictive en paramètre, liste les rappels qui partiraient sans rien envoyer ; il sert aux tests et à la recette.
* Heure : vers 9 h heure de Paris toute l'année, changement d'heure compris. Au-delà de trois rappels le même jour, une seule notification résumée. Un appui ouvre l'objet concerné, ou l'écran « À traiter » pour un résumé.
* Rappels, aux délais réglés (ceux du vendeur, sinon ceux par défaut) :
   1. fin du délai de retour : automatique pour toute commande non archivée ayant des articles reçus encore concernés, avant sa date limite ;
   2. retour créé mais pas encore déclaré au vendeur : avant la date limite de retour des articles concernés ;
   3. retour déclaré mais pas envoyé : avant la date limite d'envoi ;
   4. remboursement en retard : retour envoyé, e-mail de remboursement non reçu à la date de remboursement attendue plus une marge (3 jours par défaut) ;
   5. remboursement à vérifier : e-mail reçu, remboursement non vérifié 5 jours plus tard (réglable).
* Écran d'accueil « À traiter » : les mêmes échéances, triées par urgence, délais dépassés compris, pour que rien ne dépende d'une notification reçue.

6. Import par IA

* Chaque type d'objet (vendeur, transporteur, commande, retour) offre, à l'ajout comme à la modification, un onglet « JSON IA » avec un bouton « Copier le prompt ». Le prompt copié est généré par l'application : il contient la date du jour, les noms de mes vendeurs et transporteurs enregistrés (pour réutiliser les noms exacts) et le schéma attendu. Je le donne à une IA avec l'URL d'une page, une capture d'écran ou le texte d'un e-mail de confirmation, puis je colle sa réponse dans l'application.
* Consignes données à l'IA dans chaque prompt : répondre par un seul objet JSON ; champs « type » et « version_schema » ; dates au format AAAA-MM-JJ ; nombres décimaux avec un point, sans unité ; devise en code ISO (EUR) ; null pour toute information absente des documents fournis ; pour un vendeur, le lien de la page de politique de retour consultée et sa date de consultation.
* Côté application : lecture tolérante (retirer les balises de bloc de code et tout texte autour de l'objet JSON) ; validation par le même schéma que le formulaire ; liste de toutes les erreurs, en français, avec le nom de chaque champ ; refus d'un JSON d'un autre type que l'onglet ouvert ; pré-remplissage du formulaire et enregistrement seulement après ma relecture (différence voulue avec Atlas, qui crée directement) ; en modification, aperçu des champs qui changent ; rapprochement du vendeur par domaine puis par nom (casse et accents ignorés), du transporteur par nom ou par motif de numéro, des articles d'un retour avec ceux de la commande par désignation et référence ; proposition de créer, pré-rempli, un vendeur ou un transporteur inconnu.

7. Design graphique

* Une autre IA produira le design à partir du cahier de design que fournit le plan (section 10, point 7). Le code sépare strictement la logique (règles, données, notifications) de la présentation : composants d'interface neutres et thème défini par des jetons de design (couleurs, typographie, espacements, rayons), pour appliquer le design ensuite sans toucher à la logique.
* Le cahier de design arrive tôt dans le plan, pour que je génère le design pendant que tu construis le moteur.
* Contraintes à y transmettre : mobile d'abord (iPhone, zones sûres de l'écran), cibles tactiles larges, français, dates au format JJ/MM/AAAA, montants au format français (12,90 €), états vide, chargement, erreur et alerte pour chaque écran.

8. Exigences transverses

* Listes : filtres (en cours, à retourner, retours en cours, archivées) et recherche par vendeur, article, numéro de commande ou numéro de suivi.
* Sécurité : accès protégé par un compte à mon nom, données visibles de moi seul, secrets (clés VAPID, accès à la base) côté serveur uniquement et jamais dans le dépôt.
* Exploitation : HTTPS avec renouvellement automatique du certificat ; redémarrage automatique des services ; sauvegarde quotidienne de la base copiée hors du serveur, avec une restauration testée ; mises à jour de sécurité ; alerte si la tâche planifiée cesse de tourner.
* Déploiement : reproductible depuis le dépôt GitHub.
* Sauvegarde personnelle : export et import de toutes mes données en JSON.
* Installation : manifeste en français, icônes, affichage plein écran. L'adresse définitive est fixée dès le lot 0, car l'installation sur l'écran d'accueil et l'abonnement aux notifications sont liés à l'adresse.
* Tests : tests automatiques pour toutes les règles de la section 4 et pour la sélection des rappels ; recette manuelle sur l'iPhone pour l'installation et les notifications.

9. Priorités

* Indispensable : vendeurs, transporteurs, commandes avec articles et colis, réceptions par article, règles de la section 4, retours et leurs étapes, liens de suivi et QR codes, écran « À traiter », rappels 1 à 3, import par IA des vendeurs, des commandes et des retours, intégration du design.
* Souhaitable : rappels 4 et 5, import par IA des transporteurs, délais de rappel par vendeur, écarts de remboursement, filtres et recherche, export et import JSON.
* Plus tard : pastille de compteur sur l'icône, flux de calendrier des échéances en secours des notifications, rappel de livraison en retard, consultation hors ligne, prompts modifiables dans les réglages, extraction directe par une IA appelée depuis l'application.

10. Contenu du plan

1. Hypothèses retenues et questions ouvertes, chacune avec ta réponse recommandée.
2. Architecture : tableau des trois meilleures options (dont, si elle tient la comparaison, une option proche d'Atlas ou de Balise), comparées sur la fiabilité des notifications sur iPhone, le coût mensuel, l'effort d'exploitation, la sécurité et la sauvegarde des données, l'effort de développement, la réutilisation de ce que je connais et le risque lié aux offres gratuites ; ta recommandation motivée. Après mon choix : schéma (Mermaid), composants, méthode d'installation PWA, déploiement, exploitation.
3. Modèle de données : tables, champs, types, contraintes, relations, statuts calculés, règles d'accès.
4. Module de règles : signatures, pseudo-code, tableau des cas de test avec résultats attendus.
5. Notifications : séquence complète, de l'abonnement à l'affichage ; gestion des échecs ; mode simulation.
6. Import par IA : texte complet des quatre prompts, schémas JSON, un exemple rempli par type, règles de rapprochement.
7. Écrans, parcours et cahier de design : inventaire des écrans avec contenu et états, composants, parcours « ajouter une commande depuis un e-mail en moins d'une minute », prompt prêt pour l'IA de design, format de livraison attendu (par exemple maquettes HTML et Tailwind, ou jetons de design et captures) et méthode d'intégration.
8. Lots. Le lot 0 est une balle traçante : il prouve sur mon iPhone la chaîne la plus risquée (application publiée en HTTPS à son adresse définitive et installée, permission accordée, notification reçue après déclenchement par la tâche planifiée du serveur) avant toute fonctionnalité métier. Chaque lot suivant livre une application utilisable. Pour chaque lot : objectif, contenu, dépendances, critères d'acceptation vérifiables sur l'iPhone, commandes de vérification, risques, et la consigne de démarrage à coller dans une session neuve. Le lot 0 est détaillé tâche par tâche (fichiers, interfaces, test écrit d'abord, commande de vérification et résultat attendu) ; chaque lot suivant sera détaillé de la même façon au début de sa propre session, à partir du plan.
9. CLAUDE.md : court, limité à ce qui ne se devine pas en lisant le code (commandes, conventions, règles du domaine, pièges), sur le modèle de l'AGENTS.md de Balise.
10. Risques et parades, au minimum : notifications sur iOS, installation PWA avec la technique choisie, sécurité et exploitation du VPS, fiabilité des données extraites par l'IA, décalages de dates, intégration d'un design produit par une autre IA.
11. Tableau de traçabilité exigence → lot.

Le plan est terminé quand :

* chaque exigence des sections 3 à 8 figure dans le tableau de traçabilité avec son lot ;
* chaque règle de la section 4 a son pseudo-code et ses cas de test, dont les dix ci-dessus avec leur résultat ;
* chaque lot a au moins une commande de vérification que tu peux lancer toi-même et un critère d'acceptation vérifiable sur l'iPhone ;
* le lot 0 est détaillé tâche par tâche ;
* chaque affirmation qui dépend d'une version ou d'une offre (iOS, bibliothèque, hébergeur) est marquée vérifiée avec sa source, ou « à vérifier ».
