-- =====================================================================
-- KHUTWA · 0001 · Catalog core (brands, products, product_colours,
-- admins, is_admin(), RLS, product-images storage bucket).
--
-- Ordering stays on WhatsApp for now. A future `orders` migration can
-- reference products(id) / product_colours(id) without altering anything here.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Shared: updated_at trigger
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Admins (only accounts that exist; public sign-ups are disabled)
-- ---------------------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- Brands (data-driven brand strip + AddProduct select)
-- ---------------------------------------------------------------------
create table public.brands (
  slug       text primary key check (slug ~ '^[a-z0-9-]+$'),
  name_ar    text not null,
  name_en    text not null,
  logo_url   text,
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index brands_active_sort_idx on public.brands (is_active, sort_order);
create trigger brands_touch before update on public.brands
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Products
-- brand / category / gender are free text (no rigid CHECK lists).
-- brand references brands(slug) so renames cascade automatically.
-- ---------------------------------------------------------------------
create table public.products (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_ar        text not null,
  name_en        text not null default '',
  brand          text not null references public.brands (slug) on update cascade on delete restrict,
  category       text not null,
  gender         text not null default 'men',
  fit            text not null default 'true',
  type_label_ar  text not null default '',
  type_label_en  text not null default '',
  origin_ar      text not null default '',
  origin_en      text not null default '',
  material_ar    text not null default '',
  material_en    text not null default '',
  description_ar text not null default '',
  description_en text not null default '',
  price_sar      numeric(10, 2) not null check (price_sar >= 0),
  old_price_sar  numeric(10, 2) check (old_price_sar is null or old_price_sar >= 0),
  is_new         boolean not null default false,
  featured       boolean not null default false,
  is_published   boolean not null default true,
  sort_order     integer not null default 0,
  rating         numeric(2, 1) not null default 5.0,
  review_count   integer not null default 0,
  sizes          jsonb not null default '[]'::jsonb,   -- [{ "eu": 42, "available": true }]
  highlights     text[] not null default '{}',
  detailed_specs jsonb not null default '{}'::jsonb,   -- { outerMaterial, soleMaterial, ... }
  extra_options  jsonb not null default '[]'::jsonb,   -- [{ "title": "...", "values": [...] }]
  search_tags    text[] not null default '{}',
  -- Lean denormalised payload for catalog cards (maintained by trigger):
  -- { "colours": [{ id, hex, name_ar, name_en, sku, thumb }] }
  card           jsonb not null default '{"colours": []}'::jsonb,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index products_published_sort_idx on public.products (is_published, sort_order, created_at desc);
create index products_category_idx on public.products (category);
create index products_brand_idx on public.products (brand);
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Product colours (hex inferred client-side from colour name, stored ready)
-- images: { side, front, right, top, sole, rear } → public Storage URLs.
-- Uploaded files follow `<name>.1200.webp` with a `<name>.480.webp` thumb.
-- ---------------------------------------------------------------------
create table public.product_colours (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  name_ar    text not null default '',
  name_en    text not null default '',
  hex        text not null default '#B87333' check (hex ~ '^#[0-9A-Fa-f]{6}$'),
  sku        text not null default '',
  position   smallint not null default 0,
  images     jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index product_colours_product_idx on public.product_colours (product_id, position);
create index product_colours_sku_idx on public.product_colours (sku);

-- ---------------------------------------------------------------------
-- card refresh: one-query catalog, no joins on the buyer side
-- ---------------------------------------------------------------------
create or replace function public.refresh_product_card(p_product_id uuid)
returns void
language sql security definer
set search_path = public
as $$
  update public.products p
     set card = jsonb_build_object(
       'colours',
       coalesce((
         select jsonb_agg(
                  jsonb_build_object(
                    'id', c.id,
                    'hex', c.hex,
                    'name_ar', c.name_ar,
                    'name_en', c.name_en,
                    'sku', c.sku,
                    'thumb', replace(coalesce(c.images ->> 'side', ''), '.1200.webp', '.480.webp')
                  )
                  order by c.position, c.created_at
                )
           from public.product_colours c
          where c.product_id = p_product_id
       ), '[]'::jsonb)
     )
   where p.id = p_product_id;
$$;

revoke all on function public.refresh_product_card(uuid) from public, anon, authenticated;

create or replace function public.product_colours_refresh_card()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    perform public.refresh_product_card(old.product_id);
    return old;
  end if;
  perform public.refresh_product_card(new.product_id);
  if tg_op = 'UPDATE' and old.product_id <> new.product_id then
    perform public.refresh_product_card(old.product_id);
  end if;
  return new;
end $$;

create trigger product_colours_card
  after insert or update or delete on public.product_colours
  for each row execute function public.product_colours_refresh_card();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.admins          enable row level security;
alter table public.brands          enable row level security;
alter table public.products        enable row level security;
alter table public.product_colours enable row level security;

-- Buyers (anon) can only read; writes are revoked at the grant level too.
revoke all on public.admins, public.brands, public.products, public.product_colours from anon;
grant select on public.brands, public.products, public.product_colours to anon, authenticated;
grant insert, update, delete on public.brands, public.products, public.product_colours to authenticated;
revoke insert, update, delete, truncate on public.admins from authenticated;
grant select on public.admins to authenticated;

-- admins: an admin may see their own row (used for session checks)
create policy admins_self_read on public.admins
  for select to authenticated using (user_id = auth.uid());

-- brands
create policy brands_public_read on public.brands
  for select to anon, authenticated using (is_active or public.is_admin());
create policy brands_admin_write on public.brands
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- products
create policy products_public_read on public.products
  for select to anon, authenticated using (is_published or public.is_admin());
create policy products_admin_write on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- product_colours (visible only when the parent product is visible)
create policy product_colours_public_read on public.product_colours
  for select to anon, authenticated using (
    exists (
      select 1 from public.products p
       where p.id = product_id and (p.is_published or public.is_admin())
    )
  );
create policy product_colours_admin_write on public.product_colours
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Storage: product-images (public read via CDN URL, admin-only writes)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 2097152,
        array['image/webp', 'image/jpeg', 'image/png', 'image/svg+xml'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy product_images_admin_select on storage.objects
  for select to authenticated using (bucket_id = 'product-images' and public.is_admin());
create policy product_images_admin_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
create policy product_images_admin_update on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());
create policy product_images_admin_delete on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());
