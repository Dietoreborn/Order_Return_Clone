-- Jeu de démonstration de la base locale (supabase start, supabase db reset). Jamais appliqué en production.
-- Le compte n'a pas de mot de passe : le développement se fait avec l'adaptateur mémoire.
insert into auth.users (id, email)
values ('00000000-0000-4000-8000-000000000001', 'moi@exemple.fr');

insert into public.reglages (proprietaire, code_postal)
values ('00000000-0000-4000-8000-000000000001', '69003');

-- Le journal est lu par tout compte connecté : seules des lignes « restauration » y figurent ici, pour que
-- « dernière sauvegarde » reste vide pour les comptes des tests d'intégration.
insert into public.journal_sauvegardes (fait_le, nature, statut, details)
values ('2026-12-13 04:41:00+00', 'restauration', 'reussie', '{"tables": 2}');
