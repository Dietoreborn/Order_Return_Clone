# Corpus de réponses d'IA (lot 4, D7)

Chaque cas est une réponse d'IA telle qu'on la colle dans l'onglet « JSON IA » (`NN-nom.txt`) et le résultat attendu
(`NN-nom.attendu.json`) : `ok`, et selon le cas les `erreurs` exactes, un extrait des `valeurs` du formulaire ou les
`avertissements`. Le type analysé est celui que donne le nom du fichier (`commande` ou `retour`). Le test
`src/import-ia/corpus.test.ts` rejoue chaque cas avec le contexte fictif qu'il définit (vendeurs, transporteurs,
commande AR-48213).

- **Cas 01 à 12 : fabriqués** le 30/11/2026 à partir des pièges connus (texte autour, balises de code, virgule
  décimale, lien Markdown, texte d'exemple laissé, mauvais type, place de marché, colis livré, BOM et espaces
  insécables, deux objets, JSON tronqué, commande absente). Domaines fictifs en `.exemple` (H14).
- **Réponses réelles** (au moins dix, exigées par le plan) : collectées pendant la recette du lot 4, **avec l'accord
  de l'utilisateur**. Avant tout commit, elles sont anonymisées : noms, adresses, e-mails, téléphones, numéros de
  commande et de suivi remplacés par des valeurs fictives de même forme ; domaines réels conservés seulement pour les
  vendeurs (information publique). Elles prennent les numéros 20 et suivants.
