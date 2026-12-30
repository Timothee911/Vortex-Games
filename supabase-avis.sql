-- ============================================================
--  Notes et commentaires des jeux (Night Ghost Games)
--  À coller dans Supabase : SQL Editor > New query > Run. On peut le relancer sans risque.
--  Chaque compte peut laisser UN avis par jeu (note de 1 à 5 + commentaire facultatif de 500 caractères).
--  Tout le monde peut lire les avis ; seul l'auteur peut modifier ou supprimer le sien.
--  Pour retirer un avis abusif : Table Editor > reviews > supprimer la ligne.
-- ============================================================

create table if not exists public.reviews (
  id         uuid primary key default gen_random_uuid(),
  game       text not null check (char_length(game) between 1 and 80),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pseudo     text not null default 'Joueur',
  stars      smallint not null check (stars between 1 and 5),
  comment    text check (comment is null or char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (game, user_id)
);
create index if not exists reviews_game_idx on public.reviews (game, created_at desc);

-- Le serveur remplit lui-même l'auteur et le pseudo : personne ne peut écrire au nom de quelqu'un d'autre.
create or replace function public.reviews_fill() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.user_id    := auth.uid();
  new.pseudo     := coalesce((select p.pseudo from public.profiles p where p.id = auth.uid()), 'Joueur');
  new.updated_at := now();
  if tg_op = 'INSERT' then new.created_at := now(); else new.created_at := old.created_at; end if;
  return new;
end $$;
drop trigger if exists reviews_fill on public.reviews;
create trigger reviews_fill before insert or update on public.reviews
  for each row execute function public.reviews_fill();

alter table public.reviews enable row level security;
drop policy if exists "avis : lecture"      on public.reviews;
drop policy if exists "avis : ajout"        on public.reviews;
drop policy if exists "avis : modification" on public.reviews;
drop policy if exists "avis : suppression"  on public.reviews;
create policy "avis : lecture"      on public.reviews for select using (true);
create policy "avis : ajout"        on public.reviews for insert with check (auth.uid() = user_id);
create policy "avis : modification" on public.reviews for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "avis : suppression"  on public.reviews for delete using (auth.uid() = user_id);
grant select on public.reviews to anon, authenticated;
grant insert, update, delete on public.reviews to authenticated;

-- Moyenne et nombre d'avis par jeu (affichés sur les cartes)
create or replace view public.game_ratings as
  select game, round(avg(stars)::numeric, 1) as moyenne, count(*)::int as avis
  from public.reviews group by game;
grant select on public.game_ratings to anon, authenticated;
