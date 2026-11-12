-- =====================================================================
--  Offer Giraffe — Supabase / PostgreSQL schema
--  Daily food deals, restaurant promotions & bank card discounts (Sri Lanka)
--
--  Run in the Supabase SQL editor (or `supabase db push`). Idempotent where
--  practical so it can be re-run during development.
-- =====================================================================

create extension if not exists "pgcrypto";   -- gen_random_uuid()
create extension if not exists "pg_trgm";    -- fuzzy search

-- ---------------------------------------------------------------------
--  Enums
-- ---------------------------------------------------------------------
do $$ begin
  create type deal_type as enum (
    'bogo',            -- Buy 1 Get 1 Free
    'bucket',          -- Bucket / family meal deals
    'combo',           -- Combo / meal deal
    'percentage_off',  -- e.g. 25% off total bill
    'flat_off',        -- e.g. Rs. 500 off
    'free_item',       -- free dessert / drink with purchase
    'free_delivery',
    'card_offer'       -- bank-card-only promotion
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type card_type as enum ('credit', 'debit', 'credit_debit', 'prepaid', 'wallet');
exception when duplicate_object then null; end $$;

do $$ begin
  create type brand_category as enum ('fast_food', 'pizza', 'cafe', 'bakery', 'restaurant', 'dessert', 'supermarket', 'delivery_app');
exception when duplicate_object then null; end $$;

do $$ begin
  create type user_role as enum ('user', 'editor', 'admin');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
--  Profiles (1:1 with auth.users) — holds role for admin CMS access
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text,
  avatar_url    text,
  preferred_lang text not null default 'en' check (preferred_lang in ('en', 'si', 'both')),
  role          user_role not null default 'user',
  created_at    timestamptz not null default now()
);

-- Auto-create a profile whenever a user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
          new.raw_user_meta_data ->> 'avatar_url')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper used by RLS policies
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('editor', 'admin')
  );
$$;

