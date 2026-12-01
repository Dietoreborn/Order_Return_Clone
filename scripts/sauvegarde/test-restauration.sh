#!/usr/bin/env bash
# Essai complet de la chaîne copie → restauration sur Supabase local (Docker, `supabase start` lancé) :
# 1. base locale remise à zéro avec supabase/seed.sql ;
# 2. copie des données (copier.sh) ;
# 3. seconde base : la même base remise à zéro sans données, migrations seules (comme restauration.yml) ;
# 4. restauration (restaurer.sh) et comparaison table par table.
# Attendu : « Restauration conforme : N tables, lignes identiques ».
set -euo pipefail

racine="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$racine"
base_locale="postgresql://postgres:postgres@127.0.0.1:54322/postgres"
travail="$(mktemp -d)"
trap 'rm -rf "$travail"' EXIT

echo "1. Base locale avec le jeu de démonstration"
npx supabase db reset --local >/dev/null 2>&1

echo "2. Copie"
bash scripts/sauvegarde/copier.sh "$base_locale" "$travail/copie"

echo "3. Seconde base, migrations seules"
npx supabase db reset --local --no-seed >/dev/null 2>&1

echo "4. Restauration et comparaison"
bash scripts/sauvegarde/restaurer.sh "$travail/copie" "$base_locale"
