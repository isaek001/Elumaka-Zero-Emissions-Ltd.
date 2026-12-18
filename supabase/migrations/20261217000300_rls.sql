-- ============================================================================
-- Elumaka Zero Emissions Ltd. — Row Level Security & table privileges
-- Migration 3 of 4
--
-- Model
--   * anon / authenticated read the public storefront (active products,
--     categories, services, approved reviews, images, specs, site settings)
--     and may submit a service request.
--   * Customers read and maintain their own cart, wishlist, profile and
--     notifications; they read their own orders, payments, batches and
--     collection records. All money / stock / shipping / collection state is
--     changed only through the SECURITY DEFINER RPCs (migration 2).
--   * Collection officers (staff) can read the batches, order items, orders
--     and collection records needed by the pickup and collection desk.
--   * Administrators manage the catalogue, customers, orders, batches,
--     settings and reviews directly where the admin UI uses table writes, and
--     through RPCs elsewhere.
--   * Payments, notifications, login activity, inventory movements and
--     activity logs are written only by RPCs / Edge Functions (service role);
--     no client write policies exist for them.
-- ============================================================================

-- Helper used by product_images / product_specs policies: an image or spec is
-- readable when its parent product is visible to the caller (active, or any
-- product for administrators). SECURITY DEFINER avoids recursive RLS checks.
create or replace function public.can_read_product(p_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.products p
    where p.id = p_product_id and (p.is_active or public.is_admin())
  );
$$;

revoke all on function public.can_read_product(uuid) from public;
grant execute on function public.can_read_product(uuid) to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- Enable RLS on every table in the public schema
-- ----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'user_roles', 'categories', 'products', 'product_images', 'product_specs',
    'product_reviews', 'services', 'site_settings', 'service_requests', 'coupons',
    'carts', 'cart_items', 'wishlist_items', 'orders', 'order_items', 'order_status_history',
    'payments', 'shipping_batches', 'shipping_batch_items', 'batch_status_history',
    'collection_records', 'notifications', 'login_activities', 'inventory_movements',
    'activity_logs'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- ============================================================================
-- Profiles & roles
-- ============================================================================
drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_own_or_admin on public.profiles;
create policy profiles_update_own_or_admin on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists user_roles_select_own_or_admin on public.user_roles;
create policy user_roles_select_own_or_admin on public.user_roles
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Roles are only changed through the admin-set-role Edge Function, which calls
-- public.set_user_role() as the service role. No client write policies exist.

-- ============================================================================
-- Storefront catalogue
-- ============================================================================
drop policy if exists categories_read on public.categories;
create policy categories_read on public.categories
  for select to anon, authenticated
  using (is_active or public.is_admin());

drop policy if exists categories_admin_insert on public.categories;
create policy categories_admin_insert on public.categories
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists categories_admin_update on public.categories;
create policy categories_admin_update on public.categories
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists categories_admin_delete on public.categories;
create policy categories_admin_delete on public.categories
  for delete to authenticated
  using (public.is_admin());

drop policy if exists products_read on public.products;
create policy products_read on public.products
  for select to anon, authenticated
  using (is_active or public.is_admin());

drop policy if exists products_admin_insert on public.products;
create policy products_admin_insert on public.products
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists products_admin_update on public.products;
create policy products_admin_update on public.products
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists products_admin_delete on public.products;
create policy products_admin_delete on public.products
  for delete to authenticated
  using (public.is_admin());

drop policy if exists product_images_read on public.product_images;
create policy product_images_read on public.product_images
  for select to anon, authenticated
  using (public.can_read_product(product_id));

drop policy if exists product_images_admin_insert on public.product_images;
create policy product_images_admin_insert on public.product_images
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists product_images_admin_update on public.product_images;
create policy product_images_admin_update on public.product_images
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists product_images_admin_delete on public.product_images;
create policy product_images_admin_delete on public.product_images
  for delete to authenticated
  using (public.is_admin());

drop policy if exists product_specs_read on public.product_specs;
create policy product_specs_read on public.product_specs
  for select to anon, authenticated
  using (public.can_read_product(product_id));

drop policy if exists product_specs_admin_insert on public.product_specs;
create policy product_specs_admin_insert on public.product_specs
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists product_specs_admin_update on public.product_specs;
create policy product_specs_admin_update on public.product_specs
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists product_specs_admin_delete on public.product_specs;
create policy product_specs_admin_delete on public.product_specs
  for delete to authenticated
  using (public.is_admin());

-- Approved reviews are public. Authors can see their own; admins see all.
drop policy if exists product_reviews_read on public.product_reviews;
create policy product_reviews_read on public.product_reviews
  for select to anon, authenticated
  using (status = 'approved' or user_id = auth.uid() or public.is_admin());

