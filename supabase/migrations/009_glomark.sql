-- =====================================================================
--  009: Glomark (supermarket)
--  Discounted items from glomark.lk/deal-page ("Best Deals"), shown in the
--  supermarket section like Keells, Cargills and Lanka Sathosa. Safe to re-run.
-- =====================================================================

insert into public.brands (slug, name_en, name_si, category, brand_color, website_url) values
  ('glomark', 'Glomark', 'ග්ලෝමාර්ක්', 'supermarket', '#1D376C', 'https://glomark.lk')
on conflict (slug) do nothing;

insert into public.sources (slug, name, kind, url, brand_id, bank_id) values
  ('glomark', 'Glomark Best Deals', 'brand', 'https://glomark.lk/deal-page', (select id from public.brands where slug = 'glomark'), null)
on conflict (slug) do nothing;
