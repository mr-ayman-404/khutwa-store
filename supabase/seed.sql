-- KHUTWA · seed brands (safe to re-run)
insert into public.brands (slug, name_ar, name_en, logo_url, sort_order, is_active) values
  ('khutwa',    'خطوة',      'KHUTWA',    null,                       0,  true),
  ('nike',      'نايكي',     'Nike',      '/brands/nike.svg',         10, true),
  ('adidas',    'أديداس',    'adidas',    '/brands/adidas.svg',       20, true),
  ('skechers',  'سكيتشرز',   'Skechers',  '/brands/skechers.svg',     30, true),
  ('puma',      'بوما',      'Puma',      '/brands/puma.svg',         40, true),
  ('fila',      'فيلا',      'Fila',      '/brands/fila.svg',         50, true),
  ('cat',       'كات',       'CAT',       '/brands/caterpillar.svg',  60, true),
  ('bsport',    'B SPORT',   'B SPORT',   null,                       70, true),
  ('florina',   'فلورينا',   'FLORINA',   null,                       80, true),
  ('clarks',    'كلاركس',    'Clarks',    '/brands/clarks.svg',       90, true),
  ('redtag',    'ريد تاغ',   'REDTAG',    null,                       100, true),
  ('panorama',  'بانوراما',  'PANORAMA',  null,                       110, true),
  ('almatrash', 'المطراش',   'ALMATRASH', null,                       120, true),
  ('alqator',   'القاطور',   'ALQATOR',   null,                       130, true),
  ('aljamoos',  'الجاموس',   'ALJAMOOS',  null,                       140, true),
  ('vento',     'فينتو',     'VENTO',     null,                       150, true),
  ('alkadi',    'الكادي',    'ALKADI',    null,                       160, true)
on conflict (slug) do update set
  name_ar = excluded.name_ar,
  name_en = excluded.name_en,
  logo_url = excluded.logo_url,
  sort_order = excluded.sort_order;

-- After creating the owner account in Supabase Dashboard → Authentication → Users:
-- insert into public.admins (user_id)
--   select id from auth.users where email = 'owner@example.com'
-- on conflict do nothing;
