-- enregistrer_retour : un retour et ses articles en une requête, sous les règles d'accès (plan, 3.2 ; H20).
begin;
select plan(11);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@exemple.fr'),
  ('00000000-0000-4000-8000-00000000000b', 'b@exemple.fr');

select has_function('public', 'enregistrer_retour', array['jsonb'], 'enregistrer_retour(jsonb) existe');
select is_empty($$ select proname from pg_proc where proname = 'enregistrer_retour' and prosecdef $$,
  'security invoker');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
insert into public.vendeurs (id, nom) values ('00000000-0000-4000-8000-0000000000d1', 'Altitude Running');
insert into public.commandes (id, site_id, vendeur_id, date_commande) values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000d1',
   '00000000-0000-4000-8000-0000000000d1', '2026-11-28');
insert into public.articles (id, commande_id, designation, quantite, statut, date_reception) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000e1', 'Veste', 1, 'recu', '2026-12-05'),
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000e1', 'Chaussettes', 3, 'recu', '2026-12-05');

create temporary table essai (id uuid) on commit drop;
grant all on essai to authenticated;

select lives_ok($$
  insert into essai select public.enregistrer_retour('{
    "commande_id": "00000000-0000-4000-8000-0000000000e1", "motif": "Taille trop grande",
    "mode_retour": "point_relais",
    "articles": [{ "article_id": "00000000-0000-4000-8000-0000000000a1", "quantite": 1 }] }'::jsonb) $$,
  'A crée un retour de la veste, en une requête');
select results_eq(
  $$ select r.motif, r.mode_retour, ra.article_id, ra.quantite from public.retours r
     join public.retour_articles ra on ra.retour_id = r.id $$,
  $$ values ('Taille trop grande'::text, 'point_relais'::text, '00000000-0000-4000-8000-0000000000a1'::uuid, 1) $$,
  'relu avec son article');

select lives_ok(format($$
  select public.enregistrer_retour(jsonb_build_object('id', %1$L::uuid,
    'commande_id', '00000000-0000-4000-8000-0000000000e1', 'declare_le', '2026-12-18',
    'articles', jsonb_build_array(
      jsonb_build_object('article_id', '00000000-0000-4000-8000-0000000000a2', 'quantite', 2))))
  $$, (select id from essai)), 'A remplace la veste par deux paires de chaussettes et déclare le retour');
select results_eq(
  $$ select r.motif, r.declare_le, string_agg(ra.article_id::text || ' x' || ra.quantite, ', ')
     from public.retours r join public.retour_articles ra on ra.retour_id = r.id group by r.motif, r.declare_le $$,
  $$ values (null::text, '2026-12-18'::date, '00000000-0000-4000-8000-0000000000a2 x2'::text) $$,
  'champs remplacés, article retiré, nouvel article et sa quantité');

select throws_ok($$
  select public.enregistrer_retour('{
    "commande_id": "00000000-0000-4000-8000-0000000000e1",
    "articles": [{ "article_id": "00000000-0000-4000-8000-0000000000a1", "quantite": 1 },
                 { "article_id": "00000000-0000-4000-8000-0000000000a2", "quantite": 2 }] }'::jsonb) $$,
  '23514', null, 'une quantité de trop (chaussettes : 2 + 2 > 3) fait échouer toute l''écriture');
select results_eq($$ select count(*)::integer from public.retours $$, $$ values (1) $$, 'aucun retour de trop');
select throws_ok($$
  select public.enregistrer_retour('{ "commande_id": "00000000-0000-4000-8000-0000000000e1", "articles": [] }'::jsonb) $$,
  '23514', null, 'un retour sans article est refusé');
select throws_ok($$
  select public.enregistrer_retour('{ "commande_id": "00000000-0000-4000-8000-0000000000e1", "envoye_le": "2026-12-19",
    "articles": [{ "article_id": "00000000-0000-4000-8000-0000000000a1", "quantite": 1 }] }'::jsonb) $$,
  '23514', null, '« envoyé » sans « déclaré » refusé');

select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select throws_ok(format($$
  select public.enregistrer_retour(jsonb_build_object('id', %1$L::uuid,
    'commande_id', '00000000-0000-4000-8000-0000000000e1',
    'articles', jsonb_build_array(jsonb_build_object('article_id', '00000000-0000-4000-8000-0000000000a1', 'quantite', 1))))
  $$, (select id from essai)), 'P0002', null, 'B ne peut pas modifier le retour de A');

select * from finish();
rollback;
