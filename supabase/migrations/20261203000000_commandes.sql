-- Commandes, colis et articles (plan, 3.1, 3.2 et 3.5 ; lot 2). Migration additive.
-- Les statuts et les échéances ne sont pas stockés : ils se recalculent à partir de ces faits (H11).

create table public.commandes (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  site_id uuid not null references public.vendeurs (id) on delete restrict,
  vendeur_id uuid not null references public.vendeurs (id) on delete restrict,
  numero text,
  lien text,
  date_commande date not null,
  montant_total_centimes integer check (montant_total_centimes >= 0),
  frais_livraison_centimes integer check (frais_livraison_centimes >= 0),
  devise text not null default 'EUR' check (devise ~ '^[A-Z]{3}$'),
  date_limite_annoncee date,
  notes text,
  archive_le timestamptz
);

create table public.colis (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  commande_id uuid not null references public.commandes (id) on delete cascade,
  position integer not null default 0,
  transporteur_id uuid references public.transporteurs (id) on delete restrict,
  numero_suivi text,
  code_postal text,
  url_retrait text,
  date_expedition date,
  date_livraison_prevue date,
  date_reception date,
  constraint colis_id_commande unique (id, commande_id)
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  commande_id uuid not null references public.commandes (id) on delete cascade,
  colis_id uuid,
  position integer not null default 0,
  designation text not null check (btrim(designation) <> ''),
  reference text,
  variante text,
  quantite integer not null default 1 check (quantite > 0),
  prix_unitaire_centimes integer check (prix_unitaire_centimes >= 0),
  statut text not null default 'attendu' check (statut in ('attendu', 'recu', 'annule', 'conserve')),
  date_reception date,
  exclu_retractation boolean not null default false,
  constraint articles_id_commande unique (id, commande_id),
  -- Un article ne peut être que dans un colis de sa propre commande.
  constraint articles_colis_meme_commande foreign key (colis_id, commande_id)
    references public.colis (id, commande_id) on delete set null (colis_id),
  constraint articles_date_si_recu
    check ((statut in ('recu', 'conserve')) = (date_reception is not null))
);

create index commandes_proprietaire_date on public.commandes (proprietaire, date_commande desc);
create index commandes_proprietaire_numero on public.commandes (proprietaire, numero);
create index commandes_site on public.commandes (site_id);
create index commandes_vendeur on public.commandes (vendeur_id);
create index colis_commande on public.colis (commande_id);
create index colis_transporteur on public.colis (transporteur_id);
create index colis_proprietaire on public.colis (proprietaire);
create index articles_commande on public.articles (commande_id);
create index articles_colis on public.articles (colis_id, commande_id);
create index articles_proprietaire on public.articles (proprietaire);

create trigger commandes_maj_modifie_le before update on public.commandes
for each row execute function public.maj_modifie_le();
create trigger colis_maj_modifie_le before update on public.colis
for each row execute function public.maj_modifie_le();
create trigger articles_maj_modifie_le before update on public.articles
for each row execute function public.maj_modifie_le();

-- Règles d'accès par ligne : chaque propriétaire ne voit et ne modifie que ses lignes.
alter table public.commandes enable row level security;
alter table public.colis enable row level security;
alter table public.articles enable row level security;

create policy commandes_lecture on public.commandes
  for select to authenticated using ((select auth.uid()) = proprietaire);
create policy commandes_creation on public.commandes
  for insert to authenticated with check ((select auth.uid()) = proprietaire);
create policy commandes_modification on public.commandes
  for update to authenticated
  using ((select auth.uid()) = proprietaire) with check ((select auth.uid()) = proprietaire);
create policy commandes_suppression on public.commandes
  for delete to authenticated using ((select auth.uid()) = proprietaire);

create policy colis_lecture on public.colis
  for select to authenticated using ((select auth.uid()) = proprietaire);
create policy colis_creation on public.colis
  for insert to authenticated with check ((select auth.uid()) = proprietaire);
