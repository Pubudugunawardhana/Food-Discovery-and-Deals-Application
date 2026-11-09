-- =====================================================================
--  006: supermarkets (Keells, Cargills Food City)
--  Their promotions are scraped like the restaurants', but shown in their
--  own section on the site. Safe to re-run.
-- =====================================================================

insert into public.brands (slug, name_en, name_si, category, brand_color, website_url) values
  ('keells',   'Keells',            'කීල්ස්',              'supermarket', '#0B8B44', 'https://www.keellssuper.com'),
  ('cargills', 'Cargills Food City', 'කාගිල්ස් ෆුඩ් සිටි', 'supermarket', '#E2231A', 'https://cargillsonline.com')
on conflict (slug) do nothing;

insert into public.sources (slug, name, kind, url, brand_id, bank_id) values
  ('keells',   'Keells Promotions',            'brand', 'https://www.keellssuper.com/keells-promotions', (select id from public.brands where slug = 'keells'),   null),
  ('cargills', 'Cargills Deals of the Month',  'brand', 'https://cargillsonline.com/',                   (select id from public.brands where slug = 'cargills'), null)
on conflict (slug) do nothing;
