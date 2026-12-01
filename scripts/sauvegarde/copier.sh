#!/usr/bin/env bash
# Copie des données du schéma public : donnees.sql (supabase db dump --data-only) et comptes.json
# (lignes et empreinte par table). Usage : copier.sh <adresse de la base> <dossier de sortie>
set -euo pipefail

ici="$(cd "$(dirname "$0")" && pwd)"
adresse="${1:?Usage : copier.sh <adresse de la base> <dossier de sortie>}"
sortie="${2:?Usage : copier.sh <adresse de la base> <dossier de sortie>}"
mkdir -p "$sortie"

npx supabase db dump --remote="$adresse" --data-only --use-copy --schema public --yes -f "$sortie/donnees.sql" >/dev/null
psql "$adresse" -X -q -At -v ON_ERROR_STOP=1 -f "$ici/comptes.sql" >"$sortie/comptes.json"

echo "Copie : $(jq 'length' "$sortie/comptes.json") tables, $(jq '[.[].lignes] | add // 0' "$sortie/comptes.json") lignes"
