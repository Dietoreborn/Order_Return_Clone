-- Commandes, colis, articles : structure, contraintes, clés composées, règles d'accès (plan, 3.1, 3.2, 3.5 ; lot 2).
begin;
select plan(24);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@exemple.fr'),
  ('00000000-0000-4000-8000-00000000000b', 'b@exemple.fr');

-- Structure
select has_table('public', 'commandes', 'table commandes');
select has_table('public', 'colis', 'table colis');
select has_table('public', 'articles', 'table articles');
select is_empty(
  $$ select column_name from information_schema.columns
     where table_schema = 'public' and table_name in ('commandes', 'colis', 'articles')
       and (column_name like '%statut_commande%' or column_name like '%echeance%' or column_name like '%date_limite_retour%'
            or column_name like '%urgence%') $$,
  'aucun statut calculé ni échéance stockés (H11)');
select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'toutes les tables de public ont des règles d''accès par ligne');
select has_trigger('public', 'commandes', 'commandes_maj_modifie_le', 'modifie_le des commandes tenu à jour');

-- En anon
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select * from public.commandes $$, '42501', null, 'anon ne lit aucune commande');
select throws_ok($$ select * from public.articles $$, '42501', null, 'anon ne lit aucun article');

-- En utilisateur A
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

insert into public.vendeurs (id, nom) values ('00000000-0000-4000-8000-0000000000d1', 'Altitude Running');
insert into public.transporteurs (id, nom) values ('00000000-0000-4000-8000-0000000000c1', 'Colissimo');

select lives_ok($$
  insert into public.commandes (id, site_id, vendeur_id, numero, date_commande, montant_total_centimes,
                                frais_livraison_centimes)
  values ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000d1',
          '00000000-0000-4000-8000-0000000000d1', 'AR-48213', '2026-11-28', 18990, 0);
  insert into public.commandes (id, site_id, vendeur_id, date_commande)
  values ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-0000000000d1',
          '00000000-0000-4000-8000-0000000000d1', '2026-11-29');
  insert into public.colis (id, commande_id, transporteur_id, numero_suivi)
  values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000e1',
          '00000000-0000-4000-8000-0000000000c1', '6A12345678901'),
         ('00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-0000000000e2', null, null);
  insert into public.articles (commande_id, colis_id, position, designation, reference, quantite, prix_unitaire_centimes)
  values ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000f1', 0,
          'Veste coupe-vent de trail', 'VCV-H-M-BN', 1, 12990),
         ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000f1', 1,
          'Collant long de course', 'CLC-M', 1, 6000) $$,
  'A crée une commande, son colis et ses articles');
select results_eq(
  $$ select c.devise, a.statut, a.quantite, a.exclu_retractation, a.proprietaire
     from public.commandes c join public.articles a on a.commande_id = c.id where a.position = 0 $$,
  $$ values ('EUR'::text, 'attendu'::text, 1, false, '00000000-0000-4000-8000-00000000000a'::uuid) $$,
  'valeurs par défaut : euro, article attendu, non exclu');

select throws_ok($$
  insert into public.articles (commande_id, colis_id, designation)
  values ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000f2', 'Intrus') $$,
  '23503', null, 'un article ne peut pas être dans le colis d''une autre commande');
select throws_ok($$
  update public.articles set statut = 'recu' where reference = 'CLC-M' $$,
  '23514', null, 'un article reçu exige sa date de réception');
select throws_ok($$
  update public.articles set date_reception = '2026-12-05' where reference = 'CLC-M' $$,
  '23514', null, 'un article attendu n''a pas de date de réception');
select lives_ok($$
  update public.articles set statut = 'recu', date_reception = '2026-12-05' where reference = 'CLC-M' $$,
  'article reçu avec sa date');
select throws_ok($$
  insert into public.articles (commande_id, designation, quantite)
  values ('00000000-0000-4000-8000-0000000000e1', 'X', 0) $$, '23514', null, 'quantité nulle refusée');
select throws_ok($$
  insert into public.articles (commande_id, designation) values ('00000000-0000-4000-8000-0000000000e1', ' ') $$,
  '23514', null, 'désignation vide refusée');
select throws_ok($$
  update public.commandes set devise = 'euro' where numero = 'AR-48213' $$, '23514', null, 'devise hors format refusée');
select throws_ok($$
  update public.commandes set montant_total_centimes = -1 where numero = 'AR-48213' $$, '23514', null,
  'montant négatif refusé');
select throws_ok($$
  delete from public.vendeurs where id = '00000000-0000-4000-8000-0000000000d1' $$,
  '23503', null, 'un vendeur utilisé par une commande ne se supprime pas');

select lives_ok($$ delete from public.colis where id = '00000000-0000-4000-8000-0000000000f1' $$,
  'supprimer un colis');
select results_eq($$ select count(*)::integer from public.articles where colis_id is null $$, $$ values (2) $$,
  'ses articles restent, sans colis');
select lives_ok($$ delete from public.commandes where id = '00000000-0000-4000-8000-0000000000e1' $$,
  'supprimer une commande');
select results_eq(
  $$ select (select count(*) from public.articles where commande_id = '00000000-0000-4000-8000-0000000000e1')::integer $$,
  $$ values (0) $$, 'ses articles partent avec elle');

-- En utilisateur B
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select is_empty($$ select * from public.commandes $$, 'B ne voit pas les commandes de A');

select * from finish();
rollback;
