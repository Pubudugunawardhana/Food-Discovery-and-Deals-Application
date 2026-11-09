-- =====================================================================
--  007: supermarket item categories
--  Keells / Cargills items get a shopper-facing category (groceries,
--  snacks, drinks, household…) so their pages can be browsed by aisle.
--  Restaurant and bank offers leave it null. Safe to re-run.
-- =====================================================================

alter table public.offers add column if not exists item_category text;

-- Same view as before, with item_category added at the end.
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
     where ob.offer_id = o.id), '[]'::jsonb) as banks,
  o.item_category
from public.offers o
join public.sources s on s.id = o.source_id
left join public.brands b on b.id = o.brand_id
where o.status = 'live'
  and (o.expires_at is null or o.expires_at > now());
