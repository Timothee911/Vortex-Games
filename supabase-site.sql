-- ============================================================
--  Base de données du site Night Ghost Games (Supabase)
--  À coller dans Supabase : SQL Editor > New query > Run. On peut le relancer sans risque.
--  Pour le jeu d'échecs, seule la règle de lecture de « players » change (les comptes bloqués sont cachés).
-- ============================================================

-- 1. Profils : un pseudo par compte
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  pseudo     text check (pseudo is null or char_length(pseudo) between 2 and 24),
  created_at timestamptz not null default now()
);

-- 2. Favoris : les jeux que chaque compte a mis en cœur
create table if not exists public.favorites (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  game       text not null check (char_length(game) between 1 and 80),
  created_at timestamptz not null default now(),
  primary key (user_id, game)
);

-- 3. Sécurité : chacun ne voit et ne modifie QUE ses propres lignes
alter table public.profiles  enable row level security;
alter table public.favorites enable row level security;

drop policy if exists "profil : lecture"       on public.profiles;
drop policy if exists "profil : création"      on public.profiles;
drop policy if exists "profil : modification"  on public.profiles;
create policy "profil : lecture"      on public.profiles for select using (auth.uid() = id);
create policy "profil : création"     on public.profiles for insert with check (auth.uid() = id);
create policy "profil : modification" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "favoris : lecture"      on public.favorites;
drop policy if exists "favoris : ajout"        on public.favorites;
drop policy if exists "favoris : suppression"  on public.favorites;
create policy "favoris : lecture"     on public.favorites for select using (auth.uid() = user_id);
create policy "favoris : ajout"       on public.favorites for insert with check (auth.uid() = user_id);
create policy "favoris : suppression" on public.favorites for delete using (auth.uid() = user_id);

grant select, insert, update on public.profiles  to authenticated;
grant select, insert, delete on public.favorites to authenticated;

-- 4. Statistiques publiques (aucune donnée personnelle) pour l'admin du site
create or replace function public.site_stats()
returns json
language sql
security definer
set search_path = public
as $$
  select json_build_object(
    'comptes', (select count(*) from public.profiles),
    'favoris', coalesce((select json_object_agg(game, n) from (select game, count(*) n from public.favorites group by game) t), '{}'::json)
  );
$$;
revoke all on function public.site_stats() from public;
grant execute on function public.site_stats() to anon, authenticated;

-- 5. Sauvegardes en ligne : la progression de chaque jeu, par compte
create table if not exists public.saves (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  game       text not null check (char_length(game) between 1 and 80),
  data       jsonb not null default '{}'::jsonb check (pg_column_size(data) < 1000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, game)
);
alter table public.saves enable row level security;
drop policy if exists "sauvegardes : lecture"      on public.saves;
drop policy if exists "sauvegardes : ajout"        on public.saves;
drop policy if exists "sauvegardes : modification" on public.saves;
create policy "sauvegardes : lecture"      on public.saves for select using (auth.uid() = user_id);
create policy "sauvegardes : ajout"        on public.saves for insert with check (auth.uid() = user_id);
create policy "sauvegardes : modification" on public.saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update on public.saves to authenticated;

-- 6. Photos de profil : dossier « avatars » (public en lecture), chacun n'écrit que dans SON dossier
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 524288, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "avatars : lecture"      on storage.objects;
drop policy if exists "avatars : envoi"        on storage.objects;
drop policy if exists "avatars : remplacement" on storage.objects;
drop policy if exists "avatars : suppression"  on storage.objects;
create policy "avatars : lecture"      on storage.objects for select to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars : envoi"        on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars : remplacement" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars : suppression"  on storage.objects for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- 7. Comptes bloqués (modération) : un compte bloqué ne peut plus jouer et disparaît des classements
create table if not exists public.bans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reason  text,
  at      timestamptz not null default now()
);
alter table public.bans enable row level security;
revoke all on public.bans from public, anon, authenticated;
create or replace function public.is_banned(u uuid) returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.bans where user_id = u) $$;
grant execute on function public.is_banned(uuid) to anon, authenticated;

-- Classement des échecs : les comptes bloqués n'y apparaissent plus
do $$ begin
  if to_regclass('public.players') is not null then
    drop policy if exists "lecture publique" on public.players;
    create policy "lecture publique" on public.players for select using (not public.is_banned(id));
  end if;
end $$;

-- ============================================================
-- 8. GALACTIC CASINO : c'est le SERVEUR qui tient la banque
--    Le hasard (cartes, dés, roue…), les gains, l'XP, les niveaux, les succès et les défis
--    sont calculés ici. Le jeu ne fait qu'afficher le résultat : modifier le jeu ne sert à rien.
-- ============================================================
create extension if not exists pgcrypto with schema extensions;

create or replace function public.try_jsonb(t text) returns jsonb language plpgsql immutable as $$
begin return t::jsonb; exception when others then return null; end $$;
create or replace function public.try_num(t text) returns numeric language plpgsql immutable as $$
begin return t::numeric; exception when others then return null; end $$;