-- ---------------------------------------------------------------------
--  Brands (KFC, Pizza Hut, Domino's …)
-- ---------------------------------------------------------------------
create table if not exists public.brands (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_en       text not null,
  name_si       text,
  category      brand_category not null default 'fast_food',
  logo_url      text,
  brand_color   text not null default '#E3262F' check (brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  website_url   text,
  hotline       text,                -- e.g. '1 333' for Pizza Hut
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
--  Banks / payment partners (HNB, Commercial Bank, Sampath …)
-- ---------------------------------------------------------------------
create table if not exists public.banks (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_en       text not null,
  name_si       text,
  short_name    text not null,       -- 'HNB', 'ComBank'
  logo_url      text,
  brand_color   text not null default '#003B71' check (brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
--  Daily collections — one "post" in the grid per day
-- ---------------------------------------------------------------------
create table if not exists public.daily_collections (
  id               uuid primary key default gen_random_uuid(),
  collection_date  date not null unique,
  title_en         text not null default 'Today''s Food Deals',
  title_si         text default 'අද දින ආහාර දීමනා',
  -- Generated by the admin CMS (/api/cover) and uploaded to Storage,
  -- or a custom mascot artwork uploaded by the editor.
  cover_image_url  text,
  cover_theme      text not null default 'sunset' check (cover_theme in ('sunset', 'chilli', 'mango', 'night')),
  view_count       bigint not null default 0 check (view_count >= 0),
  is_published     boolean not null default false,
  published_at     timestamptz,
  created_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists daily_collections_published_date_idx
  on public.daily_collections (collection_date desc) where is_published;

-- ---------------------------------------------------------------------
--  Offers — individual promo flyers inside a daily collection
-- ---------------------------------------------------------------------
create table if not exists public.offers (
  id                uuid primary key default gen_random_uuid(),
  collection_id     uuid not null references public.daily_collections (id) on delete cascade,
  brand_id          uuid not null references public.brands (id) on delete restrict,
  position          smallint not null default 0,          -- carousel order
  title_en          text not null,
  title_si          text,
  description_en    text,
  description_si    text,
  deal_type         deal_type not null,
  original_price    numeric(10, 2) check (original_price is null or original_price >= 0),  -- LKR
  offer_price       numeric(10, 2) check (offer_price is null or offer_price >= 0),        -- LKR
  discount_percent  smallint check (discount_percent between 0 and 100),
  promo_code        text,
  flyer_image_url   text not null,                        -- Supabase Storage: flyers/<date>/<file>
  flyer_width       integer,
  flyer_height      integer,
  terms             text,
  valid_from        timestamptz not null default now(),
  expires_at        timestamptz,
  available_days    smallint[] check (available_days <@ array[0,1,2,3,4,5,6]::smallint[]), -- 0 = Sunday
  -- Denormalised counters (maintained by triggers below) for fast feed rendering
  like_count        integer not null default 0,
  save_count        integer not null default 0,
  comment_count     integer not null default 0,
  share_count       integer not null default 0,
  search_text       text generated always as (
                      coalesce(title_en, '') || ' ' || coalesce(title_si, '') || ' ' ||
                      coalesce(description_en, '') || ' ' || coalesce(promo_code, '')
                    ) stored,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint offers_price_sane check (original_price is null or offer_price is null or offer_price <= original_price),
  constraint offers_dates_sane check (expires_at is null or expires_at > valid_from)
);

create index if not exists offers_collection_position_idx on public.offers (collection_id, position);
create index if not exists offers_brand_idx              on public.offers (brand_id);
create index if not exists offers_deal_type_idx          on public.offers (deal_type);
create index if not exists offers_offer_price_idx        on public.offers (offer_price);
create index if not exists offers_expires_idx            on public.offers (expires_at);
create index if not exists offers_search_trgm_idx        on public.offers using gin (search_text gin_trgm_ops);

-- ---------------------------------------------------------------------
--  Offer ↔ Bank (payment partner) — many-to-many with card details
-- ---------------------------------------------------------------------
create table if not exists public.offer_banks (
  offer_id          uuid not null references public.offers (id) on delete cascade,
  bank_id           uuid not null references public.banks (id)  on delete restrict,
  card_type         card_type not null default 'credit_debit',
  discount_percent  smallint check (discount_percent between 0 and 100),
  max_discount_lkr  numeric(10, 2),
  notes             text,
  primary key (offer_id, bank_id)
);
create index if not exists offer_banks_bank_idx on public.offer_banks (bank_id);

-- ---------------------------------------------------------------------
--  User engagement
-- ---------------------------------------------------------------------
create table if not exists public.user_bookmarks (
  user_id     uuid not null references auth.users (id) on delete cascade,
  offer_id    uuid not null references public.offers (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, offer_id)
);
create index if not exists user_bookmarks_offer_idx on public.user_bookmarks (offer_id);

create table if not exists public.offer_likes (
  user_id     uuid not null references auth.users (id) on delete cascade,
  offer_id    uuid not null references public.offers (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, offer_id)
);
create index if not exists offer_likes_offer_idx on public.offer_likes (offer_id);

create table if not exists public.offer_comments (
  id          uuid primary key default gen_random_uuid(),
  offer_id    uuid not null references public.offers (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 500),
  is_hidden   boolean not null default false,             -- moderation
  created_at  timestamptz not null default now()
);
create index if not exists offer_comments_offer_idx on public.offer_comments (offer_id, created_at desc);

-- ---------------------------------------------------------------------
--  Counter maintenance triggers
-- ---------------------------------------------------------------------
create or replace function public.bump_offer_counter()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  col  text := tg_argv[0];
  delta int := case when tg_op = 'INSERT' then 1 else -1 end;
  target uuid;
begin
  if tg_op = 'INSERT' then target := new.offer_id; else target := old.offer_id; end if;
  execute format('update public.offers set %I = greatest(%I + $1, 0) where id = $2', col, col)
    using delta, target;
  return null;
end $$;

drop trigger if exists offer_likes_count on public.offer_likes;
create trigger offer_likes_count after insert or delete on public.offer_likes
  for each row execute function public.bump_offer_counter('like_count');

drop trigger if exists user_bookmarks_count on public.user_bookmarks;
create trigger user_bookmarks_count after insert or delete on public.user_bookmarks
  for each row execute function public.bump_offer_counter('save_count');

drop trigger if exists offer_comments_count on public.offer_comments;
create trigger offer_comments_count after insert or delete on public.offer_comments
  for each row execute function public.bump_offer_counter('comment_count');

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists daily_collections_touch on public.daily_collections;
create trigger daily_collections_touch before update on public.daily_collections
  for each row execute function public.touch_updated_at();

drop trigger if exists offers_touch on public.offers;
create trigger offers_touch before update on public.offers
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
--  RPCs callable by anonymous visitors
-- ---------------------------------------------------------------------
create or replace function public.increment_collection_views(p_collection_id uuid)
returns bigint language sql security definer set search_path = public as $$
  update public.daily_collections
     set view_count = view_count + 1
   where id = p_collection_id and is_published
  returning view_count;
$$;

create or replace function public.increment_offer_shares(p_offer_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.offers set share_count = share_count + 1 where id = p_offer_id;
$$;

grant execute on function public.increment_collection_views(uuid) to anon, authenticated;
grant execute on function public.increment_offer_shares(uuid)     to anon, authenticated;

-- ---------------------------------------------------------------------
--  Feed view: published collections with nested offers + banks (JSON)
-- ---------------------------------------------------------------------
create or replace view public.feed_collections
with (security_invoker = true) as
select
  c.id, c.collection_date, c.title_en, c.title_si, c.cover_image_url, c.cover_theme, c.view_count,
  coalesce(jsonb_agg(
    jsonb_build_object(
      'id', o.id, 'position', o.position, 'title_en', o.title_en, 'title_si', o.title_si,
      'description_en', o.description_en, 'description_si', o.description_si,
      'deal_type', o.deal_type, 'original_price', o.original_price, 'offer_price', o.offer_price,
      'discount_percent', o.discount_percent, 'promo_code', o.promo_code,
      'flyer_image_url', o.flyer_image_url, 'terms', o.terms,
      'valid_from', o.valid_from, 'expires_at', o.expires_at,
      'like_count', o.like_count, 'save_count', o.save_count,
      'comment_count', o.comment_count, 'share_count', o.share_count,
      'brand', jsonb_build_object('id', b.id, 'slug', b.slug, 'name_en', b.name_en, 'name_si', b.name_si,
                                  'category', b.category, 'logo_url', b.logo_url, 'brand_color', b.brand_color),
      'banks', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'id', k.id, 'slug', k.slug, 'name_en', k.name_en, 'name_si', k.name_si,
                 'short_name', k.short_name, 'brand_color', k.brand_color,
                 'card_type', ob.card_type, 'discount_percent', ob.discount_percent))
          from public.offer_banks ob join public.banks k on k.id = ob.bank_id
         where ob.offer_id = o.id), '[]'::jsonb)
    ) order by o.position
  ) filter (where o.id is not null), '[]'::jsonb) as offers
from public.daily_collections c
left join public.offers o on o.collection_id = c.id
left join public.brands b on b.id = o.brand_id
where c.is_published
group by c.id;

-- ---------------------------------------------------------------------
--  Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.brands            enable row level security;
alter table public.banks             enable row level security;
alter table public.daily_collections enable row level security;
alter table public.offers            enable row level security;
alter table public.offer_banks       enable row level security;
alter table public.user_bookmarks    enable row level security;
alter table public.offer_likes       enable row level security;
alter table public.offer_comments    enable row level security;

-- profiles
drop policy if exists "profiles: read own or staff" on public.profiles;
create policy "profiles: read own or staff" on public.profiles
  for select using (id = auth.uid() or public.is_staff());
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid())); -- cannot self-promote

-- public catalogue tables: everyone reads, staff writes
drop policy if exists "brands: public read" on public.brands;
create policy "brands: public read" on public.brands for select using (true);
drop policy if exists "brands: staff write" on public.brands;
create policy "brands: staff write" on public.brands for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "banks: public read" on public.banks;
create policy "banks: public read" on public.banks for select using (true);
drop policy if exists "banks: staff write" on public.banks;
create policy "banks: staff write" on public.banks for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "collections: read published" on public.daily_collections;
create policy "collections: read published" on public.daily_collections
  for select using (is_published or public.is_staff());
drop policy if exists "collections: staff write" on public.daily_collections;
create policy "collections: staff write" on public.daily_collections
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "offers: read published" on public.offers;
create policy "offers: read published" on public.offers
  for select using (
    public.is_staff() or exists (
      select 1 from public.daily_collections c where c.id = collection_id and c.is_published)
  );
drop policy if exists "offers: staff write" on public.offers;
create policy "offers: staff write" on public.offers
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "offer_banks: public read" on public.offer_banks;
create policy "offer_banks: public read" on public.offer_banks for select using (true);
drop policy if exists "offer_banks: staff write" on public.offer_banks;
create policy "offer_banks: staff write" on public.offer_banks
  for all using (public.is_staff()) with check (public.is_staff());

-- engagement: users manage their own rows
drop policy if exists "bookmarks: own" on public.user_bookmarks;
create policy "bookmarks: own" on public.user_bookmarks
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "likes: read all" on public.offer_likes;
create policy "likes: read all" on public.offer_likes for select using (true);
drop policy if exists "likes: own write" on public.offer_likes;
create policy "likes: own write" on public.offer_likes
  for insert with check (user_id = auth.uid());
drop policy if exists "likes: own delete" on public.offer_likes;
create policy "likes: own delete" on public.offer_likes
  for delete using (user_id = auth.uid());

drop policy if exists "comments: read visible" on public.offer_comments;
create policy "comments: read visible" on public.offer_comments
  for select using (not is_hidden or user_id = auth.uid() or public.is_staff());
drop policy if exists "comments: own insert" on public.offer_comments;
create policy "comments: own insert" on public.offer_comments
  for insert with check (user_id = auth.uid());
drop policy if exists "comments: own or staff delete" on public.offer_comments;
create policy "comments: own or staff delete" on public.offer_comments
  for delete using (user_id = auth.uid() or public.is_staff());
drop policy if exists "comments: staff moderate" on public.offer_comments;
create policy "comments: staff moderate" on public.offer_comments
  for update using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------------
--  Storage: public bucket for flyers + generated covers
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('flyers', 'flyers', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
on conflict (id) do nothing;

drop policy if exists "flyers: public read" on storage.objects;
create policy "flyers: public read" on storage.objects
  for select using (bucket_id = 'flyers');
drop policy if exists "flyers: staff upload" on storage.objects;
create policy "flyers: staff upload" on storage.objects
  for insert with check (bucket_id = 'flyers' and public.is_staff());
drop policy if exists "flyers: staff update" on storage.objects;
create policy "flyers: staff update" on storage.objects
  for update using (bucket_id = 'flyers' and public.is_staff());
drop policy if exists "flyers: staff delete" on storage.objects;
create policy "flyers: staff delete" on storage.objects
  for delete using (bucket_id = 'flyers' and public.is_staff());

-- ---------------------------------------------------------------------
--  Seed data (brands & banks)
-- ---------------------------------------------------------------------
insert into public.brands (slug, name_en, name_si, category, brand_color, hotline) values
  ('kfc',         'KFC',             'කේඑෆ්සී',          'fast_food',  '#E4002B', '1 333'),
  ('pizza-hut',   'Pizza Hut',       'පීසා හට්',          'pizza',      '#C8102E', '1 334'),
  ('dominos',     'Domino''s',       'ඩොමිනෝස්',         'pizza',      '#006491', '1 1 2 2'),
  ('burger-king', 'Burger King',     'බර්ගර් කිං',        'fast_food',  '#D62300', null),
  ('mcdonalds',   'McDonald''s',     'මැක්ඩොනල්ඩ්ස්',     'fast_food',  '#DA291C', null),
  ('taco-bell',   'Taco Bell',       'ටැකෝ බෙල්',         'fast_food',  '#702082', null),
  ('perera-sons', 'Perera & Sons',   'පෙරේරා ඇන්ඩ් සන්ස්', 'bakery',     '#B8202E', null),
  ('java-lounge', 'Java Lounge',     'ජාවා ලවුන්ජ්',      'cafe',       '#4B2E1E', null),
  ('the-fab',     'The Fab',         'ද ෆැබ්',            'dessert',    '#C2185B', null),
  ('pickme-food', 'PickMe Food',     'පික්මී ෆුඩ්',       'delivery_app','#FFB000', null)
on conflict (slug) do nothing;

insert into public.banks (slug, name_en, name_si, short_name, brand_color) values
  ('hnb',          'Hatton National Bank', 'හැටන් නැෂනල් බැංකුව', 'HNB',      '#F9A01B'),
  ('commercial',   'Commercial Bank',      'කොමර්ෂල් බැංකුව',     'ComBank',  '#0057A8'),
  ('sampath',      'Sampath Bank',         'සම්පත් බැංකුව',       'Sampath',  '#F26522'),
  ('boc',          'Bank of Ceylon',       'ලංකා බැංකුව',         'BOC',      '#FFC20E'),
  ('peoples',      'People''s Bank',       'මහජන බැංකුව',         'People''s', '#E31B23'),
  ('ntb-amex',     'NTB American Express', 'එන්ටීබී ඇමෙක්ස්',     'NTB Amex', '#2E77BC'),
  ('seylan',       'Seylan Bank',          'සෙලාන් බැංකුව',       'Seylan',   '#E5007E'),
  ('dfcc',         'DFCC Bank',            'ඩීඑෆ්සීසී බැංකුව',    'DFCC',     '#7A1F5C')
on conflict (slug) do nothing;

-- Promote yourself to admin after signing up once:
--   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
