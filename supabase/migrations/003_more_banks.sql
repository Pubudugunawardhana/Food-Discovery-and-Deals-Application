-- =====================================================================
--  003: more bank sources (BOC, People's, Seylan, Nations Trust, NDB)
--  Safe to re-run.
-- =====================================================================

-- NTB offers cover Amex *and* Mastercard, so the seeded "NTB Amex" bank
-- becomes plain Nations Trust Bank (same row, so existing links keep working).
update public.banks
   set slug = 'ntb', name_en = 'Nations Trust Bank', name_si = 'නේෂන්ස් ට්‍රස්ට් බැංකුව', short_name = 'NTB'
 where slug = 'ntb-amex'
   and not exists (select 1 from public.banks where slug = 'ntb');

insert into public.banks (slug, name_en, name_si, short_name, brand_color) values
  ('boc',     'Bank of Ceylon',     'ලංකා බැංකුව',              'BOC',      '#E0A100'),
  ('peoples', 'People''s Bank',     'මහජන බැංකුව',              'People''s', '#E31B23'),
  ('seylan',  'Seylan Bank',        'සෙලාන් බැංකුව',            'Seylan',   '#E5007E'),
  ('ntb',     'Nations Trust Bank', 'නේෂන්ස් ට්‍රස්ට් බැංකුව',   'NTB',      '#2E77BC'),
  ('ndb',     'NDB Bank',           'එන්ඩීබී බැංකුව',           'NDB',      '#00807F')
on conflict (slug) do nothing;

-- Pure yellow is unreadable behind white badge text.
update public.banks set brand_color = '#E0A100' where slug = 'boc' and brand_color = '#FFC20E';

insert into public.sources (slug, name, kind, url, brand_id, bank_id) values
  ('boc',     'BOC Card Offers',           'bank', 'https://www.boc.lk/personal-banking/card-offers/dining',                          null, (select id from public.banks where slug = 'boc')),
  ('peoples', 'People''s Bank Card Offers', 'bank', 'https://www.peoplesbank.lk/promotion-category/restaurants/?cardType=credit_card', null, (select id from public.banks where slug = 'peoples')),
  ('seylan',  'Seylan Card Offers',        'bank', 'https://www.seylan.lk/promotions/cards/dining',                                   null, (select id from public.banks where slug = 'seylan')),
  ('ntb',     'Nations Trust Card Offers', 'bank', 'https://www.nationstrust.com/promotions',                                         null, (select id from public.banks where slug = 'ntb')),
  ('ndb',     'NDB Card Offers',           'bank', 'https://www.ndbbank.com/cards/card-offers/restaurants-pubs',                      null, (select id from public.banks where slug = 'ndb'))
on conflict (slug) do nothing;
