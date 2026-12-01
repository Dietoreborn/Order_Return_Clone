-- Lignes et empreinte (md5 des lignes triées) de chaque table du schéma public, en un objet JSON.
-- Sert à comparer une base restaurée à la copie : copier.sh l'écrit dans comptes.json.
set timezone to 'UTC';
set datestyle to 'ISO, YMD';
set intervalstyle to 'postgres';
select coalesce(json_object_agg(c.relname, json_build_object(
  'lignes', (xpath('/row/n/text()', query_to_xml(
      format('select count(*) as n from public.%I', c.relname), false, true, '')))[1]::text::bigint,
  'empreinte', (xpath('/row/e/text()', query_to_xml(
      format('select md5(coalesce(string_agg(t::text, %L order by t::text), %L)) as e from public.%I t',
             E'\n', '', c.relname), false, true, '')))[1]::text
) order by c.relname), '{}'::json)
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r';