-- Reviews can only be written by signed-in verified purchasers. The
-- prepare_product_review trigger stamps user_id / user_name / status.
drop policy if exists product_reviews_insert_verified on public.product_reviews;
create policy product_reviews_insert_verified on public.product_reviews
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and coalesce((public.can_review_product(product_id) ->> 'allowed')::boolean, false)
  );

drop policy if exists product_reviews_admin_update on public.product_reviews;
create policy product_reviews_admin_update on public.product_reviews
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists product_reviews_admin_delete on public.product_reviews;
create policy product_reviews_admin_delete on public.product_reviews
  for delete to authenticated
  using (public.is_admin());

drop policy if exists services_read on public.services;
create policy services_read on public.services
  for select to anon, authenticated
  using (is_active or public.is_admin());

drop policy if exists services_admin_insert on public.services;
create policy services_admin_insert on public.services
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists services_admin_update on public.services;
create policy services_admin_update on public.services
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists services_admin_delete on public.services;
create policy services_admin_delete on public.services
  for delete to authenticated
  using (public.is_admin());

-- Site settings are readable by everyone (the storefront needs contact
-- details, fees, FAQs, etc.). Only administrators can change them.
drop policy if exists site_settings_read on public.site_settings;
create policy site_settings_read on public.site_settings
  for select to anon, authenticated
  using (true);

drop policy if exists site_settings_admin_insert on public.site_settings;
create policy site_settings_admin_insert on public.site_settings
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists site_settings_admin_update on public.site_settings;
create policy site_settings_admin_update on public.site_settings
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists site_settings_admin_delete on public.site_settings;
create policy site_settings_admin_delete on public.site_settings
  for delete to authenticated
  using (public.is_admin());

-- Anyone (including visitors) can send a contact / service request; requests
-- always start as 'new' and cannot be read back without admin access.
drop policy if exists service_requests_public_insert on public.service_requests;
create policy service_requests_public_insert on public.service_requests
  for insert to anon, authenticated
  with check (status = 'new' and kind in ('contact', 'service'));

drop policy if exists service_requests_admin_read on public.service_requests;
create policy service_requests_admin_read on public.service_requests
  for select to authenticated
  using (public.is_admin());

drop policy if exists service_requests_admin_update on public.service_requests;
create policy service_requests_admin_update on public.service_requests
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists service_requests_admin_delete on public.service_requests;
create policy service_requests_admin_delete on public.service_requests
  for delete to authenticated
  using (public.is_admin());

-- Coupons are validated through validate_coupon(); never readable by clients.
drop policy if exists coupons_admin_all on public.coupons;
create policy coupons_admin_all on public.coupons
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- Cart & wishlist
-- ============================================================================
drop policy if exists carts_select_own on public.carts;
create policy carts_select_own on public.carts
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists carts_insert_own on public.carts;
create policy carts_insert_own on public.carts
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists carts_update_own on public.carts;
create policy carts_update_own on public.carts
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists carts_delete_own on public.carts;
create policy carts_delete_own on public.carts
  for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists cart_items_select_own on public.cart_items;
create policy cart_items_select_own on public.cart_items
  for select to authenticated
  using (public.user_owns_cart(cart_id) or public.is_admin());

drop policy if exists cart_items_insert_own on public.cart_items;
create policy cart_items_insert_own on public.cart_items
  for insert to authenticated
  with check (
    public.user_owns_cart(cart_id)
    and exists (select 1 from public.products p where p.id = product_id)
  );

drop policy if exists cart_items_update_own on public.cart_items;
create policy cart_items_update_own on public.cart_items
  for update to authenticated
  using (public.user_owns_cart(cart_id))
  with check (public.user_owns_cart(cart_id));

drop policy if exists cart_items_delete_own on public.cart_items;
create policy cart_items_delete_own on public.cart_items
  for delete to authenticated
  using (public.user_owns_cart(cart_id));

drop policy if exists wishlist_items_select_own on public.wishlist_items;
create policy wishlist_items_select_own on public.wishlist_items
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists wishlist_items_insert_own on public.wishlist_items;
create policy wishlist_items_insert_own on public.wishlist_items
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.products p where p.id = product_id)
  );

drop policy if exists wishlist_items_delete_own on public.wishlist_items;
create policy wishlist_items_delete_own on public.wishlist_items
  for delete to authenticated
  using (user_id = auth.uid());

-- ============================================================================
-- Orders, payments & history (written only through RPCs / Edge Functions)
-- ============================================================================
drop policy if exists orders_select_access on public.orders;
create policy orders_select_access on public.orders
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.staff_can_view_order(id)
  );

