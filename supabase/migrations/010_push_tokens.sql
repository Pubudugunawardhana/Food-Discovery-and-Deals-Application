-- =====================================================================
--  010: Push notification tokens for the mobile app. Safe to re-run.
--  One row per phone. The app adds its row after the user logs in and
--  turns on "Card offer alerts"; it removes it on log out or when the
--  alerts are turned off. The scraper (service role) reads them to send
--  "new offer for your card" notifications and deletes dead tokens.
-- =====================================================================

create table if not exists public.push_tokens (
  token       text primary key,                 -- ExponentPushToken[…]
  user_id     uuid not null references auth.users (id) on delete cascade,
  platform    text not null check (platform in ('android', 'ios')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists push_tokens_user_id_idx on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;

-- Users only ever see and change their own phones. No one else can read tokens.
drop policy if exists "push tokens: own rows" on public.push_tokens;
create policy "push tokens: own rows" on public.push_tokens
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
