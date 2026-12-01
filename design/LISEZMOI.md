# Butoir — Système de design (Direction G4-J)

## 1. Direction retenue : G4-J « Bento Apple Store — Action Pleine Largeur »

- **Scène d'usage** : Un soir de semaine dans son entrée, sous un plafonnier chaud ou la lumière crue d'un hall de point relais, une personne sort son iPhone d'une main pour vérifier en dix secondes si une commande reçue doit repartir demain ou si un remboursement est tombé.
- **Palette** :
  - **Clair** : fond blanc pur (`#FFFFFF`), tuiles bento gris titane mat sans bordure ni ombre (`#F5F5F7`), texte anthracite (`#1D1D1F`), bleu Apple (`#0066CC`, calibré pour garantir > 5,1:1 sur `#F5F5F7`), alertes réservées aux actions requises (`#C41E1E` en retard, `#B24C00` urgent, `#005EB8` bientôt).
  - **Sombre** : noir OLED pur (`#000000`), tuiles graphite (`#1D1D1F`), texte clair (`#F5F5F7`), bleu Apple lumineux (`#47A3FF`), alertes haute lisibilité (`#FF6961`, `#FFB340`, `#64B5FF`).
- **Typographie** : pile système Apple (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, sans-serif`), corps à `17 px`, chasse fixe système pour le JSON et les numéros de suivi, chiffres tabulaires (`tabular-nums`) sur toutes les dates, montants et compteurs.
- **Densité** : tuiles aérées (`rounded-lg` = 22 px, padding 16 px) avec un filet interne `1 px` séparant le bloc d'échéance du pied d'action ; cibles tactiles ≥ 44 × 44 px partout.
- **Geste signature** : **Le Jalon Segmenté** — barre de progression en 4 segments ponctuée d'un cran vertical de report (week-end / jour férié) et d'une barre d'arrêt verticale (« le butoir »), décliné à l'identique dans l'icône de l'application.
- **Pied d'action G4-J** : une seule pilule pleine largeur bleu Apple pour l'action principale de la carte, suivie d'un lien centré à chevron (`›`) ou icône de lien externe pour l'action secondaire, évitant toute troncature des libellés français à 375 px.

## 2. Règles d'usage des composants

- Chaque puce d'urgence associe systématiquement une couleur, un libellé français exact et une icône Lucide (`alert-triangle`, `clock`, `calendar`, `calendar-clock`, `minus-circle`).
- Les champs pré-remplis par l'IA portent le fond `--ai-filled`, le texte `--ai-filled-foreground` et la pastille « Pré-rempli par l'IA » jusqu'à l'enregistrement.
- La barre d'onglets utilise `.tabbar-surface` (translucide par défaut, opaque automatiquement sous `prefers-reduced-transparency: reduce`).
- Aucune photo ou miniature produit dans les listes d'articles : uniquement du texte structuré et des monogrammes typographiques pour les vendeurs et transporteurs.

## 3. Hypothèses

- Le bleu principal en thème clair est réglé sur `#0066CC` (le bleu lien historique d'apple.com) plutôt que `#0071E3` afin de dépasser confortablement le seuil WCAG AA `4,5:1` sur les tuiles `#F5F5F7` (`5,11:1` mesuré contre `4,40:1` pour `#0071E3`).
- Trois jetons techniques non présents dans la liste minimale de la section 9 ont été ajoutés dans `tokens.css` afin d'éviter toute valeur en dur dans les pages HTML (voir section 5).

## 4. Tableau des contrastes WCAG 2.2 AA (52 paires vérifiées)

| Paire | Thème | Ratio | Seuil | Statut |
|---|---|---:|---:|---|
| `--foreground` sur `--background` | Clair | 16.83:1 | 4.5:1 | Conforme |
| `--foreground` sur `--card` | Clair | 15.46:1 | 4.5:1 | Conforme |
| `--card-foreground` sur `--card` | Clair | 15.46:1 | 4.5:1 | Conforme |
| `--popover-foreground` sur `--popover` | Clair | 16.83:1 | 4.5:1 | Conforme |
| `--muted-foreground` sur `--background` | Clair | 6.96:1 | 4.5:1 | Conforme |
| `--muted-foreground` sur `--card` | Clair | 6.40:1 | 4.5:1 | Conforme |
| `--muted-foreground` sur `--popover` | Clair | 6.96:1 | 4.5:1 | Conforme |
| `--primary-foreground` sur `--primary` | Clair | 5.57:1 | 4.5:1 | Conforme |
| `--secondary-foreground` sur `--secondary` | Clair | 13.78:1 | 4.5:1 | Conforme |
| `--accent-foreground` sur `--accent` | Clair | 12.69:1 | 4.5:1 | Conforme |
| `--destructive-foreground` sur `--destructive` | Clair | 5.91:1 | 4.5:1 | Conforme |
| `--urgency-overdue-foreground` sur `--urgency-overdue` | Clair | 5.91:1 | 4.5:1 | Conforme |
| `--urgency-urgent-foreground` sur `--urgency-urgent` | Clair | 5.35:1 | 4.5:1 | Conforme |
| `--urgency-soon-foreground` sur `--urgency-soon` | Clair | 6.38:1 | 4.5:1 | Conforme |
| `--urgency-later-foreground` sur `--urgency-later` | Clair | 8.76:1 | 4.5:1 | Conforme |
| `--urgency-none-foreground` sur `--urgency-none` | Clair | 6.53:1 | 4.5:1 | Conforme |
| `--success-foreground` sur `--success` | Clair | 6.56:1 | 4.5:1 | Conforme |
| `--warning-foreground` sur `--warning` | Clair | 8.25:1 | 4.5:1 | Conforme |
| `--info-foreground` sur `--info` | Clair | 8.09:1 | 4.5:1 | Conforme |
| `--ai-filled-foreground` sur `--ai-filled` | Clair | 8.66:1 | 4.5:1 | Conforme |
| `--primary` sur `--background` | Clair | 5.57:1 | 4.5:1 | Conforme |
| `--primary` sur `--card` | Clair | 5.11:1 | 4.5:1 | Conforme |
| `--input` sur `--background` | Clair | 4.51:1 | 3.0:1 | Conforme |
| `--input` sur `--card` | Clair | 4.14:1 | 3.0:1 | Conforme |
| `--ring` sur `--background` | Clair | 5.57:1 | 3.0:1 | Conforme |
| `--ring` sur `--card` | Clair | 5.11:1 | 3.0:1 | Conforme |
| `--foreground` sur `--background` | Sombre | 19.29:1 | 4.5:1 | Conforme |
| `--foreground` sur `--card` | Sombre | 15.46:1 | 4.5:1 | Conforme |
| `--card-foreground` sur `--card` | Sombre | 15.46:1 | 4.5:1 | Conforme |
| `--popover-foreground` sur `--popover` | Sombre | 14.23:1 | 4.5:1 | Conforme |
| `--muted-foreground` sur `--background` | Sombre | 8.18:1 | 4.5:1 | Conforme |
| `--muted-foreground` sur `--card` | Sombre | 6.55:1 | 4.5:1 | Conforme |
| `--muted-foreground` sur `--popover` | Sombre | 6.03:1 | 4.5:1 | Conforme |
| `--primary-foreground` sur `--primary` | Sombre | 6.84:1 | 4.5:1 | Conforme |
| `--secondary-foreground` sur `--secondary` | Sombre | 12.80:1 | 4.5:1 | Conforme |
| `--accent-foreground` sur `--accent` | Sombre | 11.05:1 | 4.5:1 | Conforme |
| `--destructive-foreground` sur `--destructive` | Sombre | 6.64:1 | 4.5:1 | Conforme |
| `--urgency-overdue-foreground` sur `--urgency-overdue` | Sombre | 6.64:1 | 4.5:1 | Conforme |
| `--urgency-urgent-foreground` sur `--urgency-urgent` | Sombre | 9.79:1 | 4.5:1 | Conforme |
| `--urgency-soon-foreground` sur `--urgency-soon` | Sombre | 7.87:1 | 4.5:1 | Conforme |
| `--urgency-later-foreground` sur `--urgency-later` | Sombre | 8.88:1 | 4.5:1 | Conforme |
| `--urgency-none-foreground` sur `--urgency-none` | Sombre | 6.84:1 | 4.5:1 | Conforme |
| `--success-foreground` sur `--success` | Sombre | 8.19:1 | 4.5:1 | Conforme |
| `--warning-foreground` sur `--warning` | Sombre | 9.82:1 | 4.5:1 | Conforme |
| `--info-foreground` sur `--info` | Sombre | 8.31:1 | 4.5:1 | Conforme |
| `--ai-filled-foreground` sur `--ai-filled` | Sombre | 9.90:1 | 4.5:1 | Conforme |
| `--primary` sur `--background` | Sombre | 7.95:1 | 4.5:1 | Conforme |
| `--primary` sur `--card` | Sombre | 6.37:1 | 4.5:1 | Conforme |
| `--input` sur `--background` | Sombre | 4.93:1 | 3.0:1 | Conforme |
| `--input` sur `--card` | Sombre | 3.95:1 | 3.0:1 | Conforme |
| `--ring` sur `--background` | Sombre | 7.95:1 | 3.0:1 | Conforme |
| `--ring` sur `--card` | Sombre | 6.37:1 | 3.0:1 | Conforme |

## 5. Jetons ajoutés dans `tokens.css`

| Jeton | Clair | Sombre | Rôle |
|---|---|---|---|
| `--tabbar-bg` | `#FFFFFFD9` | `#121214D9` | Fond translucide de la barre d'onglets |
| `--tabbar-bg-opaque` | `#FFFFFF` | `#121214` | Repli opaque si « Réduire la transparence » est actif |
| `--scrim` | `#00000073` | `#000000A6` | Voile d'assombrissement derrière les feuilles et dialogues |

## 6. Icônes Lucide employées (licence ISC, trait 1,75 px)

`alert-triangle`, `arrow-right`, `bell`, `bell-off`, `calendar`, `calendar-clock`, `check`, `check-circle-2`, `chevron-down`, `chevron-left`, `chevron-right`, `clock`, `copy`, `download`, `external-link`, `inbox`, `info`, `loader-2`, `lock`, `log-out`, `minus`, `minus-circle`, `more-horizontal`, `package`, `play`, `plus`, `plus-circle`, `qr-code`, `refresh-cw`, `rotate-ccw`, `search`, `share`, `sliders`, `smartphone`, `sparkles`, `store`, `trash-2`, `truck`, `upload`, `wifi-off`, `x`.

## 7. Tableau de couverture des écrans (20 écrans, 147 cadres)

| Écran | Cadres | Clair | Sombre | Chargement | Erreur | Pleine hauteur | 375 px | États couverts |
|---|---:|:---:|:---:|:---:|:---:|:---:|:---:|---|
| `a-traiter.html` | 11 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Contenu · clair, Contenu · sombre, Contenu · clair · pleine hauteur, Contenu · clair · 375 px, Vide · clair, Premier lancement · clair, Alerte notifications · clair, Alerte rappels · clair, Message éphémère · clair, Chargement · clair, Erreur · clair |
| `ajouter.html` | 4 | ✓ | ✓ | ✓ | ✓ | — | — | Contenu · clair, Contenu · sombre, Chargement · clair, Erreur · clair |
| `commande-detail.html` | 14 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Contenu · clair (reçue, délai reporté), Contenu · sombre, Contenu · clair · pleine hauteur, Contenu · clair · 375 px, Place de marché, 2 colis · clair, Partiellement reçue · clair, Délai dépassé · clair, Vendeur particulier · clair, Tout conservé · clair, Archivée · clair, Dialogue de suppression · clair, Message éphémère · clair, Chargement · clair, Erreur · clair |
| `commande-formulaire.html` | 15 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Création (JSON IA) · clair, Création (JSON IA) · sombre, Prompt copié · clair, Réponse collée · clair, Erreurs JSON · clair, Mauvais type JSON · clair, Succès pré-rempli IA · clair · pleine hauteur, Contenu · clair · 375 px, Vendeur inconnu · clair, Modification + aperçu IA · clair, Erreurs de validation · clair, Enregistrement en cours · clair, Dialogue abandonner · clair, Chargement · clair, Erreur · clair |
| `commandes.html` | 8 | ✓ | ✓ | ✓ | ✓ | ✓ | — | Contenu · clair, Contenu · sombre, Contenu · clair · pleine hauteur, Vide · clair, Aucun résultat · clair, Alerte · clair, Chargement · clair, Erreur · clair |
| `connexion.html` | 7 | ✓ | ✓ | ✓ | ✓ | — | — | Contenu · clair, Contenu · sombre, Identifiants refusés · clair, Connexion en cours · clair, Hors connexion · clair, Chargement · clair, Erreur · clair |
| `donnees.html` | 6 | ✓ | ✓ | ✓ | ✓ | — | — | Contenu · clair, Contenu · sombre, Aperçu import · clair, Erreur de fichier · clair, Chargement · clair, Erreur · clair |
| `installation.html` | 4 | ✓ | ✓ | ✓ | ✓ | — | — | Contenu · clair, Contenu · sombre, Chargement · clair, Erreur · clair |
| `notifications.html` | 10 | ✓ | ✓ | ✓ | ✓ | — | — | Activées · clair, Activées · sombre, Test envoyé · clair, Ouverte dans Safari · clair, iOS trop ancien · clair, À activer · clair, Refusées · clair, Abonnement expiré · clair, Chargement · clair, Erreur · clair |
| `plus.html` | 5 | ✓ | ✓ | ✓ | ✓ | — | — | Contenu · clair, Contenu · sombre, Alerte · clair, Chargement · clair, Erreur · clair |
| `reglages.html` | 5 | ✓ | ✓ | ✓ | ✓ | — | — | Contenu · clair, Contenu · sombre, Enregistrement · clair, Chargement · clair, Erreur · clair |
| `retour-detail.html` | 9 | ✓ | ✓ | ✓ | ✓ | ✓ | — | À déclarer · clair, À déclarer · sombre, Déclaré, à envoyer · clair · pleine hauteur, Envoyé, remboursement en retard · clair, E-mail reçu, à vérifier (écart) · clair, Terminé · clair, Archivé · clair, Chargement · clair, Erreur · clair |
| `retour-formulaire.html` | 7 | ✓ | ✓ | ✓ | ✓ | ✓ | — | Création (JSON IA) · clair, Création (JSON IA) · sombre, Succès pré-rempli IA · clair · pleine hauteur, Erreur JSON · clair, Enregistrement en cours · clair, Chargement · clair, Erreur · clair |
| `retours.html` | 8 | ✓ | ✓ | ✓ | ✓ | ✓ | — | Contenu · clair, Contenu · sombre, Contenu · clair · pleine hauteur, Vide · clair, Aucun résultat · clair, Alerte · clair, Chargement · clair, Erreur · clair |
| `simulation.html` | 4 | ✓ | ✓ | ✓ | ✓ | — | — | Contenu · clair, Contenu · sombre, Chargement · clair, Erreur · clair |
| `transporteur-formulaire.html` | 5 | ✓ | ✓ | ✓ | ✓ | — | — | Contenu · clair, Contenu · sombre, Erreur de modèle · clair, Chargement · clair, Erreur · clair |
| `transporteurs.html` | 5 | ✓ | ✓ | ✓ | ✓ | — | — | Contenu · clair, Contenu · sombre, Vide · clair, Chargement · clair, Erreur · clair |
| `vendeur-detail.html` | 7 | ✓ | ✓ | ✓ | ✓ | ✓ | — | Contenu · clair, Contenu · sombre, Contenu · clair · pleine hauteur, Politique non renseignée · clair, Archivé · clair, Chargement · clair, Erreur · clair |
| `vendeur-formulaire.html` | 6 | ✓ | ✓ | ✓ | ✓ | ✓ | — | Création (JSON IA) · clair, Création (JSON IA) · sombre, Succès pré-rempli IA · clair · pleine hauteur, Enregistrement en cours · clair, Chargement · clair, Erreur · clair |
| `vendeurs.html` | 7 | ✓ | ✓ | ✓ | ✓ | ✓ | — | Contenu · clair, Contenu · sombre, Contenu · clair · pleine hauteur, Vide · clair, Aucun résultat · clair, Chargement · clair, Erreur · clair |

## 8. Critères d'acceptation (section 12 — audit final)

- [x] 1. Jetons complets (`tokens.css` : 39 par thème + 3 ajoutés documentés, 26 communs, aucun renommage)
- [x] 2. Contrastes calculés et consignés (52/52 paires conformes WCAG 2.2 AA)
- [x] 3. Composants complets dans `composants.html` (37 composants marqués, clair et sombre)
- [x] 4. Aucune valeur en dur hors de `tokens.css` et `cadre.css` (audit automatisé sur 21 pages HTML : 0 violation)
- [x] 5. Écrans complets : 20 écrans de la section 6 livrés avec tous leurs états (147 cadres)
- [x] 6. Toucher : cibles tactiles ≥ 44 × 44 px (`min-h-11` / `min-w-11`), champs ≥ 16 px (`text-body` = 17 px)
- [x] 7. Urgence : couleur, libellé et icône Lucide associés partout
- [x] 8. Français partout aux formats de la section 4 (dates, montants tabulaires, espaces insécables)
- [x] 9. Données fictives de la section 10 (jeudi 17 décembre 2026) reprises telles quelles
- [x] 10. Navigation : bouton retour sur chaque écran secondaire, une action principale par écran, zones sûres respectées (`safe-top` / `safe-bottom`), formulaires en feuille plein écran sans barre d'onglets
- [x] 11. Largeur réduite 375 px (`etroit`) intégrée et vérifiée sur `a-traiter.html`, `commande-detail.html` et `commande-formulaire.html`
- [x] 12. Icône livrée en `icone.svg` et `icone-1024.png` (carré opaque 1 024 × 1 024 px, motif dans les 80 % centraux, lisible à 40 px)
- [x] 13. Arborescence complète de la section 11 respectée ; chaque page HTML s'ouvre seule par double clic