drop policy if exists order_items_select_access on public.order_items;
create policy order_items_select_access on public.order_items
  for select to authenticated
  using (
    public.user_owns_order(order_id)
    or public.is_admin()
    or public.staff_can_view_order_item(id)
  );

drop policy if exists order_status_history_select_access on public.order_status_history;
create policy order_status_history_select_access on public.order_status_history
  for select to authenticated
  using (public.user_owns_order(order_id) or public.is_admin());

drop policy if exists payments_select_access on public.payments;
create policy payments_select_access on public.payments
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.user_owns_order(order_id)
    or public.is_admin()
  );

-- ============================================================================
-- Shipping batches & collection desk
-- ============================================================================
drop policy if exists shipping_batches_select_access on public.shipping_batches;
create policy shipping_batches_select_access on public.shipping_batches
  for select to authenticated
  using (
    public.is_admin()
    or public.user_owns_batch(id)
    or public.staff_can_view_batch(id)
  );

drop policy if exists shipping_batches_admin_insert on public.shipping_batches;
create policy shipping_batches_admin_insert on public.shipping_batches
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists shipping_batches_admin_update on public.shipping_batches;
create policy shipping_batches_admin_update on public.shipping_batches
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists shipping_batches_admin_delete on public.shipping_batches;
create policy shipping_batches_admin_delete on public.shipping_batches
  for delete to authenticated
  using (public.is_admin());

drop policy if exists shipping_batch_items_select_access on public.shipping_batch_items;
create policy shipping_batch_items_select_access on public.shipping_batch_items
  for select to authenticated
  using (
    public.is_admin()
    or public.user_owns_batch(batch_id)
    or public.staff_can_view_batch(batch_id)
  );

drop policy if exists shipping_batch_items_admin_insert on public.shipping_batch_items;
create policy shipping_batch_items_admin_insert on public.shipping_batch_items
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists shipping_batch_items_admin_update on public.shipping_batch_items;
create policy shipping_batch_items_admin_update on public.shipping_batch_items
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists shipping_batch_items_admin_delete on public.shipping_batch_items;
create policy shipping_batch_items_admin_delete on public.shipping_batch_items
  for delete to authenticated
  using (public.is_admin());

drop policy if exists batch_status_history_select_access on public.batch_status_history;
create policy batch_status_history_select_access on public.batch_status_history
  for select to authenticated
  using (
    public.is_admin()
    or public.user_owns_batch(batch_id)
    or public.staff_can_view_batch(batch_id)
  );

-- Collection records are visible to the customer who owns the order item, to
-- any staff member, and to administrators. They are written only by
-- record_collection().
drop policy if exists collection_records_select_access on public.collection_records;
create policy collection_records_select_access on public.collection_records
  for select to authenticated
  using (
    public.is_admin()
    or public.is_staff()
    or public.user_owns_order_item(order_item_id)
  );

-- ============================================================================
-- Notifications, login activity, inventory movements & audit trail
-- ============================================================================
drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Customers can only toggle is_read; column privileges below enforce that.
drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists login_activities_admin_read on public.login_activities;
create policy login_activities_admin_read on public.login_activities
  for select to authenticated
  using (public.is_admin());

drop policy if exists inventory_movements_admin_read on public.inventory_movements;
create policy inventory_movements_admin_read on public.inventory_movements
  for select to authenticated
  using (public.is_admin());

drop policy if exists activity_logs_admin_read on public.activity_logs;
create policy activity_logs_admin_read on public.activity_logs
  for select to authenticated
  using (public.is_admin());

-- ============================================================================
-- Table, sequence and function privileges
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;

-- Anonymous visitors: public storefront reads + submitting a service request.
grant select on
  public.categories,
  public.products,
  public.product_images,
  public.product_specs,
  public.product_reviews,
  public.services,
  public.site_settings
to anon;
grant insert (name, email, phone, subject, message, kind) on public.service_requests to anon;

-- Signed-in users get table privileges scoped by the RLS policies above.
-- (This mirrors Supabase's default grants, stated explicitly so the schema
-- also works on a plain PostgreSQL instance.)
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant insert (name, email, phone, subject, message, kind) on public.service_requests to authenticated;

-- Profile updates are limited to editable profile columns (never id, email or
-- created_at). Notification updates are limited to the is_read flag.
revoke update on public.profiles from authenticated;
grant update (full_name, phone, address, city, state, updated_at) on public.profiles to authenticated;

revoke update on public.notifications from authenticated;
grant update (is_read) on public.notifications to authenticated;

-- Trusted server code (Edge Functions, service-role scripts) bypasses RLS.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select, update on all sequences in schema public to service_role;

-- ============================================================================
-- Realtime: publish notification changes so the bell updates live
-- ============================================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
     ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;
