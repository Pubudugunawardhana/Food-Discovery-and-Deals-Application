-- =====================================================================
--  002 — Auto-scraped offers (v2)
--  Run AFTER supabase/schema.sql. Safe to re-run.
--
--  Offers now come from official sites (KFC, Pizza Hut, Domino's, HNB,
--  Commercial Bank) via the scraper in /scraper, instead of daily flyer uploads.
-- =====================================================================

-- ---------------------------------------------------------------------
--  Sources: one row per website we watch
-- ---------------------------------------------------------------------
create table if not exists public.sources (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name             text not null,
  kind             text not null check (kind in ('brand', 'bank')),
  url              text not null,
  brand_id         uuid references public.brands (id) on delete set null,
  bank_id          uuid references public.banks (id) on delete set null,
  is_enabled       boolean not null default true,
  last_run_at      timestamptz,
  last_success_at  timestamptz,
  last_error       text,
  created_at       timestamptz not null default now()
);

create table if not exists public.scrape_runs (
  id           bigint generated always as identity primary key,
  source_id    uuid not null references public.sources (id) on delete cascade,
  started_at   timestamptz not null default now(),
  finished_at  timestamptz,
  found        integer not null default 0,
  inserted     integer not null default 0,
  updated      integer not null default 0,
  expired      integer not null default 0,
  error        text
);
create index if not exists scrape_runs_source_idx on public.scrape_runs (source_id, started_at desc);

-- ---------------------------------------------------------------------
--  Offers: allow standalone scraped offers
-- ---------------------------------------------------------------------
alter table public.offers alter column collection_id drop not null;
alter table public.offers alter column brand_id drop not null;
alter table public.offers alter column flyer_image_url drop not null;
alter table public.offers alter column flyer_image_url set default '';
-- valid_from defaults to the first time we saw an offer, which can be after a
-- bank's own start date; the old ordering check would reject legitimate updates.
alter table public.offers drop constraint if exists offers_dates_sane;

alter table public.offers add column if not exists source_id     uuid references public.sources (id) on delete set null;
alter table public.offers add column if not exists external_id   text;
alter table public.offers add column if not exists source_url    text;
alter table public.offers add column if not exists image_url     text;
alter table public.offers add column if not exists merchant_name text;
alter table public.offers add column if not exists status        text not null default 'live';
alter table public.offers add column if not exists is_pinned     boolean not null default false;
alter table public.offers add column if not exists first_seen_at timestamptz not null default now();
alter table public.offers add column if not exists last_seen_at  timestamptz not null default now();
alter table public.offers add column if not exists missed_runs   smallint not null default 0;

do $$ begin
  alter table public.offers add constraint offers_status_check check (status in ('live', 'expired', 'hidden'));
exception when duplicate_object then null; end $$;

create unique index if not exists offers_source_external_uidx on public.offers (source_id, external_id);
create index if not exists offers_status_idx on public.offers (status, is_pinned desc, first_seen_at desc);

-- ---------------------------------------------------------------------
--  Expire offers that disappeared from their source.
--  An offer must be missing for 2 successful runs in a row, so one bad page
--  load never wipes deals. Hidden offers are left alone.
-- ---------------------------------------------------------------------
create or replace function public.mark_missing_offers(p_source_id uuid, p_seen text[])
returns integer language plpgsql as $$
declare
  n integer;
begin
  update public.offers
     set missed_runs = missed_runs + 1
   where source_id = p_source_id
     and status = 'live'
     and not (external_id = any (p_seen));

  update public.offers
     set status = 'expired'
   where source_id = p_source_id and status = 'live' and missed_runs >= 2;
  get diagnostics n = row_count;

  -- Offers seen again come back to life.
  update public.offers
     set status = 'live', missed_runs = 0
   where source_id = p_source_id and status = 'expired' and external_id = any (p_seen);
  return n;
end $$;

revoke all on function public.mark_missing_offers(uuid, text[]) from public, anon, authenticated;

-- ---------------------------------------------------------------------
--  The site's single read model
-- ---------------------------------------------------------------------
create or replace view public.live_offers
with (security_invoker = true) as
select
  o.id, s.slug as source, s.kind as source_kind,
  o.title_en, o.title_si, o.description_en, o.description_si, o.deal_type,
  o.original_price, o.offer_price, o.discount_percent, o.promo_code,
  o.image_url, o.source_url, o.terms, o.valid_from, o.expires_at,
  o.first_seen_at, o.last_seen_at, o.is_pinned, o.save_count, o.share_count,
  o.merchant_name,
  case when b.id is null then null else jsonb_build_object(
    'id', b.id, 'slug', b.slug, 'name_en', b.name_en, 'name_si', b.name_si,
    'category', b.category, 'logo_url', b.logo_url, 'brand_color', b.brand_color) end as brand,
  coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', k.id, 'slug', k.slug, 'name_en', k.name_en, 'name_si', k.name_si,
             'short_name', k.short_name, 'brand_color', k.brand_color,
             'card_type', ob.card_type, 'discount_percent', ob.discount_percent))
      from public.offer_banks ob join public.banks k on k.id = ob.bank_id
     where ob.offer_id = o.id), '[]'::jsonb) as banks
from public.offers o
join public.sources s on s.id = o.source_id
left join public.brands b on b.id = o.brand_id
where o.status = 'live'
  and (o.expires_at is null or o.expires_at > now());

-- ---------------------------------------------------------------------
--  RLS
-- ---------------------------------------------------------------------
alter table public.sources     enable row level security;
alter table public.scrape_runs enable row level security;

drop policy if exists "sources: public read" on public.sources;
create policy "sources: public read" on public.sources for select using (true);
drop policy if exists "sources: staff write" on public.sources;
create policy "sources: staff write" on public.sources for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "scrape_runs: staff read" on public.scrape_runs;
create policy "scrape_runs: staff read" on public.scrape_runs for select using (public.is_staff());

-- Live scraped offers are public; old collection offers keep their rule.
drop policy if exists "offers: read published" on public.offers;
create policy "offers: read published" on public.offers
  for select using (
    public.is_staff()
    or (source_id is not null and status = 'live')
    or exists (select 1 from public.daily_collections c where c.id = collection_id and c.is_published)
  );

-- ---------------------------------------------------------------------
--  Seed the watched sources
-- ---------------------------------------------------------------------
insert into public.sources (slug, name, kind, url, brand_id, bank_id) values
  ('kfc',       'KFC Sri Lanka',       'brand', 'https://www.kfc.lk/menu/promotions',               (select id from public.brands where slug = 'kfc'),       null),
  ('pizza-hut', 'Pizza Hut Sri Lanka', 'brand', 'https://www.pizzahut.lk/',                         (select id from public.brands where slug = 'pizza-hut'), null),
  ('dominos',   'Domino''s Sri Lanka', 'brand', 'https://pizzaonline.dominoslk.com/offers',         (select id from public.brands where slug = 'dominos'),   null),
  ('hnb',       'HNB Card Offers',     'bank',  'https://www.hnb.lk/personal/promotions/card-promotions', null, (select id from public.banks where slug = 'hnb')),
  ('combank',   'ComBank Card Offers', 'bank',  'https://www.combank.lk/rewards-promotions',        null, (select id from public.banks where slug = 'commercial'))
on conflict (slug) do nothing;
