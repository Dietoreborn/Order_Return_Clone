-- Retours et articles retournés : structure, contraintes, quantité plafonnée, règles d'accès (plan, 3.2 et 3.5 ; lot 3).
begin;
select plan(18);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@exemple.fr'),
  ('00000000-0000-4000-8000-00000000000b', 'b@exemple.fr');

select has_table('public', 'retours', 'table retours');
select has_table('public', 'retour_articles', 'table retour_articles');
select has_trigger('public', 'retour_articles', 'retour_articles_quantite', 'quantité retournée contrôlée');
select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'toutes les tables de public ont des règles d''accès par ligne');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select * from public.retours $$, '42501', null, 'anon ne lit aucun retour');

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
insert into public.vendeurs (id, nom) values ('00000000-0000-4000-8000-0000000000d1', 'Atelier Nord');
insert into public.transporteurs (id, nom) values ('00000000-0000-4000-8000-0000000000c1', 'Mondial Relay');
insert into public.commandes (id, site_id, vendeur_id, date_commande) values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000d1', '2026-11-20'),
  ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000d1', '2026-11-21');
insert into public.articles (id, commande_id, designation, quantite, statut, date_reception) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000e1', 'Pull', 2, 'recu', '2026-11-25'),
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000e2', 'Chemise', 1, 'recu', '2026-11-26');

select lives_ok($$
  insert into public.retours (id, commande_id, numero_retour, mode_retour, declare_le, transporteur_id, numero_suivi)
  values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000e1', 'RET-55102-1',
          'point_relais', '2026-12-01', '00000000-0000-4000-8000-0000000000c1', '57302918');
  insert into public.retour_articles (retour_id, article_id, commande_id, quantite)
  values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000a1',
          '00000000-0000-4000-8000-0000000000e1', 1) $$,
  'A crée un retour d''un exemplaire du pull');
select results_eq(
  $$ select r.numero_retour, ra.quantite, r.proprietaire from public.retours r
     join public.retour_articles ra on ra.retour_id = r.id $$,
  $$ values ('RET-55102-1'::text, 1, '00000000-0000-4000-8000-00000000000a'::uuid) $$, 'relu avec son article');

select throws_ok($$
  update public.retours set declare_le = null, envoye_le = '2026-12-02' $$,
  '23514', null, '« envoyé » suppose « déclaré »');
select throws_ok($$ update public.retours set mode_retour = 'pigeon' $$, '23514', null, 'mode de retour inconnu refusé');
select throws_ok($$ update public.retours set montant_annonce_centimes = -1 $$, '23514', null, 'montant négatif refusé');
select throws_ok($$
  insert into public.retour_articles (retour_id, article_id, commande_id, quantite)
  values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000a2',
          '00000000-0000-4000-8000-0000000000e1', 1) $$,
  '23503', null, 'un article d''une autre commande est refusé');
select throws_ok($$
  insert into public.retour_articles (retour_id, article_id, commande_id, quantite)
  values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000a1',
          '00000000-0000-4000-8000-0000000000e1', 0) $$,
  '23514', null, 'quantité nulle refusée');

insert into public.retours (id, commande_id) values
  ('00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-0000000000e1');
select lives_ok($$
  insert into public.retour_articles (retour_id, article_id, commande_id, quantite)
  values ('00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-0000000000a1',
          '00000000-0000-4000-8000-0000000000e1', 1) $$,
  'un second retour prend le second exemplaire');
select throws_ok($$
  update public.retour_articles set quantite = 2 where retour_id = '00000000-0000-4000-8000-0000000000f2' $$,
  '23514', null, 'plus d''exemplaires retournés qu''achetés : refusé, tous retours confondus');
select throws_ok($$
  delete from public.transporteurs where id = '00000000-0000-4000-8000-0000000000c1' $$,
  '23503', null, 'un transporteur utilisé par un colis retour ne se supprime pas');

select lives_ok($$ delete from public.commandes where id = '00000000-0000-4000-8000-0000000000e1' $$,
  'supprimer la commande');
select is_empty($$ select * from public.retours where commande_id = '00000000-0000-4000-8000-0000000000e1' $$,
  'ses retours partent avec elle');

select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select is_empty($$ select * from public.retour_articles $$, 'B ne voit pas les retours de A');

select * from finish();
rollback;
