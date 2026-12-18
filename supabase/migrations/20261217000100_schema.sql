-- ============================================================================
-- Elumaka Zero Emissions Ltd. — Solar E-Commerce & Business Management Platform
-- Migration 1 of 4: extensions, tables, constraints, indexes and triggers
--
-- Conventions
--   * All monetary values are stored in Nigerian Naira (NGN), never in kobo.
--   * Every table is protected by RLS (enabled in 20261217000300_rls.sql).
--   * Rows that belong to a signed-in customer reference public.profiles(id),
--     which is 1:1 with auth.users(id). This also gives PostgREST the foreign
--     keys it needs to embed related rows (orders -> profiles, etc.).
-- ============================================================================

-- gen_random_uuid() and sha256/hmac are built in on PostgreSQL 13+ (Supabase).

-- Human-readable document numbers ------------------------------------------------
create sequence if not exists public.order_number_seq start 1;
create sequence if not exists public.batch_number_seq start 1;

-- Shared updated_at trigger -------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ============================================================================
-- Profiles & roles
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null,
  phone text not null default '',
  address text,
  city text,
  state text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  role text not null check (role in ('customer', 'admin', 'collection_officer')),
  created_at timestamptz not null default now()
);
create index if not exists user_roles_role_idx on public.user_roles (role);

-- New auth users receive a profile and the default customer role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'customer')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- Catalogue
-- ============================================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  parent_id uuid references public.categories (id) on delete set null,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  name text not null,
  slug text not null unique,
  brand text not null,
  model text,
  sku text not null unique,
  short_description text,
  description text not null default '',
  price numeric(14, 2) not null check (price >= 0),
  compare_at_price numeric(14, 2) not null default 0 check (compare_at_price >= 0),
  stock_quantity int not null default 0 check (stock_quantity >= 0),
  low_stock_threshold int not null default 5 check (low_stock_threshold >= 0),
  warranty text,
  is_active boolean not null default true,
  is_featured boolean not null default false,
  sold_count int not null default 0 check (sold_count >= 0),
  -- Maintained by trigger from approved product_reviews (see refresh_product_rating).
  rating_average numeric(3, 2),
  review_count int not null default 0 check (review_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_active_created_idx on public.products (is_active, created_at desc);
create index if not exists products_brand_idx on public.products (brand);
create index if not exists products_price_idx on public.products (price);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url text not null,
  alt text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists product_images_product_idx on public.product_images (product_id, sort_order);

create table if not exists public.product_specs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  label text not null,
  value text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists product_specs_product_idx on public.product_specs (product_id, sort_order);

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  user_name text not null default '',
  rating int not null check (rating between 1 and 5),
  title text,
  body text not null check (char_length(trim(body)) between 1 and 4000),
  is_verified_purchase boolean not null default true,
  status text not null default 'approved' check (status in ('pending', 'approved', 'rejected')),
  moderated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index if not exists product_reviews_product_idx on public.product_reviews (product_id, status);
create index if not exists product_reviews_status_idx on public.product_reviews (status, created_at desc);

-- New reviews always belong to the signed-in author and are published as
-- verified-purchaser reviews. RLS independently enforces can_review_product().
create or replace function public.prepare_product_review()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
begin
  if v_uid is null then
    raise exception 'Please sign in to review this product.';
  end if;

  select nullif(trim(p.full_name), '') into v_name from public.profiles p where p.id = v_uid;

  new.user_id := v_uid;
  new.user_name := coalesce(v_name, 'Verified customer');
  new.title := nullif(trim(coalesce(new.title, '')), '');
  new.status := 'approved';
  new.is_verified_purchase := true;
  new.moderated_at := null;
  new.created_at := now();
  new.updated_at := now();
  return new;
end;
$$;

create trigger product_reviews_prepare
  before insert on public.product_reviews
  for each row execute function public.prepare_product_review();

create or replace function public.refresh_product_rating_for(p_product_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if p_product_id is null then
    return;
  end if;

  update public.products p
  set rating_average = stats.avg_rating,
      review_count = stats.review_count
  from (
    select round(avg(r.rating)::numeric, 1) as avg_rating, count(*)::int as review_count
    from public.product_reviews r
    where r.product_id = p_product_id and r.status = 'approved'
  ) stats
  where p.id = p_product_id;
end;
$$;

create or replace function public.refresh_product_rating()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' then
    perform public.refresh_product_rating_for(old.product_id);
    return old;
  end if;

  perform public.refresh_product_rating_for(new.product_id);
  if tg_op = 'UPDATE' and old.product_id is distinct from new.product_id then
    perform public.refresh_product_rating_for(old.product_id);
  end if;
  return new;
end;
$$;

create trigger product_reviews_rating
  after insert or update of status, rating, product_id or delete on public.product_reviews
  for each row execute function public.refresh_product_rating();

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text,
  description text,
  price_from numeric(14, 2) not null default 0 check (price_from >= 0),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_service_sort_order()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if coalesce(new.sort_order, 0) = 0 then
    select coalesce(max(sort_order), 0) + 1 into new.sort_order from public.services;
  end if;
  return new;
end;
$$;

create trigger services_sort_order
  before insert on public.services
  for each row execute function public.set_service_sort_order();

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default 'null'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 200),
  email text not null check (char_length(trim(email)) between 3 and 200),
  phone text,
  subject text,
  message text not null check (char_length(trim(message)) between 1 and 4000),
  kind text not null default 'contact' check (kind in ('contact', 'service')),
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved')),
  created_at timestamptz not null default now()
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code)),
  type text not null check (type in ('percent', 'fixed')),
  value numeric(14, 2) not null check (value > 0),
  min_subtotal numeric(14, 2) not null default 0 check (min_subtotal >= 0),
  max_discount numeric(14, 2) check (max_discount is null or max_discount > 0),
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- Cart & wishlist
-- ============================================================================
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  quantity int not null check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (cart_id, product_id)
);
create index if not exists cart_items_cart_idx on public.cart_items (cart_id);

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);
create index if not exists wishlist_items_user_idx on public.wishlist_items (user_id);

