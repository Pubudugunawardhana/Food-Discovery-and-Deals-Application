-- =====================================================================
--  008: Lanka Sathosa (supermarket)
--  Promotions + Price Off items from lankasathosa.org/prices, shown in the
--  supermarket section like Keells and Cargills. Safe to re-run.
-- =====================================================================

insert into public.brands (slug, name_en, name_si, category, brand_color, website_url) values
  ('sathosa', 'Lanka Sathosa', 'ලංකා සතොස', 'supermarket', '#EC2028', 'http://www.lankasathosa.org')
on conflict (slug) do nothing;

insert into public.sources (slug, name, kind, url, brand_id, bank_id) values
  ('sathosa', 'Lanka Sathosa Promotions', 'brand', 'http://www.lankasathosa.org/prices', (select id from public.brands where slug = 'sathosa'), null)
on conflict (slug) do nothing;

-- Copies of offer pictures from sites whose own image server is too slow or
-- http-only (Lanka Sathosa). The scraper uploads them with the service key;
-- anyone can read them through the public URL.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('offer-images', 'offer-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;