create policy colis_modification on public.colis
  for update to authenticated
  using ((select auth.uid()) = proprietaire) with check ((select auth.uid()) = proprietaire);
create policy colis_suppression on public.colis
  for delete to authenticated using ((select auth.uid()) = proprietaire);

create policy articles_lecture on public.articles
  for select to authenticated using ((select auth.uid()) = proprietaire);
create policy articles_creation on public.articles
  for insert to authenticated with check ((select auth.uid()) = proprietaire);
create policy articles_modification on public.articles
  for update to authenticated
  using ((select auth.uid()) = proprietaire) with check ((select auth.uid()) = proprietaire);
create policy articles_suppression on public.articles
  for delete to authenticated using ((select auth.uid()) = proprietaire);

revoke all on public.commandes, public.colis, public.articles from anon, authenticated;
grant select, insert, update, delete on public.commandes, public.colis, public.articles to authenticated;

-- Écritures sur plusieurs tables en une requête (H20). security invoker : les règles d'accès s'appliquent.
-- Format : la commande, puis "colis" (chacun avec "cle", et "id" s'il existe déjà) et "articles" (chacun avec "id"
-- s'il existe déjà, et "colis" = la "cle" de son colis). Les lignes absentes du JSON sont supprimées.
create function public.enregistrer_commande(donnees jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := nullif(donnees->>'id', '')::uuid;
  v_colis jsonb;
  v_article jsonb;
  v_rang_colis bigint;
  v_rang bigint;
  v_ligne uuid;
  v_colis_id uuid;
  v_cles jsonb := '{}'::jsonb;
  v_colis_gardes uuid[] := '{}';
  v_articles_gardes uuid[] := '{}';
begin
  if jsonb_array_length(coalesce(donnees->'articles', '[]'::jsonb)) = 0 then
    raise exception 'Une commande a au moins un article.' using errcode = '23514';
  end if;

  if v_id is null then
    insert into public.commandes (site_id, vendeur_id, numero, lien, date_commande, montant_total_centimes,
                                  frais_livraison_centimes, devise, date_limite_annoncee, notes)
    values ((donnees->>'site_id')::uuid, (donnees->>'vendeur_id')::uuid, donnees->>'numero', donnees->>'lien',
            (donnees->>'date_commande')::date, (donnees->>'montant_total_centimes')::integer,
            (donnees->>'frais_livraison_centimes')::integer, coalesce(donnees->>'devise', 'EUR'),
            (donnees->>'date_limite_annoncee')::date, donnees->>'notes')
    returning id into v_id;
  else
    update public.commandes set
      site_id = (donnees->>'site_id')::uuid, vendeur_id = (donnees->>'vendeur_id')::uuid,
      numero = donnees->>'numero', lien = donnees->>'lien', date_commande = (donnees->>'date_commande')::date,
      montant_total_centimes = (donnees->>'montant_total_centimes')::integer,
      frais_livraison_centimes = (donnees->>'frais_livraison_centimes')::integer,
      devise = coalesce(donnees->>'devise', 'EUR'), date_limite_annoncee = (donnees->>'date_limite_annoncee')::date,
      notes = donnees->>'notes'
    where id = v_id;
    if not found then
      raise exception 'Commande introuvable.' using errcode = 'P0002';
    end if;
  end if;

  for v_colis, v_rang_colis in
    select value, ordinality from jsonb_array_elements(coalesce(donnees->'colis', '[]'::jsonb)) with ordinality loop
    v_ligne := nullif(v_colis->>'id', '')::uuid;
    if v_ligne is null then
      insert into public.colis (commande_id, position, transporteur_id, numero_suivi, code_postal, url_retrait,
                                date_expedition, date_livraison_prevue, date_reception)
      values (v_id, v_rang_colis - 1, (v_colis->>'transporteur_id')::uuid, v_colis->>'numero_suivi', v_colis->>'code_postal',
              v_colis->>'url_retrait', (v_colis->>'date_expedition')::date,
              (v_colis->>'date_livraison_prevue')::date, (v_colis->>'date_reception')::date)
      returning id into v_ligne;
    else
      update public.colis set
        position = v_rang_colis - 1, transporteur_id = (v_colis->>'transporteur_id')::uuid, numero_suivi = v_colis->>'numero_suivi',
        code_postal = v_colis->>'code_postal', url_retrait = v_colis->>'url_retrait',
        date_expedition = (v_colis->>'date_expedition')::date,
        date_livraison_prevue = (v_colis->>'date_livraison_prevue')::date,
        date_reception = (v_colis->>'date_reception')::date
      where id = v_ligne and commande_id = v_id;
      if not found then
        raise exception 'Colis introuvable dans cette commande.' using errcode = 'P0002';
      end if;
    end if;
    v_colis_gardes := v_colis_gardes || v_ligne;
    v_cles := v_cles || jsonb_build_object(coalesce(v_colis->>'cle', v_ligne::text), v_ligne);
  end loop;

  for v_article, v_rang in
    select value, ordinality from jsonb_array_elements(donnees->'articles') with ordinality loop
    v_colis_id := null;
    if nullif(v_article->>'colis', '') is not null then
      if not v_cles ? (v_article->>'colis') then
        raise exception 'Article rattaché à un colis inconnu : %.', v_article->>'colis' using errcode = '23503';
      end if;
      v_colis_id := (v_cles->>(v_article->>'colis'))::uuid;
    end if;
    v_ligne := nullif(v_article->>'id', '')::uuid;
    if v_ligne is null then
      insert into public.articles (commande_id, colis_id, position, designation, reference, variante, quantite,
                                   prix_unitaire_centimes, statut, date_reception, exclu_retractation)
      values (v_id, v_colis_id, coalesce((v_article->>'position')::integer, v_rang - 1), v_article->>'designation',
              v_article->>'reference', v_article->>'variante', coalesce((v_article->>'quantite')::integer, 1),
              (v_article->>'prix_unitaire_centimes')::integer, coalesce(v_article->>'statut', 'attendu'),
              (v_article->>'date_reception')::date, coalesce((v_article->>'exclu_retractation')::boolean, false))
      returning id into v_ligne;
    else
      update public.articles set
        colis_id = v_colis_id, position = coalesce((v_article->>'position')::integer, v_rang - 1),
        designation = v_article->>'designation', reference = v_article->>'reference',
        variante = v_article->>'variante', quantite = coalesce((v_article->>'quantite')::integer, 1),
        prix_unitaire_centimes = (v_article->>'prix_unitaire_centimes')::integer,
        statut = coalesce(v_article->>'statut', 'attendu'), date_reception = (v_article->>'date_reception')::date,
        exclu_retractation = coalesce((v_article->>'exclu_retractation')::boolean, false)
      where id = v_ligne and commande_id = v_id;
      if not found then
        raise exception 'Article introuvable dans cette commande.' using errcode = 'P0002';
      end if;
    end if;
    v_articles_gardes := v_articles_gardes || v_ligne;
  end loop;

  delete from public.articles where commande_id = v_id and not (id = any (v_articles_gardes));
  delete from public.colis where commande_id = v_id and not (id = any (v_colis_gardes));
  return v_id;
end;
$$;

-- Coche un colis reçu à une date, et ses articles attendus ou déjà reçus à la même date (correction comprise).
create function public.marquer_colis_recu(colis_id uuid, le date) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.colis c set date_reception = marquer_colis_recu.le where c.id = marquer_colis_recu.colis_id;
  if not found then
    raise exception 'Colis introuvable.' using errcode = 'P0002';
  end if;
  update public.articles a set statut = 'recu', date_reception = marquer_colis_recu.le
  where a.colis_id = marquer_colis_recu.colis_id and a.statut in ('attendu', 'recu');
end;
$$;

revoke all on function public.enregistrer_commande(jsonb), public.marquer_colis_recu(uuid, date)
  from public, anon;
grant execute on function public.enregistrer_commande(jsonb), public.marquer_colis_recu(uuid, date)
  to authenticated;
