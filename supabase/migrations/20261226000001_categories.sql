-- =====================================================================
-- KHUTWA · 0002 · Dynamic categories table (same pattern as brands).
-- Safe to run on top of 20261225000001_init_catalog.sql.
-- =====================================================================

create table if not exists public.categories (
  slug       text primary key check (slug ~ '^[a-z0-9-]+$'),
  name_ar    text not null,
  name_en    text not null,
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists categories_active_sort_idx on public.categories (is_active, sort_order);

drop trigger if exists categories_touch on public.categories;
create trigger categories_touch before update on public.categories
  for each row execute function public.touch_updated_at();

alter table public.categories enable row level security;

revoke all on public.categories from anon;
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;

drop policy if exists categories_public_read on public.categories;
create policy categories_public_read on public.categories
  for select to anon, authenticated using (is_active or public.is_admin());

drop policy if exists categories_admin_write on public.categories;
create policy categories_admin_write on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Seed the 8 default store categories
insert into public.categories (slug, name_ar, name_en, sort_order, is_active) values
  ('eastern', 'شرقي وزبيري', 'Eastern & Sharqi', 10, true),
  ('sandals', 'صنادل',       'Sandals',          20, true),
  ('formal',  'رسمي',        'Formal',           30, true),
  ('school',  'مدرسي',       'School',           40, true),
  ('casual',  'كاجوال',      'Casual',           50, true),
  ('sport',   'رياضي',       'Sport',            60, true),
  ('medical', 'طبي',         'Medical',          70, true),
  ('boots',   'بوط عسكري',   'Boots',            80, true)
on conflict (slug) do nothing;
