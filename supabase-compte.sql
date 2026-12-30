-- ============================================================
--  Night Ghost Games : permettre à un joueur de supprimer son propre compte
--  À lancer UNE fois dans Supabase : SQL Editor > New query > coller > Run.
--  Tu peux le relancer sans risque.
--  Ce que ça fait : crée une fonction que SEUL un joueur connecté peut appeler,
--  et qui supprime SON compte (et, en cascade, son profil, ses favoris,
--  ses sauvegardes, ses avis et son portefeuille du casino).
-- ============================================================

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Connexion requise';
  end if;

  -- Un joueur banni ne peut pas effacer son compte pour échapper au bannissement
  if exists (select 1 from public.bans where user_id = uid) then
    raise exception 'Ce compte ne peut pas être supprimé.';
  end if;

  delete from auth.users where id = uid;   -- les autres tables suivent (on delete cascade)
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
