-- Socle : réglages, journal des sauvegardes, ping() et règles d'accès (plan, sections 3.2 et 3.5).
begin;
select plan(11);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@exemple.fr'),
  ('00000000-0000-4000-8000-00000000000b', 'b@exemple.fr');
insert into public.journal_sauvegardes (nature, statut, details) values ('sauvegarde', 'reussie', '{"essai": "socle"}');

-- Structure
select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'toutes les tables de public ont des règles d''accès par ligne');
select has_trigger('public', 'reglages', 'reglages_maj_modifie_le', 'modifie_le est tenu à jour');
create table public.essai_droits_futurs (id integer);
select ok(not has_table_privilege('anon', 'public.essai_droits_futurs', 'select'),
  'une table créée plus tard reste fermée à anon');
drop table public.essai_droits_futurs;

-- En anon
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select * from public.reglages $$, '42501', null, 'anon ne lit aucun réglage');
select throws_ok($$ select * from public.journal_sauvegardes $$, '42501', null, 'anon ne lit pas le journal');
select results_eq($$ select public.ping() $$, $$ values (1) $$, 'ping ouvert à anon');

-- En utilisateur A
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
select lives_ok($$ insert into public.reglages (code_postal) values ('69003') $$, 'A crée ses réglages');
select results_eq($$ select code_postal from public.reglages $$, $$ values ('69003'::text) $$, 'A relit ses réglages');
select throws_ok($$ insert into public.journal_sauvegardes (nature, statut) values ('sauvegarde', 'reussie') $$,
  '42501', null, 'A ne peut pas écrire le journal');
select results_eq($$ select count(*)::integer from public.journal_sauvegardes where details ->> 'essai' = 'socle' $$, $$ values (1) $$,
  'A lit le journal des sauvegardes');

-- En utilisateur B
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select is_empty($$ select * from public.reglages $$, 'B ne voit pas les réglages de A');

select * from finish();
rollback;