-- ============================================================================
-- Orders
-- ============================================================================
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique,
  user_id uuid references public.profiles (id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  fulfilment_method text not null check (fulfilment_method in ('pickup', 'delivery')),
  delivery_address text,
  state text,
  city text,
  collection_location text,
  delivery_notes text,
  subtotal numeric(14, 2) not null default 0 check (subtotal >= 0),
  discount_total numeric(14, 2) not null default 0 check (discount_total >= 0),
  delivery_fee numeric(14, 2) not null default 0 check (delivery_fee >= 0),
  total numeric(14, 2) not null default 0 check (total >= 0),
  coupon_code text,
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'partially_approved', 'rejected')),
  order_status text not null default 'pending_payment'
    check (order_status in ('pending_payment', 'placed', 'processing', 'in_transit', 'ready_for_pickup', 'completed', 'cancelled', 'rejected')),
  rejection_reason text,
  placed_at timestamptz not null default now(),
  approved_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders (user_id, created_at desc);
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_approval_idx on public.orders (approval_status);
create index if not exists orders_payment_idx on public.orders (payment_status);

create or replace function public.generate_order_number()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.order_number is null or trim(new.order_number) = '' then
    new.order_number := 'ELM-' || to_char(now(), 'YYYY') || '-' ||
      lpad(nextval('public.order_number_seq')::text, 4, '0');
  end if;
  new.placed_at := coalesce(new.placed_at, now());
  new.created_at := coalesce(new.created_at, now());
  return new;
end;
$$;

create trigger orders_number
  before insert on public.orders
  for each row execute function public.generate_order_number();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  product_name text not null,
  product_brand text,
  product_image text,
  unit_price numeric(14, 2) not null check (unit_price >= 0),
  quantity int not null check (quantity > 0),
  line_total numeric(14, 2) not null check (line_total >= 0),
  approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  created_at timestamptz not null default now()
);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_product_idx on public.order_items (product_id);
create index if not exists order_items_approval_idx on public.order_items (approval_status);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status text not null,
  note text,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists order_status_history_order_idx on public.order_status_history (order_id, created_at desc);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  provider text not null check (provider in ('paystack', 'monnify')),
  reference text not null unique,
  amount numeric(14, 2) not null check (amount >= 0),
  currency text not null default 'NGN' check (currency = 'NGN'),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  paid_at timestamptz,
  provider_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payments_order_idx on public.payments (order_id, created_at desc);
create index if not exists payments_user_idx on public.payments (user_id, created_at desc);
create index if not exists payments_status_idx on public.payments (status, created_at desc);

