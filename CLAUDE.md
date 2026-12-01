# Butoir — règles permanentes

Application web installable (iPhone, écran d'accueil) et utilisable sur PC, qui suit les achats en ligne :
commandes, colis, retours et remboursements. Un seul utilisateur, français uniquement.

Avant tout travail : lire la section « État d'avancement » de `docs/plan.md`, puis le plan (hypothèses, architecture,
section du lot). Mettre cette section à jour dans chaque commit : une autre IA doit pouvoir reprendre à partir d'elle seule. Cahier des charges :
`docs/cahier-des-charges.md`. Design : `design/` (source visuelle, ne pas modifier ; lire `design/LISEZMOI.md`).
Procédures d'exploitation : `docs/exploitation.md`. Adresse de production : `https://order-and-return.vercel.app` (détails dans `docs/exploitation.md`).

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
- Demande de fusion toujours vers `main` ; après fusion, vérifier que la production contient le travail.
