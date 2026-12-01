-- Retours et articles retournés (plan, 3.1, 3.2 et 3.5 ; lot 3). Migration additive.
-- L'état d'un retour (à déclarer, à envoyer…) et ses échéances se recalculent à partir de ces faits (H11).

create table public.retours (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  commande_id uuid not null references public.commandes (id) on delete cascade,
  numero_retour text,
  motif text,
  mode_retour text check (mode_retour in ('point_relais', 'bureau_de_poste', 'magasin', 'enlevement')),
  declare_le date,
  envoye_le date,
  email_remboursement_le date,
  remboursement_verifie_le date,
  transporteur_id uuid references public.transporteurs (id) on delete restrict,
  numero_suivi text,
  url_etiquette text,
  date_limite_envoi date,
  montant_attendu_saisi_centimes integer check (montant_attendu_saisi_centimes >= 0),
  montant_annonce_centimes integer check (montant_annonce_centimes >= 0),
  montant_constate_centimes integer check (montant_constate_centimes >= 0),
  notes text,
  archive_le timestamptz,
  constraint retours_id_commande unique (id, commande_id),
  -- Seule règle d'ordre imposée : un retour envoyé a été déclaré. Les autres sont des avertissements (zod).
  constraint retours_envoye_si_declare check (envoye_le is null or declare_le is not null)
);

create table public.retour_articles (
  retour_id uuid not null,
  article_id uuid not null,
  commande_id uuid not null,
  quantite integer not null check (quantite > 0),
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (retour_id, article_id),
  -- Le retour et l'article sont de la même commande.
  constraint retour_articles_retour foreign key (retour_id, commande_id)
    references public.retours (id, commande_id) on delete cascade,
  constraint retour_articles_article foreign key (article_id, commande_id)
    references public.articles (id, commande_id) on delete cascade
);

create index retours_commande on public.retours (commande_id);
create index retours_transporteur on public.retours (transporteur_id);
create index retours_proprietaire on public.retours (proprietaire);
create index retour_articles_article on public.retour_articles (article_id, commande_id);
create index retour_articles_retour on public.retour_articles (retour_id, commande_id);
create index retour_articles_proprietaire on public.retour_articles (proprietaire);

create trigger retours_maj_modifie_le before update on public.retours
for each row execute function public.maj_modifie_le();

-- Un article ne se retourne pas plus de fois qu'il n'a été acheté, tous retours confondus (plan, 3.2).
create function public.verifier_quantite_retournee() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  v_total integer;
  v_achete integer;
begin
  select coalesce(sum(quantite), 0) into v_total from public.retour_articles where article_id = new.article_id;
  select quantite into v_achete from public.articles where id = new.article_id;
  if v_total > v_achete then
    raise exception 'Quantité retournée (%) supérieure à la quantité achetée (%).', v_total, v_achete
      using errcode = '23514';
  end if;
  return null;
end;
$$;

create constraint trigger retour_articles_quantite
after insert or update on public.retour_articles
deferrable initially immediate
for each row execute function public.verifier_quantite_retournee();

alter table public.retours enable row level security;
alter table public.retour_articles enable row level security;

create policy retours_lecture on public.retours
  for select to authenticated using ((select auth.uid()) = proprietaire);
create policy retours_creation on public.retours
  for insert to authenticated with check ((select auth.uid()) = proprietaire);
create policy retours_modification on public.retours
  for update to authenticated
  using ((select auth.uid()) = proprietaire) with check ((select auth.uid()) = proprietaire);
create policy retours_suppression on public.retours
  for delete to authenticated using ((select auth.uid()) = proprietaire);

create policy retour_articles_lecture on public.retour_articles
  for select to authenticated using ((select auth.uid()) = proprietaire);
create policy retour_articles_creation on public.retour_articles
  for insert to authenticated with check ((select auth.uid()) = proprietaire);
create policy retour_articles_modification on public.retour_articles
  for update to authenticated
  using ((select auth.uid()) = proprietaire) with check ((select auth.uid()) = proprietaire);
create policy retour_articles_suppression on public.retour_articles
  for delete to authenticated using ((select auth.uid()) = proprietaire);

revoke all on public.retours, public.retour_articles from anon, authenticated;
grant select, insert, update, delete on public.retours, public.retour_articles to authenticated;
revoke all on function public.verifier_quantite_retournee() from public, anon;

-- Écriture d'un retour et de ses articles en une requête (H20), security invoker : les règles d'accès s'appliquent.
-- Format : les champs du retour, et "articles" : [{ "article_id", "quantite" }]. Les articles absents sont retirés.
create function public.enregistrer_retour(donnees jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := nullif(donnees->>'id', '')::uuid;
  v_commande uuid := (donnees->>'commande_id')::uuid;
  v_article jsonb;
  v_gardes uuid[] := '{}';
begin
  if jsonb_array_length(coalesce(donnees->'articles', '[]'::jsonb)) = 0 then
    raise exception 'Un retour a au moins un article.' using errcode = '23514';
  end if;
  -- La quantité totale se contrôle à la fin : une quantité peut passer d'un article à l'autre.
  set constraints public.retour_articles_quantite deferred;

  if v_id is null then
    insert into public.retours (commande_id) values (v_commande) returning id into v_id;
  end if;
  update public.retours set
    commande_id = v_commande, numero_retour = donnees->>'numero_retour', motif = donnees->>'motif',
    mode_retour = donnees->>'mode_retour', declare_le = (donnees->>'declare_le')::date,
    envoye_le = (donnees->>'envoye_le')::date, email_remboursement_le = (donnees->>'email_remboursement_le')::date,
    remboursement_verifie_le = (donnees->>'remboursement_verifie_le')::date,
    transporteur_id = (donnees->>'transporteur_id')::uuid, numero_suivi = donnees->>'numero_suivi',
    url_etiquette = donnees->>'url_etiquette', date_limite_envoi = (donnees->>'date_limite_envoi')::date,
    montant_attendu_saisi_centimes = (donnees->>'montant_attendu_saisi_centimes')::integer,
    montant_annonce_centimes = (donnees->>'montant_annonce_centimes')::integer,
    montant_constate_centimes = (donnees->>'montant_constate_centimes')::integer, notes = donnees->>'notes'
  where id = v_id;
  if not found then
    raise exception 'Retour introuvable.' using errcode = 'P0002';
  end if;

  for v_article in select value from jsonb_array_elements(donnees->'articles') loop
    insert into public.retour_articles (retour_id, article_id, commande_id, quantite)
    values (v_id, (v_article->>'article_id')::uuid, v_commande, (v_article->>'quantite')::integer)
    on conflict (retour_id, article_id) do update set quantite = excluded.quantite;
    v_gardes := v_gardes || (v_article->>'article_id')::uuid;
  end loop;
  delete from public.retour_articles where retour_id = v_id and not (article_id = any (v_gardes));

  set constraints public.retour_articles_quantite immediate;
  return v_id;
end;
$$;

revoke all on function public.enregistrer_retour(jsonb) from public, anon;
grant execute on function public.enregistrer_retour(jsonb) to authenticated;
