-- Vendeurs et transporteurs : règles d'accès, contraintes, transporteur habituel (plan, 3.1, 3.2, 3.5).
-- La suppression refusée d'un vendeur utilisé se teste au lot 2, avec la table commandes.
begin;
select plan(23);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@exemple.fr'),
  ('00000000-0000-4000-8000-00000000000b', 'b@exemple.fr');

-- Structure
select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'toutes les tables de public ont des règles d''accès par ligne');
select has_trigger('public', 'vendeurs', 'vendeurs_maj_modifie_le', 'modifie_le des vendeurs tenu à jour');
select has_trigger('public', 'transporteurs', 'transporteurs_maj_modifie_le', 'modifie_le des transporteurs tenu à jour');

-- En anon
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select * from public.vendeurs $$, '42501', null, 'anon ne lit aucun vendeur');
select throws_ok($$ select * from public.transporteurs $$, '42501', null, 'anon ne lit aucun transporteur');

-- En utilisateur A
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select lives_ok($$
  insert into public.transporteurs (id, nom, modele_url_suivi, motif_numero)
  values ('00000000-0000-4000-8000-0000000000c1', 'Colissimo',
          'https://suivi.transporteur.exemple/{numero}?cp={code_postal}', '^[0-9A-Z]{13}$') $$,
  'A crée un transporteur');
select lives_ok($$
  insert into public.vendeurs (id, nom, site_web, domaine, delai_retour_jours, depart_delai, retour_gratuit,
                               modes_retour, delai_remboursement_jours, transporteur_habituel_id, delais_rappel_jours)
  values ('00000000-0000-4000-8000-0000000000d1', 'Altitude Running', 'https://www.altitude-running.exemple',
          'altitude-running.exemple', 14, 'reception_complete', true, '{point_relais,bureau_de_poste}', 10,
          '00000000-0000-4000-8000-0000000000c1', '{10,3}') $$,
  'A crée « Altitude Running » avec sa politique');
select results_eq(
  $$ select nom, nature, delai_retour_jours, depart_delai, droit_retractation_legal, retour_gratuit, modes_retour,
            delai_remboursement_jours, transporteur_habituel_id, proprietaire
     from public.vendeurs $$,
  $$ values ('Altitude Running'::text, 'boutique'::text, 14, 'reception_complete'::text, true, true,
             '{point_relais,bureau_de_poste}'::text[], 10, '00000000-0000-4000-8000-0000000000c1'::uuid,
             '00000000-0000-4000-8000-00000000000a'::uuid) $$,
  'A relit son vendeur, valeurs par défaut comprises');
select lives_ok($$ insert into public.vendeurs (nom) values ('Placéo') $$, 'un vendeur peut n''avoir que son nom');
select results_eq($$ select modes_retour, droit_retractation_legal from public.vendeurs where nom = 'Placéo' $$,
  $$ values ('{}'::text[], true) $$, 'modes vides et droit légal par défaut');

select throws_ok($$ insert into public.vendeurs (nom) values ('  ') $$, '23514', null, 'nom vide refusé');
select throws_ok($$ insert into public.vendeurs (nom, nature) values ('X', 'grossiste') $$, '23514', null,
  'nature hors liste refusée');
select throws_ok($$ insert into public.vendeurs (nom, delai_retour_jours) values ('X', 30) $$, '23514', null,
  'délai commercial sans point de départ refusé');
select throws_ok($$ insert into public.vendeurs (nom, modes_retour) values ('X', '{pigeon_voyageur}') $$, '23514', null,
  'mode de retour inconnu refusé');
select throws_ok($$ insert into public.vendeurs (nom, delais_rappel_jours) values ('X', '{7,0}') $$, '23514', null,
  'seuil de rappel nul refusé');
select throws_ok($$ insert into public.vendeurs (nom, cout_retour_centimes) values ('X', -1) $$, '23514', null,
  'coût de retour négatif refusé');
select throws_ok($$ insert into public.transporteurs (nom, modele_url_suivi) values ('X', 'https://t.exemple/suivi') $$,
  '23514', null, 'modèle de suivi sans {numero} refusé');
select throws_ok($$ insert into public.transporteurs (nom) values ('') $$, '23514', null, 'transporteur sans nom refusé');

select lives_ok($$ delete from public.transporteurs where id = '00000000-0000-4000-8000-0000000000c1' $$,
  'A supprime son transporteur');
select results_eq(
  $$ select transporteur_habituel_id from public.vendeurs where nom = 'Altitude Running' $$,
  $$ values (null::uuid) $$, 'le transporteur habituel supprimé est remis à nul');

-- En utilisateur B
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select is_empty($$ select * from public.vendeurs $$, 'B ne voit pas les vendeurs de A');
select results_eq(
  $$ with m as (update public.vendeurs set nom = 'Piraté' returning 1) select count(*)::integer from m $$,
  $$ values (0) $$, 'B ne peut pas modifier les vendeurs de A');
select throws_ok(
  $$ insert into public.vendeurs (nom, proprietaire) values ('Usurpé', '00000000-0000-4000-8000-00000000000a') $$,
  '42501', null, 'B ne peut pas créer un vendeur au nom de A');

select * from finish();
rollback;
