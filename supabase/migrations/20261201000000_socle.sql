-- Socle : déclencheur modifie_le, réglages, journal des sauvegardes, ping(), règles d'accès et droits.
-- Plan, sections 3.1, 3.2 et 3.5.

-- Droits par défaut : toute table ou fonction créée plus tard par postgres reste fermée à anon.
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon;
alter default privileges in schema public revoke execute on functions from public;

create function public.maj_modifie_le() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.modifie_le := now();
  return new;
end;
$$;
revoke execute on function public.maj_modifie_le() from public, anon, authenticated;

-- Réglages : une ligne par propriétaire.
create table public.reglages (
  proprietaire uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  delais_rappel_jours integer[] not null default '{7,2}' check (0 < all (delais_rappel_jours)),
  heure_envoi time not null default '09:00',
  code_postal text,
  marge_remboursement_jours integer not null default 3 check (marge_remboursement_jours >= 0),
  delai_verification_jours integer not null default 5 check (delai_verification_jours >= 0),
  modifie_le timestamptz not null default now()
);

create trigger reglages_maj_modifie_le
before update on public.reglages
for each row execute function public.maj_modifie_le();

-- Journal des sauvegardes : écrit par les workflows (rôle postgres), lu par l'utilisateur connecté.
create table public.journal_sauvegardes (
  id bigint generated always as identity primary key,
  fait_le timestamptz not null default now(),
  nature text not null check (nature in ('sauvegarde', 'restauration')),
  statut text not null check (statut in ('reussie', 'echouee')),
  details jsonb
);

-- Maintien en activité : seule entrée ouverte sans compte.
create function public.ping() returns integer
language sql
stable
set search_path = ''
as $$ select 1 $$;

-- Règles d'accès par ligne.
alter table public.reglages enable row level security;
alter table public.journal_sauvegardes enable row level security;

create policy reglages_lecture on public.reglages
  for select to authenticated using ((select auth.uid()) = proprietaire);
create policy reglages_creation on public.reglages
  for insert to authenticated with check ((select auth.uid()) = proprietaire);
create policy reglages_modification on public.reglages
  for update to authenticated
  using ((select auth.uid()) = proprietaire) with check ((select auth.uid()) = proprietaire);
create policy reglages_suppression on public.reglages
  for delete to authenticated using ((select auth.uid()) = proprietaire);

create policy journal_sauvegardes_lecture on public.journal_sauvegardes
  for select to authenticated using (true);

-- Droits.
revoke all on all tables in schema public from anon;
revoke all on public.reglages, public.journal_sauvegardes from authenticated;
grant select, insert, update, delete on public.reglages to authenticated;
grant select on public.journal_sauvegardes to authenticated;

revoke execute on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;