create table if not exists public.gc_wallet (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  bal        numeric(16,2) not null default 1000,
  xp         numeric(16,2) not null default 0,
  lvl        int not null default 1,
  rounds     int not null default 0,
  wins       int not null default 0,
  streak     int not null default 0,
  best_win   numeric(16,2) not null default 0,
  best_mult  numeric(12,2) not null default 0,
  wagered    numeric(18,2) not null default 0,
  paid       numeric(18,2) not null default 0,
  ach        text[] not null default '{}',
  played     text[] not null default '{}',
  own        text[] not null default array['th-base','b-none','sh-base','fx-none','fx-spark','snd-classic'],
  daily_at   timestamptz,
  q_day      date,
  q_idx      int[] not null default '{}',
  q_p        numeric[] not null default '{0,0,0}',
  q_done     int[] not null default '{0,0,0}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.gc_wallet enable row level security;
revoke all on public.gc_wallet from public, anon, authenticated;

create table if not exists public.gc_rounds (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  game       text not null,
  bet        numeric(16,2) not null,
  secret     jsonb not null default '{}',
  state      jsonb not null default '{}',
  status     text not null default 'open',
  mult       numeric,
  pay        numeric(16,2),
  created_at timestamptz not null default clock_timestamp(),
  ended_at   timestamptz
);
create index if not exists gc_rounds_user on public.gc_rounds (user_id, created_at desc);
create index if not exists gc_rounds_open on public.gc_rounds (user_id) where status = 'open';
alter table public.gc_rounds enable row level security;
revoke all on public.gc_rounds from public, anon, authenticated;

-- ---------- Règles du jeu (les mêmes que dans le jeu) ----------
create or replace function public.gc__names() returns jsonb language sql immutable as $$ select '{"crash":"Crash","mines":"Mines","canyon":"Canyon","coin":"Pile ou face","dice":"Dés","plinko":"Plinko","wheel":"Roue","hilo":"Hi-Lo","slots":"Machine à sous","keno":"Keno","tower":"Tour","bj":"Blackjack","roul":"Roulette","race":"Course"}'::jsonb $$;
create or replace function public.gc__ach() returns jsonb language sql immutable as $$ select '{"first":{"r":20},"streak5":{"r":100},"x10":{"r":100},"x100":{"r":300,"item":"b-diamond"},"crash5":{"r":80},"mines":{"r":80},"canyon":{"r":120,"item":"sh-specter"},"tower":{"r":150},"towerx":{"r":500,"item":"b-trophy"},"hilo5":{"r":80},"jackpot":{"r":300,"item":"th-aurora"},"keno":{"r":300},"bj":{"r":60},"plein":{"r":150},"race":{"r":150},"rounds100":{"r":150},"all":{"r":200,"item":"b-star"},"rich":{"r":0},"lvl10":{"r":0,"item":"fx-nova"}}'::jsonb $$;
-- prix de la boutique (les objets rares ne s'achètent pas : ils viennent des succès)
create or replace function public.gc__shop() returns jsonb language sql immutable as $$ select '{"th-violet":300,"th-gold":800,"b-rocket":150,"b-crown":500,"b-dragon":1000,"sh-comet":250,"sh-phoenix":600,"th-neon":400,"th-retro":600,"fx-confetti":200,"fx-stars":350,"fx-fireworks":600,"snd-arcade":200,"snd-crystal":400,"boost":1500}'::jsonb $$;
create or replace function public.gc__items() returns text[] language sql immutable as $$ select array['th-base','th-violet','th-gold','b-none','b-rocket','b-crown','b-dragon','sh-base','sh-comet','sh-phoenix','th-neon','th-retro','th-aurora','b-star','b-diamond','b-trophy','sh-specter','fx-none','fx-spark','fx-confetti','fx-stars','fx-fireworks','fx-nova','snd-classic','snd-arcade','snd-crystal','boost'] $$;
create or replace function public.gc__quests() returns jsonb language sql immutable as $$ select '[{"k":"play","g":"","n":15,"d":"Joue 15 manches","r":60},{"k":"win","g":"","n":6,"d":"Gagne 6 manches","r":80},{"k":"wager","n":300,"d":"Mise 300 crédits au total","r":70},{"k":"mult","g":"","m":5,"d":"Gagne 5 fois ta mise, sur n''importe quel jeu","r":120},{"k":"mult","g":"Crash","m":3,"d":"Encaisse à 3x ou plus au Crash","r":100},{"k":"play","g":"Plinko","n":10,"d":"Lâche 10 billes au Plinko","r":60},{"k":"win","g":"Hi-Lo","n":3,"d":"Gagne 3 parties de Hi-Lo","r":90},{"k":"win","g":"Blackjack","n":3,"d":"Gagne 3 mains de Blackjack","r":90},{"k":"mult","g":"Tour","m":3,"d":"Encaisse à 3x ou plus à la Tour","r":100},{"k":"play","g":"Roulette","n":8,"d":"Joue 8 tours de roulette","r":60},{"k":"win","g":"Course","n":2,"d":"Gagne 2 courses de vaisseaux","r":100},{"k":"play","g":"Machine à sous","n":15,"d":"Lance 15 fois la machine à sous","r":60},{"k":"win","g":"Mines","n":3,"d":"Encaisse 3 fois aux Mines","r":80},{"k":"play","g":"Keno","n":8,"d":"Fais 8 tirages de Keno","r":60},{"k":"win","g":"Dés","n":5,"d":"Gagne 5 lancers de dés","r":70}]'::jsonb $$;

-- Hasard du serveur (générateur cryptographique) : un nombre entre 0 et 1
create or replace function public.gc__rnd() returns float8 language sql volatile set search_path = public, extensions as $$
  select ('x' || encode(extensions.gen_random_bytes(7), 'hex'))::bit(56)::bigint / 72057594037927936.0::float8 $$;
create or replace function public.gc__int(n int) returns int language sql volatile as $$ select least(n - 1, floor(public.gc__rnd() * n)::int) $$;
create or replace function public.gc__card() returns jsonb language sql volatile as $$ select jsonb_build_object('r', 1 + public.gc__int(13), 's', public.gc__int(4)) $$;
create or replace function public.gc__bjval(h jsonb) returns int language plpgsql immutable as $$
declare t int := 0; a int := 0; c jsonb; r int;
begin
  for c in select * from jsonb_array_elements(h) loop
    r := (c->>'r')::int; t := t + case when r = 1 then 11 else least(10, r) end; if r = 1 then a := a + 1; end if;
  end loop;
  while t > 21 and a > 0 loop t := t - 10; a := a - 1; end loop;
  return t;
end $$;

-- Qui joue ? (connecté, et pas bloqué)
create or replace function public.gc__me() returns uuid language plpgsql stable as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'connexion requise'; end if;
  if public.is_banned(u) then raise exception 'compte bloqué par l''administrateur'; end if;
  return u;
end $$;

-- Portefeuille du joueur (créé à la première partie ; la progression d'avant est reprise, plafonnée)
create or replace function public.gc__wallet(u uuid) returns public.gc_wallet language plpgsql as $$
declare w public.gc_wallet; s jsonb; prog jsonb; shop jsonb;
begin
  select * into w from public.gc_wallet where user_id = u for update;
  if found then return w; end if;
  insert into public.gc_wallet (user_id) values (u) on conflict (user_id) do nothing;
  select data into s from public.saves where user_id = u and game = 'galactic-casino';
  if s is not null then
    prog := public.try_jsonb(s->>'gc_prog'); shop := public.try_jsonb(s->>'gc_shop');
    update public.gc_wallet set
      bal    = round(least(greatest(coalesce(public.try_num(s->>'gc_bal'), 1000), 0), 5000), 2),
      lvl    = least(greatest(coalesce(public.try_num(prog->>'lvl'), 1), 1), 10)::int,
      ach    = coalesce((select array_agg(distinct x) from jsonb_array_elements_text(case when jsonb_typeof(prog->'ach') = 'array' then prog->'ach' else '[]' end) x where public.gc__ach() ? x), '{}'),
      played = coalesce((select array_agg(distinct x) from jsonb_array_elements_text(case when jsonb_typeof(prog->'played') = 'array' then prog->'played' else '[]' end) x
                         where x in (select value from jsonb_each_text(public.gc__names()))), '{}'),
      own    = coalesce((select array_agg(distinct x) from (select unnest(own) x union select jsonb_array_elements_text(case when jsonb_typeof(shop->'own') = 'array' then shop->'own' else '[]' end)) t
                         where x = any(public.gc__items())), own)
    where user_id = u;
  end if;
  select * into w from public.gc_wallet where user_id = u for update;
  return w;
end $$;

create or replace function public.gc__boost(u uuid) returns numeric language sql stable as $$
  select case when 'boost' = any(own) then 1.05 else 1 end from public.gc_wallet where user_id = u $$;

-- Défis du jour (3 tirés au hasard chaque jour, heure de Paris)
create or replace function public.gc__qday(u uuid) returns void language plpgsql as $$
declare today date := (now() at time zone 'Europe/Paris')::date; idx int[];
begin
  if exists (select 1 from public.gc_wallet where user_id = u and q_day = today) then return; end if;
  select array_agg(i order by o) into idx from (select i, public.gc__rnd() o from generate_series(0, 14) i order by o limit 3) t;
  update public.gc_wallet set q_day = today, q_idx = idx, q_p = '{0,0,0}', q_done = '{0,0,0}' where user_id = u;
end $$;

create or replace function public.gc__pub(u uuid) returns jsonb language plpgsql as $$
declare w public.gc_wallet;
begin
  perform public.gc__qday(u);
  select * into w from public.gc_wallet where user_id = u;
  return jsonb_build_object('bal', w.bal, 'xp', w.xp, 'lvl', w.lvl, 'rounds', w.rounds, 'streak', w.streak,
    'bestWin', w.best_win, 'bestMult', w.best_mult, 'ach', to_jsonb(w.ach), 'played', to_jsonb(w.played), 'own', to_jsonb(w.own),
    'daily', coalesce(floor(extract(epoch from w.daily_at) * 1000), 0), 'now', floor(extract(epoch from clock_timestamp()) * 1000),
    'q', jsonb_build_object('idx', to_jsonb(w.q_idx), 'p', to_jsonb(w.q_p), 'done', to_jsonb(w.q_done)));
end $$;

create or replace function public.gc__unlock(u uuid, p_id text, ev jsonb) returns jsonb language plpgsql as $$
declare d jsonb := public.gc__ach() -> p_id; it text; r numeric;
begin
  if d is null or exists (select 1 from public.gc_wallet where user_id = u and p_id = any(ach)) then return ev; end if;
  r := coalesce((d->>'r')::numeric, 0); it := d->>'item';
  update public.gc_wallet set ach = array_append(ach, p_id), bal = bal + r,
    own = case when it is not null and not (it = any(own)) then array_append(own, it) else own end
  where user_id = u;
  return ev || jsonb_build_array(jsonb_build_object('t', 'ach', 'id', p_id, 'r', r, 'item', it));
end $$;

-- Fin de manche : records, succès, XP, niveaux, défis (comme dans le jeu, mais calculé ici)
create or replace function public.gc__settle(u uuid, g text, bet numeric, pay numeric, extra text[]) returns jsonb language plpgsql as $$
declare w public.gc_wallet; nm text := public.gc__names() ->> g; m numeric; win boolean := pay > bet; ev jsonb := '[]'; a text;
        q jsonb; i int; goal numeric; need numeric;
begin
  m := case when bet > 0 then round(pay / bet, 2) else 0 end;
  update public.gc_wallet set rounds = rounds + 1, streak = case when win then streak + 1 else 0 end, wins = wins + win::int,
    played = case when nm = any(played) then played else array_append(played, nm) end,
    best_mult = greatest(best_mult, least(m, 9999999999)), best_win = greatest(best_win, round(pay - bet, 2)),
    wagered = wagered + bet, paid = paid + pay, updated_at = now()
  where user_id = u returning * into w;
  ev := public.gc__unlock(u, 'first', ev);
  if w.streak >= 5 then ev := public.gc__unlock(u, 'streak5', ev); end if;
  if m >= 10 then ev := public.gc__unlock(u, 'x10', ev); end if;
  if m >= 100 then ev := public.gc__unlock(u, 'x100', ev); end if;
  if w.rounds >= 100 then ev := public.gc__unlock(u, 'rounds100', ev); end if;
  if (select count(*) from jsonb_each_text(public.gc__names()) n where n.value = any(w.played)) = 14 then ev := public.gc__unlock(u, 'all', ev); end if;
  foreach a in array coalesce(extra, '{}') loop ev := public.gc__unlock(u, a, ev); end loop;
  -- XP : 1 crédit misé = 1 XP ; chaque niveau rapporte 25 × niveau crédits
  update public.gc_wallet set xp = xp + bet where user_id = u returning * into w;
  loop
    need := round(120 * power(w.lvl, 1.5));
    exit when w.xp < need;
    update public.gc_wallet set xp = xp - need, lvl = lvl + 1, bal = bal + 25 * (lvl + 1) where user_id = u returning * into w;
    ev := ev || jsonb_build_array(jsonb_build_object('t', 'lvl', 'lvl', w.lvl, 'r', 25 * w.lvl));
    if w.lvl >= 10 then ev := public.gc__unlock(u, 'lvl10', ev); end if;
  end loop;
  -- Défis du jour
  perform public.gc__qday(u);
  select * into w from public.gc_wallet where user_id = u;
  for i in 1 .. coalesce(array_length(w.q_idx, 1), 0) loop
    continue when w.q_done[i] = 1;
    q := public.gc__quests() -> w.q_idx[i];
    continue when coalesce(q->>'g', '') <> '' and q->>'g' <> nm and q->>'k' <> 'wager';
    if q->>'k' = 'play' then w.q_p[i] := w.q_p[i] + 1;
    elsif q->>'k' = 'win' and win then w.q_p[i] := w.q_p[i] + 1;
    elsif q->>'k' = 'wager' then w.q_p[i] := w.q_p[i] + bet;
    elsif q->>'k' = 'mult' and bet > 0 and pay / bet >= (q->>'m')::numeric then w.q_p[i] := 1;
    end if;
    goal := case when q->>'k' = 'mult' then 1 else (q->>'n')::numeric end;
    if w.q_p[i] >= goal then
      w.q_done[i] := 1; w.bal := w.bal + (q->>'r')::numeric;
      ev := ev || jsonb_build_array(jsonb_build_object('t', 'quest', 'd', q->>'d', 'r', (q->>'r')::numeric));
    end if;
  end loop;
  update public.gc_wallet set q_p = w.q_p, q_done = w.q_done, bal = w.bal where user_id = u returning * into w;
  if w.bal >= 10000 then ev := public.gc__unlock(u, 'rich', ev); end if;
  return ev;
end $$;

-- Termine une manche : paie le gain puis compte la manche
create or replace function public.gc__finish(rid uuid, u uuid, p_pay numeric, extra text[]) returns jsonb language plpgsql as $$
declare r public.gc_rounds;
begin
  update public.gc_rounds set status = case when p_pay > bet then 'won' when p_pay > 0 then 'push' else 'lost' end,
    pay = p_pay, mult = case when bet > 0 then p_pay / bet end, ended_at = clock_timestamp()
  where id = rid and status = 'open' returning * into r;
  if not found then raise exception 'manche déjà terminée'; end if;
  update public.gc_wallet set bal = bal + p_pay where user_id = u;
  return public.gc__settle(u, r.game, r.bet, p_pay, extra);
end $$;

-- Manches laissées en plan (page fermée, rechargée…) : perdues, sauf l'encaissement automatique du Crash
create or replace function public.gc__close_open(u uuid, older interval default interval '0') returns void language plpgsql as $$
declare r public.gc_rounds; au numeric; cp numeric; p numeric;
begin
  for r in select * from public.gc_rounds where user_id = u and status = 'open' and created_at <= clock_timestamp() - older for update loop
    p := 0;
    if r.game = 'crash' then
      au := (r.secret->>'auto')::numeric; cp := (r.secret->>'cp')::numeric;
      if au > 1 and au < cp then p := round(r.bet * au * public.gc__boost(u), 2); end if;
    end if;
    perform public.gc__finish(r.id, u, p, case when p > 0 and au >= 5 then array['crash5'] else '{}' end);
  end loop;
  if public.gc__rnd() < 0.02 then delete from public.gc_rounds where status <> 'open' and ended_at < now() - interval '45 days'; end if;
end $$;

-- Mise : vérifiée et retirée du solde par le serveur
create or replace function public.gc__take(u uuid, bet numeric, total numeric) returns void language plpgsql as $$
declare b numeric;
begin
  if bet is null or bet < 10 then raise exception 'mise minimum : 10'; end if;
  if bet <> round(bet, 2) or total > 1e12 then raise exception 'mise invalide'; end if;
  if (select count(*) from public.gc_rounds where user_id = u and created_at > clock_timestamp() - interval '1 minute') >= 240 then raise exception 'trop rapide : attends un peu'; end if;
  select bal into b from public.gc_wallet where user_id = u;
  if total > b then raise exception 'solde insuffisant'; end if;
  update public.gc_wallet set bal = bal - total where user_id = u;
end $$;

do $$ declare f text; begin
  foreach f in array array['gc__names()','gc__ach()','gc__shop()','gc__items()','gc__quests()','gc__rnd()','gc__int(int)','gc__card()','gc__bjval(jsonb)','gc__me()',
    'gc__wallet(uuid)','gc__boost(uuid)','gc__qday(uuid)','gc__pub(uuid)','gc__unlock(uuid,text,jsonb)','gc__settle(uuid,text,numeric,numeric,text[])',
    'gc__finish(uuid,uuid,numeric,text[])','gc__close_open(uuid,interval)','gc__take(uuid,numeric,numeric)','try_jsonb(text)','try_num(text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
end $$;

-- ---------- Ce que le jeu peut appeler ----------
-- État du joueur (solde, niveau, succès, défis…)
create or replace function public.gc_state() returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := public.gc__me();
begin
  perform public.gc__wallet(u);
  perform public.gc__close_open(u, interval '15 minutes');
  return jsonb_build_object('w', public.gc__pub(u));
end $$;

-- Jeux en un coup : pile ou face, dés, plinko, roue, machine à sous, keno, roulette, course
create or replace function public.gc_play(p_game text, p_bet numeric, p_params jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := public.gc__me(); bet numeric := round(coalesce(p_bet, 0), 2); tot numeric; res jsonb; mult numeric := 0; pay numeric := 0;
        boost numeric; extra text[] := '{}'; ev jsonb; k text; x int; i int; n int; d int; path int[] := '{}'; reels text[] := '{}';
        picks int[]; draw int[]; hits int; sels text[]; num int; ret numeric := 0; wn int; u2 float8; prob float8[] := array[.34,.26,.19,.13,.08];
begin
  perform public.gc__wallet(u);
  perform public.gc__close_open(u);
  tot := bet;
  if p_game = 'roul' then
    select array_agg(distinct s) into sels from jsonb_array_elements_text(case when jsonb_typeof(p_params->'sels') = 'array' then p_params->'sels' else '[]' end) s
     where s ~ '^n([0-9]|[12][0-9]|3[0-6])$' or s in ('red','black','even','odd','low','high','d1','d2','d3');
    if sels is null then raise exception 'choisis au moins une case'; end if;
    tot := bet * array_length(sels, 1);
  end if;
  perform public.gc__take(u, bet, tot);
  boost := public.gc__boost(u);
  if p_game = 'coin' then
    if coalesce(p_params->>'side', '') not in ('Pile', 'Face') then raise exception 'choix invalide'; end if;
    k := case when public.gc__rnd() < .5 then 'Pile' else 'Face' end;
    mult := case when k = p_params->>'side' then 2 * 0.97 else 0 end; res := jsonb_build_object('r', k);
  elsif p_game = 'dice' then
    x := public.try_num(p_params->>'x')::int;
    if x is null or x < 2 or x > 95 then raise exception 'réglage invalide'; end if;
    n := 1 + public.gc__int(100);
    mult := case when n < x then 0.97 * 100 / (x - 1) else 0 end; res := jsonb_build_object('roll', n);
  elsif p_game = 'plinko' then
    x := public.try_num(p_params->>'risk')::int; if x is null or x not between 0 and 2 then raise exception 'réglage invalide'; end if;
    n := 0; for i in 1..8 loop d := (public.gc__rnd() < .5)::int; path := path || d; n := n + d; end loop;
    mult := ('[[5.49,2.06,1.08,0.98,0.49,0.98,1.08,2.06,5.49],[12.75,2.94,1.27,0.69,0.39,0.69,1.27,2.94,12.75],[28.4,3.92,1.47,0.29,0.2,0.29,1.47,3.92,28.4]]'::jsonb -> x ->> n)::numeric;
    res := jsonb_build_object('path', to_jsonb(path));
  elsif p_game = 'wheel' then
    x := public.try_num(p_params->>'risk')::int; if x is null or x not between 0 and 2 then raise exception 'réglage invalide'; end if;
    i := public.gc__int(20);
    mult := ('[[2,0,1,2,0,1,2,1,0,1.5,1,0,1.5,1,0,1.5,1.5,1.5,0,1.5],[0,4,0,1.5,0,3,0,1.5,0,2,0,1.5,0,2,0,1.5,0,1.5,0,1.5],[0,0,10,0,0,0,0,2,0,0,0,0,5,0,0,0,0,3,0,0]]'::jsonb -> x ->> i)::numeric * 0.97;
    res := jsonb_build_object('i', i);
  elsif p_game = 'slots' then
    for i in 1..3 loop
      n := public.gc__int(24);   -- poids : cerise 8, citron 6, cloche 4, étoile 3, diamant 2, sept 1
      reels := reels || case when n < 8 then 'c' when n < 14 then 'l' when n < 18 then 'b' when n < 21 then 's' when n < 23 then 'd' else '7' end;
    end loop;
    if reels[1] = reels[2] and reels[2] = reels[3] then
      mult := ('{"c":6,"l":10,"b":24,"s":50,"d":110,"7":400}'::jsonb ->> reels[1])::numeric;
      if reels[1] = '7' then extra := array['jackpot']; end if;
    elsif (select count(*) from unnest(reels) z where z = 'c') = 2 then mult := 1.3;
    end if;
    res := jsonb_build_object('reels', to_jsonb(reels));
  elsif p_game = 'keno' then
    select array_agg(distinct v::int) into picks from jsonb_array_elements_text(case when jsonb_typeof(p_params->'picks') = 'array' then p_params->'picks' else '[]' end) v where v ~ '^\d{1,2}$' and v::int between 0 and 19;
    n := coalesce(array_length(picks, 1), 0); if n < 1 or n > 5 then raise exception 'choisis de 1 à 5 numéros'; end if;
    select array_agg(zv order by o) into draw from (select g zv, public.gc__rnd() o from generate_series(0, 19) g order by o limit 8) t;
    select count(*) into hits from unnest(draw) z where z = any(picks);
    mult := ('[[0,2.42,0,0,0,0],[0,0,6.58,0,0,0],[0,0,1.65,9.87,0,0],[0,0,0,3.5,33.57,0],[0,0,0,1.36,5.97,89.52]]'::jsonb -> (n - 1) ->> hits)::numeric;
    if n = 5 and hits = 5 then extra := array['keno']; end if;
    res := jsonb_build_object('draw', to_jsonb(draw));
  elsif p_game = 'roul' then
    num := public.gc__int(37);
    foreach k in array sels loop
      ret := ret + bet * case
        when k ~ '^n' then case when substr(k, 2)::int = num then 36 else 0 end
        when num = 0 then 0
        when k = 'red' then case when num = any(array[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]) then 2 else 0 end
        when k = 'black' then case when num = any(array[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]) then 0 else 2 end
        when k = 'even' then case when num % 2 = 0 then 2 else 0 end
        when k = 'odd' then case when num % 2 = 1 then 2 else 0 end
        when k = 'low' then case when num <= 18 then 2 else 0 end
        when k = 'high' then case when num >= 19 then 2 else 0 end
        when k = 'd1' then case when num <= 12 then 3 else 0 end
        when k = 'd2' then case when num between 13 and 24 then 3 else 0 end
        when k = 'd3' then case when num >= 25 then 3 else 0 end else 0 end;
      if k = 'n' || num then extra := array['plein']; end if;
    end loop;
    pay := case when ret > 0 then round(ret * boost, 2) else 0 end;
    res := jsonb_build_object('n', num);
  elsif p_game = 'race' then
    x := public.try_num(p_params->>'pick')::int; if x is null or x not between 0 and 4 then raise exception 'choix invalide'; end if;
    u2 := public.gc__rnd(); wn := 0;
    while wn < 4 loop u2 := u2 - prob[wn + 1]; exit when u2 < 0; wn := wn + 1; end loop;
    mult := case when wn = x then (array[2.85,3.73,5.1,7.46,12.12])[wn + 1] else 0 end;
    if wn = x and wn = 4 then extra := array['race']; end if;
    res := jsonb_build_object('w', wn);
  else
    raise exception 'jeu inconnu';
  end if;
  if p_game <> 'roul' then pay := case when mult > 0 then round(bet * mult * boost, 2) else 0 end; end if;
  insert into public.gc_rounds (user_id, game, bet, secret, state, status, mult, pay, ended_at)
  values (u, p_game, tot, p_params, res, case when pay > tot then 'won' when pay > 0 then 'push' else 'lost' end, pay / tot, pay, clock_timestamp());
  update public.gc_wallet set bal = bal + pay where user_id = u;
  ev := public.gc__settle(u, p_game, tot, pay, extra);
  return jsonb_build_object('res', res, 'mult', mult, 'pay', pay, 'bet', tot, 'w', public.gc__pub(u), 'ev', ev);
end $$;

-- Jeux en plusieurs étapes : crash, mines, tour, hi-lo, blackjack, canyon
create or replace function public.gc_start(p_game text, p_bet numeric, p_params jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := public.gc__me(); bet numeric := round(coalesce(p_bet, 0), 2); secret jsonb := '{}'; st jsonb := '{}'; pub jsonb := '{}';
        rid uuid; x numeric; n int; nn int; f int; tw jsonb; traps jsonb := '[]'; p jsonb; d jsonb; ev jsonb := '[]';
begin
  perform public.gc__wallet(u);
  perform public.gc__close_open(u);
  if p_game = 'crash' then
    x := coalesce(public.try_num(p_params->>'auto'), 0); if x <= 1 then x := 0; end if;
    secret := jsonb_build_object('auto', least(round(x, 2), 100), 'cp', least(100, greatest(1, floor(0.97 * 100 / (1 - public.gc__rnd())) / 100)));
  elsif p_game = 'mines' then
    nn := public.try_num(p_params->>'N')::int; n := public.try_num(p_params->>'n')::int;
    if nn not in (16, 25) or n is null or n < 1 or n > (case when nn = 25 then 20 else 10 end) then raise exception 'réglage invalide'; end if;
    secret := jsonb_build_object('N', nn, 'n', n, 'mines', (select jsonb_agg(i) from (select g i from generate_series(0, nn - 1) g order by public.gc__rnd() limit n) t));
    st := jsonb_build_object('picked', '[]'::jsonb);
  elsif p_game = 'tower' then
    n := public.try_num(p_params->>'diff')::int; if n is null or n not between 0 and 3 then raise exception 'réglage invalide'; end if;
    tw := ('[{"n":4,"t":1},{"n":3,"t":1},{"n":2,"t":1},{"n":3,"t":2}]'::jsonb) -> n;
    for f in 0..7 loop
      traps := traps || jsonb_build_array((select jsonb_agg(i) from (select g i from generate_series(0, (tw->>'n')::int - 1) g order by public.gc__rnd() limit (tw->>'t')::int) t));
    end loop;
    secret := jsonb_build_object('diff', n, 'n', (tw->>'n')::int, 't', (tw->>'t')::int, 'traps', traps); st := jsonb_build_object('floor', 0);
  elsif p_game = 'hilo' then
    st := jsonb_build_object('cur', public.gc__card(), 'mult', 1, 'wins', 0); pub := jsonb_build_object('card', st->'cur');
  elsif p_game = 'bj' then
    p := jsonb_build_array(public.gc__card(), public.gc__card()); d := jsonb_build_array(public.gc__card(), public.gc__card());
    st := jsonb_build_object('p', p, 'd', d, 'nat', public.gc__bjval(p) = 21); pub := jsonb_build_object('p', p, 'd', jsonb_build_array(d->0));
  elsif p_game = 'canyon' then
    null;
  else
    raise exception 'jeu inconnu';
  end if;
  perform public.gc__take(u, bet, bet);
  insert into public.gc_rounds (user_id, game, bet, secret, state) values (u, p_game, bet, secret, st) returning id into rid;
  -- Blackjack servi d'entrée (21 pour toi ou pour le donneur) : la main se termine tout de suite
  if p_game = 'bj' and (public.gc__bjval(p) = 21 or public.gc__bjval(d) = 21) then
    return public.gc_act(rid, 'stand', '{}') || jsonb_build_object('round', rid);
  end if;
  return jsonb_build_object('round', rid, 'pub', pub, 'w', public.gc__pub(u));
end $$;

create or replace function public.gc_act(p_round uuid, p_action text, p_arg jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := public.gc__me(); r public.gc_rounds; s jsonb; st jsonb; el float8; cur float8; cp numeric; au numeric; m numeric; pay numeric := 0;
        boost numeric; ev jsonb := '[]'; i int; k int; nn int; n int; x float8; card jsonb; old jsonb; dd int; pr float8; win boolean;
        p jsonb; d jsonb; pv int; dv int; nat boolean; dn boolean; bm numeric; lbl text; orbs int; sc numeric; extra text[] := '{}';
begin
  perform public.gc__wallet(u);
  select * into r from public.gc_rounds where id = p_round and user_id = u for update;
  if not found then raise exception 'manche introuvable'; end if;
  if r.status <> 'open' then
    return jsonb_build_object('done', true, 'status', r.status, 'pay', r.pay, 'res', r.state || jsonb_build_object('cp', r.secret->'cp', 'mines', r.secret->'mines'), 'w', public.gc__pub(u));
  end if;
  s := r.secret; st := r.state; boost := public.gc__boost(u);
  el := extract(epoch from clock_timestamp() - r.created_at);

  if r.game = 'crash' then
    cp := (s->>'cp')::numeric; au := (s->>'auto')::numeric; cur := exp(0.1 * el);
    if cur >= cp then   -- la fusée a déjà explosé (l'encaissement automatique compte quand même)
      if au > 1 and au < cp then pay := round(r.bet * au * boost, 2); end if;
      ev := public.gc__finish(r.id, u, pay, case when pay > 0 and au >= 5 then array['crash5'] else '{}' end);
      return jsonb_build_object('crashed', true, 'cp', cp, 'cashed', case when pay > 0 then au else 0 end, 'pay', pay, 'w', public.gc__pub(u), 'ev', ev);
    end if;
    if p_action = 'peek' then return jsonb_build_object('crashed', false); end if;
    if p_action <> 'cash' then raise exception 'action inconnue'; end if;
    m := least(coalesce(public.try_num(p_arg->>'m'), 0), floor(cur * 100) / 100);   -- jamais plus que la cote réelle du serveur
    if au > 1 and au <= m then m := au; end if;
    m := greatest(1, round(m, 2));
    pay := round(r.bet * m * boost, 2);
    ev := public.gc__finish(r.id, u, pay, case when m >= 5 then array['crash5'] else '{}' end);
    return jsonb_build_object('crashed', false, 'cashed', m, 'cp', cp, 'pay', pay, 'w', public.gc__pub(u), 'ev', ev);

  elsif r.game = 'mines' then
    nn := (s->>'N')::int; n := (s->>'n')::int; k := jsonb_array_length(st->'picked');
    if p_action = 'pick' then
      i := public.try_num(p_arg->>'i')::int;
      if i is null or i < 0 or i >= nn or st->'picked' @> to_jsonb(i) then raise exception 'case invalide'; end if;
      if s->'mines' @> to_jsonb(i) then
        ev := public.gc__finish(r.id, u, 0, '{}');
        return jsonb_build_object('boom', true, 'mines', s->'mines', 'w', public.gc__pub(u), 'ev', ev);
      end if;
      k := k + 1; update public.gc_rounds set state = jsonb_set(st, '{picked}', (st->'picked') || to_jsonb(i)) where id = r.id;
      if k < nn - n then return jsonb_build_object('safe', true, 'picked', k); end if;
    elsif p_action <> 'cash' or k < 1 then raise exception 'action impossible';
    end if;
    x := 0.97; for i in 0 .. k - 1 loop x := x * (nn - i) / (nn - n - i); end loop;
    pay := round(r.bet * x::numeric * boost, 2);
    ev := public.gc__finish(r.id, u, pay, case when x >= 5 then array['mines'] else '{}' end);
    return jsonb_build_object('cashed', true, 'safe', p_action = 'pick', 'picked', k, 'mult', x, 'mines', s->'mines', 'pay', pay, 'w', public.gc__pub(u), 'ev', ev);

  elsif r.game = 'tower' then
    k := (st->>'floor')::int; n := (s->>'n')::int;
    if p_action = 'pick' then
      i := public.try_num(p_arg->>'j')::int;
      if public.try_num(p_arg->>'f')::int is distinct from k or i is null or i < 0 or i >= n then raise exception 'case invalide'; end if;
      if (s->'traps'->k) @> to_jsonb(i) then
        ev := public.gc__finish(r.id, u, 0, '{}');
        return jsonb_build_object('trap', true, 'traps', s->'traps'->k, 'w', public.gc__pub(u), 'ev', ev);
      end if;
      k := k + 1; update public.gc_rounds set state = jsonb_build_object('floor', k) where id = r.id;
      if k < 8 then return jsonb_build_object('safe', true, 'floor', k); end if;
      extra := array['tower'] || case when (s->>'diff')::int = 3 then array['towerx'] else '{}' end;
    elsif p_action <> 'cash' or k < 1 then raise exception 'action impossible';
    end if;
    x := 0.97 * power(n::float8 / (n - (s->>'t')::int), k);
    pay := round(r.bet * x::numeric * boost, 2);
    ev := public.gc__finish(r.id, u, pay, extra);
    return jsonb_build_object('cashed', true, 'safe', p_action = 'pick', 'floor', k, 'mult', x, 'pay', pay, 'w', public.gc__pub(u), 'ev', ev);

  elsif r.game = 'hilo' then
    old := st->'cur'; x := (st->>'mult')::float8; k := (st->>'wins')::int;
    if p_action = 'skip' then
      card := public.gc__card(); update public.gc_rounds set state = jsonb_set(st, '{cur}', card) where id = r.id;
      return jsonb_build_object('card', card, 'mult', x, 'wins', k);
    elsif p_action = 'guess' then
      dd := public.try_num(p_arg->>'d')::int; if dd is null or dd not in (-1, 1) then raise exception 'choix invalide'; end if;
      pr := case when dd > 0 then (13 - (old->>'r')::int) / 13.0 else ((old->>'r')::int - 1) / 13.0 end;
      if pr <= 0 then raise exception 'choix impossible'; end if;
      card := public.gc__card();
      win := case when dd > 0 then (card->>'r')::int > (old->>'r')::int else (card->>'r')::int < (old->>'r')::int end;
      if not win then
        ev := public.gc__finish(r.id, u, 0, '{}');
        return jsonb_build_object('card', card, 'win', false, 'w', public.gc__pub(u), 'ev', ev);
      end if;
      x := x * 0.97 / pr; k := k + 1;
      if k >= 5 then ev := public.gc__unlock(u, 'hilo5', ev); end if;
      update public.gc_rounds set state = jsonb_build_object('cur', card, 'mult', x, 'wins', k) where id = r.id;
      if x < 500 then return jsonb_build_object('card', card, 'win', true, 'mult', x, 'wins', k, 'ev', ev, 'w', public.gc__pub(u)); end if;
    elsif p_action <> 'cash' or k < 1 then raise exception 'action impossible';
    end if;
    pay := round(r.bet * x::numeric * boost, 2);
    ev := ev || public.gc__finish(r.id, u, pay, '{}');
    return jsonb_build_object('card', card, 'win', true, 'cashed', true, 'mult', x, 'wins', k, 'pay', pay, 'w', public.gc__pub(u), 'ev', ev);

  elsif r.game = 'bj' then
    p := st->'p'; d := st->'d';
    if p_action = 'hit' then
      p := p || jsonb_build_array(public.gc__card()); pv := public.gc__bjval(p);
      update public.gc_rounds set state = jsonb_set(st, '{p}', p) where id = r.id;
      if pv < 21 then return jsonb_build_object('p', p); end if;
    elsif p_action = 'double' then
      if jsonb_array_length(p) <> 2 then raise exception 'action impossible'; end if;
      if (select bal from public.gc_wallet where user_id = u) < r.bet then raise exception 'solde insuffisant'; end if;
      update public.gc_wallet set bal = bal - r.bet where user_id = u;
      p := p || jsonb_build_array(public.gc__card());
      update public.gc_rounds set bet = bet * 2, state = jsonb_set(st, '{p}', p) where id = r.id returning * into r;
    elsif p_action <> 'stand' then raise exception 'action inconnue';
    end if;
    pv := public.gc__bjval(p);
    if pv <= 21 and not (st->>'nat')::boolean and public.gc__bjval(d) <> 21 then
      while public.gc__bjval(d) < 17 loop d := d || jsonb_build_array(public.gc__card()); end loop;
    end if;
    dv := public.gc__bjval(d); nat := (st->>'nat')::boolean; dn := jsonb_array_length(d) = 2 and dv = 21;
    bm := case when nat and not dn then 2.5 when nat and dn then 1 when dn then 0 when pv > 21 then 0 when dv > 21 then 2 when pv > dv then 2 when pv = dv then 1 else 0 end;
    pay := case when bm = 1 then r.bet when bm > 1 then round(r.bet * bm * boost, 2) else 0 end;
    update public.gc_rounds set state = jsonb_build_object('p', p, 'd', d, 'nat', nat) where id = r.id;
    ev := public.gc__finish(r.id, u, pay, case when nat and not dn then array['bj'] else '{}' end);
    return jsonb_build_object('p', p, 'd', d, 'm', bm, 'bet', r.bet, 'pay', pay, 'done', true, 'w', public.gc__pub(u), 'ev', ev);

  elsif r.game = 'canyon' then
    -- jeu d'adresse : le serveur ne voit pas les astéroïdes, il refuse donc ce qui est impossible en si peu de temps
    if p_action <> 'end' then raise exception 'action inconnue'; end if;
    orbs := least(greatest(coalesce(public.try_num(p_arg->>'orbs'), 0), 0), 2 + floor(el * 0.8))::int;
    if orbs >= 5 then extra := array['canyon']; end if;
    if coalesce((p_arg->>'crashed')::boolean, true) then
      ev := public.gc__finish(r.id, u, 0, extra);
      return jsonb_build_object('pay', 0, 'w', public.gc__pub(u), 'ev', ev);
    end if;
    sc := round(greatest(0.4, least(coalesce(public.try_num(p_arg->>'score'), 0.4), 0.4 + 0.3 * el + 0.1 * orbs, 10))::numeric, 2);  -- la cote part de 0.40x
    pay := round(r.bet * sc * boost, 2);
    ev := public.gc__finish(r.id, u, pay, extra);
    return jsonb_build_object('score', sc, 'pay', pay, 'w', public.gc__pub(u), 'ev', ev);
  end if;
  raise exception 'jeu inconnu';
end $$;

-- Roue bonus du jour (une fois toutes les 20 h)
create or replace function public.gc_daily() returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := public.gc__me(); w public.gc_wallet; i int; v int;
begin
  w := public.gc__wallet(u);
  if w.daily_at > now() - interval '20 hours' then raise exception 'bonus déjà récupéré'; end if;
  i := public.gc__int(12); v := (array[50,100,75,200,50,150,100,500,75,300,50,1000])[i + 1];
  update public.gc_wallet set bal = bal + v, daily_at = now() where user_id = u;
  return jsonb_build_object('i', i, 'v', v, 'w', public.gc__pub(u));
end $$;

-- Recharger à 1 000 (seulement si le solde est sous 10)
create or replace function public.gc_reload() returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := public.gc__me(); w public.gc_wallet;
begin
  w := public.gc__wallet(u);
  if w.bal >= 10 or exists (select 1 from public.gc_rounds where user_id = u and status = 'open') then raise exception 'recharge impossible'; end if;
  update public.gc_wallet set bal = 1000 where user_id = u;
  return jsonb_build_object('w', public.gc__pub(u));
end $$;

-- Boutique : le prix est celui du serveur
create or replace function public.gc_buy(p_item text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := public.gc__me(); w public.gc_wallet; price numeric := (public.gc__shop() ->> p_item)::numeric;
begin
  w := public.gc__wallet(u);
  if price is null then raise exception 'objet introuvable'; end if;
  if p_item = any(w.own) then return jsonb_build_object('w', public.gc__pub(u)); end if;
  if w.bal < price then raise exception 'solde insuffisant'; end if;
  update public.gc_wallet set bal = bal - price, own = array_append(own, p_item) where user_id = u;
  return jsonb_build_object('w', public.gc__pub(u));
end $$;

revoke all on function public.gc_state(), public.gc_play(text, numeric, jsonb), public.gc_start(text, numeric, jsonb), public.gc_act(uuid, text, jsonb),
  public.gc_daily(), public.gc_reload(), public.gc_buy(text) from public, anon;
grant execute on function public.gc_state(), public.gc_play(text, numeric, jsonb), public.gc_start(text, numeric, jsonb), public.gc_act(uuid, text, jsonb),
  public.gc_daily(), public.gc_reload(), public.gc_buy(text) to authenticated;

-- 9. Classement de Galactic Casino : uniquement des chiffres calculés par le serveur
--    (sans les comptes bloqués ni les comptes anonymes)
drop function if exists public.galactic_leaderboard(text, int);
create or replace function public.galactic_leaderboard(p_sort text default 'win', p_limit int default 20)
returns table(rang bigint, pseudo text, meilleur_gain numeric, meilleur_mult numeric, niveau int, succes int, moi boolean)
language sql stable security definer set search_path = public
as $$
  select row_number() over (order by case p_sort when 'mult' then w.best_mult when 'level' then w.lvl::numeric when 'ach' then cardinality(w.ach)::numeric else w.best_win end desc, w.rounds desc),
         coalesce(nullif(p.pseudo, ''), 'Joueur'), w.best_win, w.best_mult, w.lvl, cardinality(w.ach), w.user_id = auth.uid()
  from public.gc_wallet w
  join auth.users au on au.id = w.user_id and not coalesce(au.is_anonymous, false)
  left join public.profiles p on p.id = w.user_id
  where w.rounds > 0 and not exists (select 1 from public.bans b where b.user_id = w.user_id)
  order by 1
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;
revoke all on function public.galactic_leaderboard(text, int) from public;
grant execute on function public.galactic_leaderboard(text, int) to anon, authenticated;
