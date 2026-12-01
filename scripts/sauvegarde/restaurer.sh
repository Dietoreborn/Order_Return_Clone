#!/usr/bin/env bash
# Charge une copie (donnees.sql, comptes.json) dans une base vide qui a déjà les migrations, puis compare
# chaque table à comptes.json. Usage : restaurer.sh <dossier de la copie> <adresse de la base cible>
# La copie commence par « SET session_replication_role = replica » : ni déclencheurs ni contrôles de clés
# étrangères pendant le chargement (les comptes de auth.users ne font pas partie de la copie).
set -euo pipefail

ici="$(cd "$(dirname "$0")" && pwd)"
copie="${1:?Usage : restaurer.sh <dossier de la copie> <adresse de la base cible>}"
cible="${2:?Usage : restaurer.sh <dossier de la copie> <adresse de la base cible>}"
[ -f "$copie/donnees.sql" ] && [ -f "$copie/comptes.json" ] || { echo "Copie incomplète dans $copie" >&2; exit 1; }

lignes_cible="$(psql "$cible" -X -q -At -v ON_ERROR_STOP=1 -f "$ici/comptes.sql" | jq '[.[].lignes] | add // 0')"
if [ "$lignes_cible" != 0 ]; then
  echo "La base cible n'est pas vide ($lignes_cible lignes) : restauration refusée" >&2
  exit 1
fi

# \restrict et \unrestrict (pg_dump récent) sont inconnus des psql plus anciens : on les retire.
grep -vE '^\\(un)?restrict ' "$copie/donnees.sql" |
  psql "$cible" -X -q -v ON_ERROR_STOP=1 --single-transaction -f - >/dev/null

obtenu="$(mktemp)"
trap 'rm -f "$obtenu"' EXIT
psql "$cible" -X -q -At -v ON_ERROR_STOP=1 -f "$ici/comptes.sql" >"$obtenu"

if diff <(jq -S . "$copie/comptes.json") <(jq -S . "$obtenu") >&2; then
  echo "Restauration conforme : $(jq 'length' "$obtenu") tables, lignes identiques"
else
  echo "Restauration non conforme : voir les écarts ci-dessus" >&2
  exit 1
fi
