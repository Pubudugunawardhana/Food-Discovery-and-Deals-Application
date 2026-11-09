-- =============================================================================
--  005 — Let a signed-in user delete their own account
--
--  The browser key can't touch auth.users, so this SECURITY DEFINER function
--  does it for the caller only (auth.uid()). Their profile, saved deals, likes
--  and comments go with it (all reference auth.users ... on delete cascade).
-- =============================================================================

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
