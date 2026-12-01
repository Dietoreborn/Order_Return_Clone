-- Vendeurs et transporteurs (plan, 3.1, 3.2 et 3.5). Migration additive.

create table public.transporteurs (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  nom text not null check (btrim(nom) <> ''),
  modele_url_suivi text check (modele_url_suivi is null or position('{numero}' in modele_url_suivi) > 0),
  motif_numero text,
  service_client text,
  notes text,
  archive_le timestamptz
);

create table public.vendeurs (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  nom text not null check (btrim(nom) <> ''),
  site_web text,
  domaine text,
  nature text not null default 'boutique'
    check (nature in ('boutique', 'place_de_marche', 'vendeur_tiers', 'particulier')),
  delai_retour_jours integer check (delai_retour_jours >= 0),
  depart_delai text
    check (depart_delai in ('commande', 'expedition', 'reception_article', 'reception_complete')),
  droit_retractation_legal boolean not null default true,
  retour_gratuit boolean,
  cout_retour_centimes integer check (cout_retour_centimes >= 0),
  modes_retour text[] not null default '{}'
    check (modes_retour <@ array['point_relais', 'bureau_de_poste', 'magasin', 'enlevement']::text[]),
  delai_envoi_jours integer check (delai_envoi_jours >= 0),
  delai_remboursement_jours integer check (delai_remboursement_jours >= 0),
  lien_portail_retour text,
  service_client_email text,
  service_client_telephone text,
  service_client_page text,
  transporteur_habituel_id uuid references public.transporteurs (id) on delete set null,
  delais_rappel_jours integer[] check (0 < all (delais_rappel_jours)),
  notes text,
  politique_source_url text,
  politique_verifiee_le date,
  archive_le timestamptz,
  constraint vendeurs_depart_si_delai check (delai_retour_jours is null or depart_delai is not null)
);

create index transporteurs_proprietaire on public.transporteurs (proprietaire);
create index vendeurs_proprietaire on public.vendeurs (proprietaire);
create index vendeurs_transporteur_habituel on public.vendeurs (transporteur_habituel_id);

create trigger transporteurs_maj_modifie_le
before update on public.transporteurs
for each row execute function public.maj_modifie_le();

create trigger vendeurs_maj_modifie_le
before update on public.vendeurs
for each row execute function public.maj_modifie_le();

-- Règles d'accès par ligne : chaque propriétaire ne voit et ne modifie que ses lignes.
alter table public.transporteurs enable row level security;
alter table public.vendeurs enable row level security;

create policy transporteurs_lecture on public.transporteurs
  for select to authenticated using ((select auth.uid()) = proprietaire);
create policy transporteurs_creation on public.transporteurs
  for insert to authenticated with check ((select auth.uid()) = proprietaire);
create policy transporteurs_modification on public.transporteurs
  for update to authenticated
  using ((select auth.uid()) = proprietaire) with check ((select auth.uid()) = proprietaire);
create policy transporteurs_suppression on public.transporteurs
  for delete to authenticated using ((select auth.uid()) = proprietaire);

create policy vendeurs_lecture on public.vendeurs
  for select to authenticated using ((select auth.uid()) = proprietaire);
create policy vendeurs_creation on public.vendeurs
  for insert to authenticated with check ((select auth.uid()) = proprietaire);
create policy vendeurs_modification on public.vendeurs
  for update to authenticated
  using ((select auth.uid()) = proprietaire) with check ((select auth.uid()) = proprietaire);
create policy vendeurs_suppression on public.vendeurs
  for delete to authenticated using ((select auth.uid()) = proprietaire);

-- Droits : anon n'a rien (droits par défaut révoqués au socle) ; authenticated, le strict nécessaire.
revoke all on public.transporteurs, public.vendeurs from anon, authenticated;
grant select, insert, update, delete on public.transporteurs, public.vendeurs to authenticated;
