-- enregistrer_commande et marquer_colis_recu : une requête, une transaction, sous les règles d'accès (plan, 3.2 ; H20).
begin;
select plan(20);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@exemple.fr'),
  ('00000000-0000-4000-8000-00000000000b', 'b@exemple.fr');

select has_function('public', 'enregistrer_commande', array['jsonb'], 'enregistrer_commande(jsonb) existe');
select has_function('public', 'marquer_colis_recu', array['uuid', 'date'], 'marquer_colis_recu(uuid, date) existe');
select is_empty(
  $$ select proname from pg_proc where proname in ('enregistrer_commande', 'marquer_colis_recu') and prosecdef $$,
  'les deux fonctions s''exécutent avec les droits de l''appelant (security invoker)');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select public.enregistrer_commande('{}'::jsonb) $$, '42501', null, 'anon ne peut pas l''appeler');

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
insert into public.vendeurs (id, nom) values ('00000000-0000-4000-8000-0000000000d1', 'Altitude Running');
insert into public.transporteurs (id, nom) values ('00000000-0000-4000-8000-0000000000c1', 'Colissimo');

create temporary table essai (id uuid) on commit drop;
grant all on essai to authenticated;

select lives_ok($$
  insert into essai select public.enregistrer_commande('{
    "site_id": "00000000-0000-4000-8000-0000000000d1", "vendeur_id": "00000000-0000-4000-8000-0000000000d1",
    "numero": "AR-48213", "date_commande": "2026-11-28", "montant_total_centimes": 18990,
    "frais_livraison_centimes": 0,
    "colis": [{ "cle": "c1", "transporteur_id": "00000000-0000-4000-8000-0000000000c1",
                "numero_suivi": "6A12345678901", "date_expedition": "2026-12-02" }],
    "articles": [
      { "colis": "c1", "designation": "Veste coupe-vent de trail", "reference": "VCV-H-M-BN", "variante": "M",
        "quantite": 1, "prix_unitaire_centimes": 12990 },
      { "colis": "c1", "designation": "Collant long de course", "reference": "CLC-M", "quantite": 1,
        "prix_unitaire_centimes": 6000 }
    ] }'::jsonb) $$,
  'A crée AR-48213 avec un colis et deux articles, en une requête');
select results_eq(
  $$ select c.numero, c.devise, count(distinct co.id)::integer, count(a.id)::integer,
            bool_and(a.colis_id = co.id), min(a.statut)
     from public.commandes c join public.colis co on co.commande_id = c.id join public.articles a on a.commande_id = c.id
     group by c.numero, c.devise $$,
  $$ values ('AR-48213'::text, 'EUR'::text, 1, 2, true, 'attendu'::text) $$,
  'relue : euro par défaut, articles rattachés au colis, attendus');
select results_eq($$ select array_agg(designation order by position) from public.articles $$,
  $$ values (array['Veste coupe-vent de trail', 'Collant long de course']) $$, 'positions dans l''ordre du JSON');

-- Modification : numéro changé, veste passée à 2, collant retiré, nouvel article dans un nouveau colis.
select lives_ok(format($$
  select public.enregistrer_commande(jsonb_build_object(
    'id', %1$L::uuid, 'site_id', '00000000-0000-4000-8000-0000000000d1',
    'vendeur_id', '00000000-0000-4000-8000-0000000000d1', 'numero', 'AR-48213-B', 'date_commande', '2026-11-28',
    'colis', jsonb_build_array(
      jsonb_build_object('id', (select id from public.colis), 'cle', 'existant', 'numero_suivi', '6A12345678901'),
      jsonb_build_object('cle', 'nouveau', 'numero_suivi', '48291077')),
    'articles', jsonb_build_array(
      jsonb_build_object('id', (select id from public.articles where reference = 'VCV-H-M-BN'), 'colis', 'existant',
                         'designation', 'Veste coupe-vent de trail', 'quantite', 2),
      jsonb_build_object('colis', 'nouveau', 'designation', 'Chaussettes', 'quantite', 3))))
  $$, (select id from essai)),
  'A modifie la commande : lignes mises à jour, retirées et ajoutées');
