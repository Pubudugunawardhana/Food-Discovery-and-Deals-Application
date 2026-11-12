-- =====================================================================
--  004: "My cards" on the user's profile. Safe to re-run.
--  e.g. [{"bank":"hnb","card":"debit"},{"bank":"ntb","card":"credit"}]
--  Read / written only by the owner through the existing profiles policies
--  ("read own or staff", "update own" — which also blocks changing role).
-- =====================================================================

alter table public.profiles
  add column if not exists my_cards jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_my_cards_is_array') then
    alter table public.profiles
      add constraint profiles_my_cards_is_array
      check (jsonb_typeof(my_cards) = 'array' and jsonb_array_length(my_cards) <= 40);
  end if;
end $$;