-- ============================================================================
-- Shipping batches & collection desk
-- ============================================================================
create table if not exists public.shipping_batches (
  id uuid primary key default gen_random_uuid(),
  batch_number text unique,
  name text not null,
  status text not null default 'preparing'
    check (status in ('preparing', 'ready_for_shipment', 'shipped', 'arrived', 'ready_for_pickup', 'completed')),
  shipping_date date,
  expected_arrival_date date,
  actual_arrival_date date,
  origin text,
  destination text,
  collection_location text,
  collection_instructions text,
  max_capacity int not null default 0 check (max_capacity >= 0),
  notes text,
  shipped_at timestamptz,
  ready_for_pickup_at timestamptz,
  completed_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists shipping_batches_status_idx on public.shipping_batches (status);
create index if not exists shipping_batches_created_idx on public.shipping_batches (created_at desc);

create or replace function public.generate_batch_number()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.batch_number is null or trim(new.batch_number) = '' then
    new.batch_number := 'BATCH-' || lpad(nextval('public.batch_number_seq')::text, 3, '0');
  end if;
  new.created_at := coalesce(new.created_at, now());
  return new;
end;
$$;

create trigger shipping_batches_number
  before insert on public.shipping_batches
  for each row execute function public.generate_batch_number();

create table if not exists public.shipping_batch_items (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.shipping_batches (id) on delete cascade,
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  quantity int not null check (quantity > 0),
  collected_quantity int not null default 0 check (collected_quantity >= 0),
  assigned_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (batch_id, order_item_id),
  check (collected_quantity <= quantity)
);
create index if not exists shipping_batch_items_batch_idx on public.shipping_batch_items (batch_id);
create index if not exists shipping_batch_items_order_item_idx on public.shipping_batch_items (order_item_id);

create table if not exists public.batch_status_history (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.shipping_batches (id) on delete cascade,
  status text not null,
  note text,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists batch_status_history_batch_idx on public.batch_status_history (batch_id, created_at desc);

create table if not exists public.collection_records (
  id uuid primary key default gen_random_uuid(),
  collection_reference text not null unique,
  batch_item_id uuid not null references public.shipping_batch_items (id) on delete restrict,
  batch_id uuid not null references public.shipping_batches (id) on delete restrict,
  order_item_id uuid not null references public.order_items (id) on delete restrict,
  quantity int not null check (quantity > 0),
  collected_by text not null check (char_length(trim(collected_by)) between 1 and 200),
  id_type text,
  id_number text,
  authorised_by text not null check (char_length(trim(authorised_by)) between 1 and 200),
  collected_by_staff uuid references public.profiles (id) on delete set null,
  notes text,
  collected_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists collection_records_batch_item_idx on public.collection_records (batch_item_id);
create index if not exists collection_records_order_item_idx on public.collection_records (order_item_id);
create index if not exists collection_records_collected_at_idx on public.collection_records (collected_at desc);

-- ============================================================================
-- Notifications, audit & login activity
-- ============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null default 'system',
  title text not null,
  body text not null,
  link text,
  order_id uuid references public.orders (id) on delete set null,
  batch_id uuid references public.shipping_batches (id) on delete set null,
  dedupe_key text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
create unique index if not exists notifications_dedupe_idx on public.notifications (dedupe_key) where dedupe_key is not null;
create index if not exists notifications_created_idx on public.notifications (created_at desc);

create table if not exists public.login_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  email text,
  status text not null check (status in ('success', 'failed')),
  user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists login_activities_created_idx on public.login_activities (created_at desc);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  change int not null,
  reason text not null default 'manual_adjustment',
  reference text,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists inventory_movements_product_idx on public.inventory_movements (product_id, created_at desc);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  user_name text not null default 'System',
  action text not null,
  entity_type text,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists activity_logs_created_idx on public.activity_logs (created_at desc);
create index if not exists activity_logs_action_idx on public.activity_logs (action);

-- ============================================================================
-- updated_at triggers
-- ============================================================================
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'categories', 'products', 'product_reviews', 'services', 'site_settings',
    'coupons', 'carts', 'orders', 'payments', 'shipping_batches'
  ]
  loop
    execute format('drop trigger if exists %I on public.%I', 'set_updated_at', t);
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      'set_updated_at', t
    );
  end loop;
end;
$$;

-- ============================================================================
-- Backfill profiles/roles for auth users that existed before this migration
-- ============================================================================
insert into public.profiles (id, full_name, email, phone)
select
  u.id,
  coalesce(u.raw_user_meta_data ->> 'full_name', ''),
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data ->> 'phone', '')
from auth.users u
on conflict (id) do nothing;

insert into public.user_roles (user_id, role)
select p.id, 'customer' from public.profiles p
on conflict (user_id) do nothing;