select results_eq(
  $$ select c.numero, (select count(*) from public.colis)::integer,
            (select string_agg(designation || ' x' || quantite, ', ' order by position) from public.articles)
     from public.commandes c $$,
  $$ values ('AR-48213-B'::text, 2, 'Veste coupe-vent de trail x2, Chaussettes x3'::text) $$,
  'relue après modification');
select results_eq(
  $$ select co.numero_suivi from public.articles a join public.colis co on co.id = a.colis_id
     where a.designation = 'Chaussettes' $$,
  $$ values ('48291077'::text) $$, 'le nouvel article est dans le nouveau colis');

-- Atomicité
select throws_ok($$
  select public.enregistrer_commande('{
    "site_id": "00000000-0000-4000-8000-0000000000d1", "vendeur_id": "00000000-0000-4000-8000-0000000000d1",
    "date_commande": "2026-11-29", "colis": [{ "cle": "c1" }],
    "articles": [{ "designation": "Valide" }, { "designation": "Invalide", "quantite": 0 }] }'::jsonb) $$,
  '23514', null, 'un article invalide fait échouer toute l''écriture');
select results_eq($$ select count(*)::integer from public.commandes $$, $$ values (1) $$,
  'ni commande ni colis créés par l''écriture échouée');
select results_eq($$ select count(*)::integer from public.colis $$, $$ values (2) $$, 'aucun colis de trop');
select throws_ok($$
  select public.enregistrer_commande('{
    "site_id": "00000000-0000-4000-8000-0000000000d1", "vendeur_id": "00000000-0000-4000-8000-0000000000d1",
    "date_commande": "2026-11-29", "articles": [] }'::jsonb) $$,
  '23514', null, 'une commande sans article est refusée');
select throws_ok($$
  select public.enregistrer_commande('{
    "site_id": "00000000-0000-4000-8000-0000000000d1", "vendeur_id": "00000000-0000-4000-8000-0000000000d1",
    "date_commande": "2026-11-29", "articles": [{ "designation": "X", "colis": "inconnu" }] }'::jsonb) $$,
  '23503', null, 'un article rattaché à un colis inconnu est refusé');

-- Réception d'un colis
update public.articles set statut = 'annule' where designation = 'Chaussettes';
select lives_ok($$ select public.marquer_colis_recu((select id from public.colis where numero_suivi = '6A12345678901'),
  '2026-12-05') $$, 'A coche le colis reçu le 05/12/2026');
select results_eq(
  $$ select designation, statut, date_reception from public.articles order by position $$,
  $$ values ('Veste coupe-vent de trail'::text, 'recu'::text, '2026-12-05'::date),
            ('Chaussettes'::text, 'annule'::text, null::date) $$,
  'ses articles sont reçus à cette date ; les autres restent tels quels');
select lives_ok($$ select public.marquer_colis_recu((select id from public.colis where numero_suivi = '6A12345678901'),
  '2026-12-04') $$, 'A corrige la date de réception du colis');
select results_eq(
  $$ select co.date_reception, a.date_reception from public.colis co join public.articles a on a.colis_id = co.id
     where co.numero_suivi = '6A12345678901' $$,
  $$ values ('2026-12-04'::date, '2026-12-04'::date) $$, 'la date corrigée vaut pour le colis et ses articles');

-- Utilisateur B
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select throws_ok(format($$
  select public.enregistrer_commande(jsonb_build_object('id', %1$L::uuid,
    'site_id', '00000000-0000-4000-8000-0000000000d1', 'vendeur_id', '00000000-0000-4000-8000-0000000000d1',
    'date_commande', '2026-11-28', 'articles', jsonb_build_array(jsonb_build_object('designation', 'Piraté'))))
  $$, (select id from essai)), 'P0002', null, 'B ne peut pas modifier la commande de A');

select * from finish();
rollback;
