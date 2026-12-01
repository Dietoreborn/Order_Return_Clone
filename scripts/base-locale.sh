#!/usr/bin/env bash
# Tests pgTAP sur le PostgreSQL 16 de la session, quand Docker (et donc `supabase start`) manque.
# Démarre une instance jetable, charge l'imitation du schéma auth, applique les migrations,
# puis lance pg_prove sur supabase/tests. Usage : npm run test:db:local
set -euo pipefail

racine="$(cd "$(dirname "$0")/.." && pwd)"
bin="${PG_BIN:-/usr/lib/postgresql/16/bin}"
port="${PG_PORT_LOCAL:-54330}"
travail="$(mktemp -d)"
base="butoir_test"

executer() { if [ "$(id -u)" = 0 ]; then runuser -u postgres -- "$@"; else "$@"; fi; }

nettoyer() {
  executer "$bin/pg_ctl" -D "$travail/donnees" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$travail"
}
trap nettoyer EXIT

[ "$(id -u)" = 0 ] && chown postgres "$travail"
executer "$bin/initdb" -D "$travail/donnees" -U postgres -A trust --locale=C.UTF-8 >/dev/null
executer "$bin/pg_ctl" -D "$travail/donnees" -o "-p $port -k $travail -c listen_addresses=''" -l "$travail/journal" -w start >/dev/null

psql_local() { psql -h "$travail" -p "$port" -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
psql_local -d postgres -c "create database $base" >/dev/null
psql_local -d "$base" -f "$racine/scripts/base-locale/auth-minimal.sql" >/dev/null
for migration in "$racine"/supabase/migrations/*.sql; do
  [ -e "$migration" ] || continue
  psql_local -d "$base" -f "$migration" >/dev/null
done
psql_local -d "$base" -c "create extension if not exists pgtap" >/dev/null

pg_prove -h "$travail" -p "$port" -U postgres -d "$base" --ext .sql -r "$racine/supabase/tests"
