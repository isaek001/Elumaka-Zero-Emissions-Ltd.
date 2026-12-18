-- ============================================================================
-- Elumaka Zero Emissions Ltd. — Business logic (RPC functions)
-- Migration 2 of 4: helpers and the server-side workflows called by the app
-- and by the Edge Functions.
--
-- Security model
--   * Functions are SECURITY DEFINER so they can update stock, orders, batches
--     and collections atomically while bypassing RLS. They re-implement every
--     authorisation and business rule from the client contract.
--   * Functions that callers reach through PostgREST (`/rpc/...`) check
--     auth.uid() / roles themselves. Their EXECUTE privilege is granted to
--     `authenticated` only (see the privilege section at the bottom).
--   * Service-role functions (settle_payment, fail_payment, set_user_role)
--     are executable by `service_role` only and are called from Edge
--     Functions after the caller / webhook has been verified.
-- ============================================================================

-- ============================================================================
-- 1. Internal helpers
-- ============================================================================
create or replace function public.has_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = p_role
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.has_role('admin');
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.has_role('admin') or public.has_role('collection_officer');
$$;

-- Reads a site_settings value regardless of whether it is stored as a JSON
-- string, number, boolean, object or array.
create or replace function public._setting_text(p_key text)
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select nullif(value #>> '{}', '') from public.site_settings where key = p_key;
$$;

create or replace function public._setting_numeric(p_key text, p_default numeric)
returns numeric
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    (select nullif(value #>> '{}', '')::numeric from public.site_settings where key = p_key),
    p_default
  );
$$;

-- Inserts a customer notification unless the same dedupe_key already exists.
create or replace function public._notify(
  p_user_id uuid,
  p_type text,
  p_title text,
  p_body text,
  p_link text default null,
  p_order_id uuid default null,
  p_batch_id uuid default null,
  p_dedupe_key text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
begin
  if p_user_id is null then
    return null;
  end if;

  if p_dedupe_key is not null
     and exists (select 1 from public.notifications where dedupe_key = p_dedupe_key) then
    return null;
  end if;

  begin
    insert into public.notifications (user_id, type, title, body, link, order_id, batch_id, dedupe_key)
    values (p_user_id, p_type, p_title, p_body, p_link, p_order_id, p_batch_id, p_dedupe_key)
    returning id into v_id;
  exception when unique_violation then
    -- A concurrent transaction inserted the same dedupe_key first.
    return null;
  end;

  return v_id;
end;
$$;

create or replace function public._log_activity(
  p_user uuid,
  p_action text,
  p_entity_type text,
  p_entity_id text,
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text;
begin
  if p_user is not null then
    select nullif(trim(p.full_name), '') into v_name from public.profiles p where p.id = p_user;
  end if;

  insert into public.activity_logs (user_id, user_name, action, entity_type, entity_id, details)
  values (p_user, coalesce(v_name, 'System'), p_action, p_entity_type, p_entity_id, coalesce(p_details, '{}'::jsonb));
end;
$$;

-- ----------------------------------------------------------------------------
-- RLS helper functions (used by policies in migration 3; they never recurse
-- into RLS because they are SECURITY DEFINER).
-- ----------------------------------------------------------------------------
create or replace function public.user_owns_cart(p_cart_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.carts c where c.id = p_cart_id and c.user_id = auth.uid()
  );
$$;

create or replace function public.user_owns_order(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.orders o where o.id = p_order_id and o.user_id = auth.uid()
  );
$$;

create or replace function public.user_owns_order_item(p_order_item_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where oi.id = p_order_item_id and o.user_id = auth.uid()
  );
$$;

create or replace function public.user_owns_batch(p_batch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.shipping_batch_items bi
    join public.order_items oi on oi.id = bi.order_item_id
    join public.orders o on o.id = oi.order_id
    where bi.batch_id = p_batch_id and o.user_id = auth.uid()
  );
$$;

create or replace function public.user_owns_batch_item(p_batch_item_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.shipping_batch_items bi
    join public.order_items oi on oi.id = bi.order_item_id
    join public.orders o on o.id = oi.order_id
    where bi.id = p_batch_item_id and o.user_id = auth.uid()
  );
$$;

-- Staff (admin or collection officer) at the pickup desk may see batches that
-- have arrived / are ready for pickup, plus batches that already have
-- collection records (so the collection-records page keeps working).
create or replace function public.staff_can_view_batch(p_batch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_staff() and exists (
    select 1 from public.shipping_batches b
    where b.id = p_batch_id
      and (
        b.status in ('arrived', 'ready_for_pickup')
        or exists (select 1 from public.collection_records cr where cr.batch_id = b.id)
      )
  );
$$;

create or replace function public.staff_can_view_order_item(p_order_item_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_staff() and (
    exists (
      select 1
      from public.shipping_batch_items bi
      join public.shipping_batches b on b.id = bi.batch_id
      where bi.order_item_id = p_order_item_id
        and b.status in ('arrived', 'ready_for_pickup')
    )
    or exists (
      select 1 from public.collection_records cr where cr.order_item_id = p_order_item_id
    )
  );
$$;

create or replace function public.staff_can_view_order(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_staff() and exists (
    select 1 from public.order_items oi
    where oi.order_id = p_order_id
      and public.staff_can_view_order_item(oi.id)
  );
$$;

-- ============================================================================
-- 2. Client-callable helpers
-- ============================================================================

-- Public activity logger used by the storefront (cart/wishlist events). The
-- acting user is always taken from the JWT, never from the payload.
create or replace function public.log_activity(
  p_action text,
  p_entity_type text default null,
  p_entity_id text default null,
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Please sign in to continue.';
  end if;
  if nullif(trim(coalesce(p_action, '')), '') is null then
    raise exception 'An action name is required.';
  end if;

  perform public._log_activity(auth.uid(), left(trim(p_action), 80), p_entity_type, p_entity_id, coalesce(p_details, '{}'::jsonb));
end;
$$;

-- Called by the app right after a successful password sign-in.
create or replace function public.record_login_activity(p_status text default 'success')
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_agent text;
begin
  if v_uid is null then
    return;
  end if;

  select nullif(p.email, '') into v_email from public.profiles p where p.id = v_uid;

  begin
    v_agent := (current_setting('request.headers', true)::jsonb) ->> 'user-agent';
  exception when others then
    v_agent := null;
  end;

  insert into public.login_activities (user_id, email, status, user_agent)
  values (v_uid, v_email, case when p_status = 'failed' then 'failed' else 'success' end, left(v_agent, 400));
end;
$$;

create or replace function public.validate_coupon(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_coupon public.coupons%rowtype;
  v_code text := upper(trim(coalesce(p_code, '')));
begin
  if auth.uid() is null then
    raise exception 'Please sign in to continue.';
  end if;

  select * into v_coupon from public.coupons where code = v_code and is_active = true;
  if not found then
    raise exception 'This discount code is not valid.';
  end if;
  if v_coupon.expires_at is not null and v_coupon.expires_at < now() then
    raise exception 'This discount code has expired.';
  end if;

  return to_jsonb(v_coupon);
end;
$$;

create or replace function public.can_review_product(p_product_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_purchased boolean;
  v_existing boolean;
begin
  if v_uid is null then
    return jsonb_build_object('allowed', false, 'reason', 'Sign in to review this product.');
  end if;

  select exists (
    select 1
    from public.orders o
    join public.order_items oi on oi.order_id = o.id
    where o.user_id = v_uid
      and o.payment_status = 'paid'
      and oi.product_id = p_product_id
      and oi.approval_status <> 'rejected'
  ) into v_purchased;

  if not v_purchased then
    return jsonb_build_object('allowed', false, 'reason', 'Reviews are limited to verified purchasers.');
  end if;

  select exists (
    select 1 from public.product_reviews r
    where r.product_id = p_product_id and r.user_id = v_uid
  ) into v_existing;

  if v_existing then
    return jsonb_build_object('allowed', false, 'reason', 'You have already reviewed this product.');
  end if;

  return jsonb_build_object('allowed', true);
end;
$$;

-- ============================================================================
-- 3. Orders
-- ============================================================================
create or replace function public.place_order(p_customer jsonb)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_cart_id uuid;
  v_item record;
  v_subtotal numeric(14, 2) := 0;
  v_discount numeric(14, 2) := 0;
  v_delivery_fee numeric(14, 2) := 0;
  v_total numeric(14, 2) := 0;
  v_coupon public.coupons%rowtype;
  v_coupon_code text;
  v_coupon_applied boolean := false;
  v_fulfilment text;
  v_order_id uuid;
  v_order_number text;
  v_item_count int;
begin
  if v_uid is null then
    raise exception 'Please sign in to continue.';
  end if;
  if p_customer is null or jsonb_typeof(p_customer) <> 'object' then
    raise exception 'Checkout details are required.';
  end if;

  v_fulfilment := coalesce(nullif(trim(coalesce(p_customer ->> 'fulfilment_method', '')), ''), 'pickup');
  if v_fulfilment not in ('pickup', 'delivery') then
    raise exception 'Choose a delivery or pickup option.';
  end if;

  select c.id into v_cart_id from public.carts c where c.user_id = v_uid;
  if v_cart_id is null or not exists (select 1 from public.cart_items ci where ci.cart_id = v_cart_id) then
    raise exception 'Your cart is empty.';
  end if;

  -- Lock each product row and validate availability before touching stock.
  for v_item in
    select
      ci.quantity,
      p.id as product_id,
      p.name,
      p.price,
      p.stock_quantity,
      p.is_active
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    where ci.cart_id = v_cart_id
    order by ci.created_at, ci.id
    for update of p
  loop
    if not v_item.is_active then
      raise exception '% is no longer available.', v_item.name;
    end if;
    if v_item.stock_quantity < v_item.quantity then
      raise exception 'Only % units of % are available.', v_item.stock_quantity, v_item.name;
    end if;
    v_subtotal := v_subtotal + (v_item.price * v_item.quantity);
  end loop;

  -- Discount code (invalid / ineligible codes are ignored, never fatal).
  v_coupon_code := nullif(upper(trim(coalesce(p_customer ->> 'coupon_code', ''))), '');
  if v_coupon_code is not null then
    select * into v_coupon from public.coupons where code = v_coupon_code and is_active = true;
    if found
       and v_subtotal >= coalesce(v_coupon.min_subtotal, 0)
       and (v_coupon.expires_at is null or v_coupon.expires_at > now()) then
      if v_coupon.type = 'percent' then
        v_discount := round(v_subtotal * v_coupon.value / 100.0);
      else
        v_discount := v_coupon.value;
      end if;
      if v_coupon.max_discount is not null then
        v_discount := least(v_discount, v_coupon.max_discount);
      end if;
      v_discount := least(v_discount, v_subtotal);
      v_coupon_applied := true;
    else
      v_coupon_code := null;
    end if;
  end if;

  if v_fulfilment = 'delivery'
     and (v_subtotal - v_discount) < public._setting_numeric('free_delivery_threshold', 1500000) then
    v_delivery_fee := public._setting_numeric('delivery_fee', 25000);
  end if;

  v_total := greatest(v_subtotal - v_discount + v_delivery_fee, 0);

  insert into public.orders (
    user_id, customer_name, customer_email, customer_phone, fulfilment_method,
    delivery_address, state, city, collection_location, delivery_notes,
    subtotal, discount_total, delivery_fee, total, coupon_code,
    payment_status, approval_status, order_status, placed_at
  ) values (
    v_uid,
    coalesce(nullif(trim(coalesce(p_customer ->> 'customer_name', '')), ''), 'Customer'),
    coalesce(trim(coalesce(p_customer ->> 'customer_email', '')), ''),
    coalesce(trim(coalesce(p_customer ->> 'customer_phone', '')), ''),
    v_fulfilment,
    nullif(trim(coalesce(p_customer ->> 'delivery_address', '')), ''),
    nullif(trim(coalesce(p_customer ->> 'state', '')), ''),
    nullif(trim(coalesce(p_customer ->> 'city', '')), ''),
    nullif(trim(coalesce(p_customer ->> 'collection_location', '')), ''),
    nullif(trim(coalesce(p_customer ->> 'delivery_notes', '')), ''),
    v_subtotal, v_discount, v_delivery_fee, v_total,
    case when v_coupon_applied then v_coupon.code else null end,
    'pending', 'pending', 'pending_payment', now()
  )
  returning id, order_number into v_order_id, v_order_number;

  -- Create order lines, reserve stock and record inventory movements.
  for v_item in
    select
      ci.quantity,
      p.id as product_id,
      p.name,
      p.brand,
      p.price,
      (select pi.url from public.product_images pi where pi.product_id = p.id order by pi.sort_order, pi.created_at limit 1) as image_url
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    where ci.cart_id = v_cart_id
    order by ci.created_at, ci.id
  loop
    insert into public.order_items (
      order_id, product_id, product_name, product_brand, product_image,
      unit_price, quantity, line_total, approval_status
    ) values (
      v_order_id, v_item.product_id, v_item.name, v_item.brand, v_item.image_url,
      v_item.price, v_item.quantity, v_item.price * v_item.quantity, 'pending'
    );

    update public.products
    set stock_quantity = stock_quantity - v_item.quantity
    where id = v_item.product_id;

    insert into public.inventory_movements (product_id, change, reason, reference, created_by)
    values (v_item.product_id, -v_item.quantity, 'reserved_for_order', v_order_number, v_uid);
  end loop;

  select count(*) into v_item_count from public.order_items where order_id = v_order_id;

  insert into public.order_status_history (order_id, status, note, created_by)
  values (v_order_id, 'pending_payment', 'Order placed, awaiting payment', v_uid);

  delete from public.cart_items where cart_id = v_cart_id;

  perform public._notify(
    v_uid, 'order_placed', 'Order placed',
    format('Order %s has been created. Complete payment to have it reviewed.', v_order_number),
    format('/account/orders/%s', v_order_id), v_order_id, null, null
  );
  perform public._log_activity(v_uid, 'order_placed', 'order', v_order_id::text,
    jsonb_build_object('total', v_total, 'items', v_item_count));

  return v_order_id;
end;
$$;

create or replace function public.cancel_order(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_order public.orders%rowtype;
  v_item public.order_items%rowtype;
begin
  if v_uid is null then
    raise exception 'Please sign in to continue.';
  end if;

  select * into v_order from public.orders
  where id = p_order_id and user_id = v_uid
  for update;

  if not found then
    raise exception 'Order not found.';
  end if;
  if v_order.payment_status = 'paid' then
    raise exception 'Paid orders cannot be cancelled here. Please contact support.';
  end if;
  if v_order.order_status not in ('pending_payment', 'placed') then
    raise exception 'This order can no longer be cancelled.';
  end if;

  update public.orders
  set order_status = 'cancelled',
      approval_status = 'rejected',
      rejection_reason = 'Cancelled by customer'
  where id = v_order.id;

  for v_item in
    select * from public.order_items
    where order_id = v_order.id and approval_status <> 'rejected'
    for update
  loop
    update public.order_items
    set approval_status = 'rejected', rejection_reason = 'Cancelled by customer'
    where id = v_item.id;

    update public.products
    set stock_quantity = stock_quantity + v_item.quantity
    where id = v_item.product_id;

    insert into public.inventory_movements (product_id, change, reason, reference, created_by)
    values (v_item.product_id, v_item.quantity, 'order_cancelled', v_order.order_number, v_uid);
  end loop;

  insert into public.order_status_history (order_id, status, note, created_by)
  values (v_order.id, 'cancelled', 'Cancelled by customer', v_uid);

  perform public._log_activity(v_uid, 'order_cancelled', 'order', v_order.id::text, '{}'::jsonb);

  return jsonb_build_object('id', v_order.id, 'order_number', v_order.order_number, 'order_status', 'cancelled');
end;
$$;

create or replace function public.order_status_counts()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;

  select jsonb_build_object(
    'all', count(*),
    'pending', count(*) filter (where approval_status = 'pending'),
    'approved', count(*) filter (where approval_status = 'approved'),
    'rejected', count(*) filter (where approval_status = 'rejected')
  ) into v_result
  from public.orders;

  return v_result;
end;
$$;

create or replace function public.approve_order(p_order_id uuid, p_item_ids uuid[] default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin uuid := auth.uid();
  v_order public.orders%rowtype;
  v_updated int;
  v_remaining int;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found.';
  end if;
  if v_order.payment_status <> 'paid' then
    raise exception 'Payment must be verified before an order can be approved.';
  end if;
  if v_order.order_status in ('cancelled', 'rejected') then
    raise exception 'This order can no longer be approved.';
  end if;
  if v_order.approval_status = 'approved' then
    return jsonb_build_object('approved', true, 'alreadyApproved', true);
  end if;

  update public.order_items
  set approval_status = 'approved', rejection_reason = null
  where order_id = p_order_id
    and approval_status = 'pending'
    and (p_item_ids is null or id = any(p_item_ids));
  get diagnostics v_updated = row_count;

  if v_updated = 0 then
    raise exception 'No eligible items to approve.';
  end if;

  select count(*) into v_remaining
  from public.order_items
  where order_id = p_order_id and approval_status = 'pending';

  update public.orders
  set approval_status = case when v_remaining > 0 then 'partially_approved' else 'approved' end,
      order_status = 'processing',
      approved_at = now()
  where id = p_order_id;

  insert into public.order_status_history (order_id, status, note, created_by)
  values (p_order_id, 'approved', case when v_remaining > 0 then 'Partially approved' else 'Order approved' end, v_admin);

  perform public._notify(
    v_order.user_id, 'order_approved', 'Order approved',
    format('Order %s has been approved and will be assigned to a shipping batch.', v_order.order_number),
    format('/account/orders/%s', v_order.id), v_order.id, null, 'approved:' || p_order_id::text
  );
  perform public._log_activity(v_admin, 'order_approved', 'order', p_order_id::text, '{}'::jsonb);

  return jsonb_build_object('approved', true, 'partial', v_remaining > 0);
end;
$$;

create or replace function public.reject_order(p_order_id uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin uuid := auth.uid();
  v_order public.orders%rowtype;
  v_item public.order_items%rowtype;
  v_reason text := trim(coalesce(p_reason, ''));
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  if char_length(v_reason) < 5 then
    raise exception 'Provide a rejection reason.';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found.';
  end if;
  if v_order.order_status in ('shipped', 'completed') then
    raise exception 'An order that has shipped cannot be rejected.';
  end if;
  if v_order.order_status in ('cancelled', 'rejected') then
    raise exception 'This order has already been closed.';
  end if;

  update public.orders
  set approval_status = 'rejected',
      order_status = 'rejected',
      rejection_reason = v_reason
  where id = p_order_id;

  -- Only items that were still pending are rejected and returned to stock.
  -- Items already approved (or already rejected elsewhere) are left alone so
  -- stock can never be restored twice.
  for v_item in
    select * from public.order_items
    where order_id = p_order_id and approval_status = 'pending'
    for update
  loop
    update public.order_items
    set approval_status = 'rejected', rejection_reason = v_reason
    where id = v_item.id;

    update public.products
    set stock_quantity = stock_quantity + v_item.quantity
    where id = v_item.product_id;

    insert into public.inventory_movements (product_id, change, reason, reference, created_by)
    values (v_item.product_id, v_item.quantity, 'order_rejected', v_order.order_number, v_admin);
  end loop;

  insert into public.order_status_history (order_id, status, note, created_by)
  values (p_order_id, 'rejected', v_reason, v_admin);

  perform public._notify(
    v_order.user_id, 'order_rejected', 'Order rejected',
    format('Order %s was rejected. Reason: %s', v_order.order_number, v_reason),
    format('/account/orders/%s', v_order.id), v_order.id, null, 'rejected:' || p_order_id::text
  );
  perform public._log_activity(v_admin, 'order_rejected', 'order', p_order_id::text, jsonb_build_object('reason', v_reason));

  return jsonb_build_object('rejected', true);
end;
$$;

-- ============================================================================
-- 4. Shipping batches & collections
-- ============================================================================
create or replace function public.assign_batch_items(p_batch_id uuid, p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin uuid := auth.uid();
  v_batch public.shipping_batches%rowtype;
  v_current int;
  v_incoming int := 0;
  v_item jsonb;
  v_oi public.order_items%rowtype;
  v_order public.orders%rowtype;
  v_qty numeric;
  v_qty_int int;
  v_already int;
  v_remaining int;
  v_existing_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;

  select * into v_batch from public.shipping_batches where id = p_batch_id for update;
  if not found then
    raise exception 'Batch not found.';
  end if;
  if v_batch.status not in ('preparing', 'ready_for_shipment') then
    raise exception 'Products can only be assigned to a batch that has not shipped.';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Select at least one product to assign.';
  end if;

  -- Validate every requested quantity and total the incoming units first so
  -- capacity is checked before any row is touched.
  for v_item in select value from jsonb_array_elements(p_items) loop
    begin
      v_qty := (v_item ->> 'quantity')::numeric;
    exception when others then
      raise exception 'Quantities must be positive whole numbers.';
    end;
    if v_qty is null or v_qty <> trunc(v_qty) or v_qty <= 0 or v_qty > 2147483647 then
      raise exception 'Quantities must be positive whole numbers.';
    end if;
    v_qty_int := v_qty::int;
    v_incoming := v_incoming + v_qty_int;
  end loop;

  select coalesce(sum(quantity), 0) into v_current
  from public.shipping_batch_items where batch_id = p_batch_id;

  if v_current + v_incoming > v_batch.max_capacity then
    raise exception 'This batch has % units of remaining capacity.', greatest(v_batch.max_capacity - v_current, 0);
  end if;

  for v_item in select value from jsonb_array_elements(p_items) loop
    if nullif(trim(coalesce(v_item ->> 'order_item_id', '')), '') is null then
      raise exception 'Order item not found.';
    end if;
    begin
      select * into v_oi from public.order_items
      where id = (v_item ->> 'order_item_id')::uuid
      for update;
    exception when invalid_text_representation then
      raise exception 'Order item not found.';
    end;
    if not found then
      raise exception 'Order item not found.';
    end if;
    if v_oi.approval_status <> 'approved' then
      raise exception '% is not approved for shipping.', v_oi.product_name;
    end if;

    v_qty_int := ((v_item ->> 'quantity')::numeric)::int;

    select coalesce(sum(quantity), 0) into v_already
    from public.shipping_batch_items where order_item_id = v_oi.id;

    if v_already + v_qty_int > v_oi.quantity then
      v_remaining := greatest(v_oi.quantity - v_already, 0);
      raise exception 'Cannot assign % of %: only % units remain unassigned.', v_qty_int, v_oi.product_name, v_remaining;
    end if;

    select bi.id into v_existing_id
    from public.shipping_batch_items bi
    where bi.batch_id = p_batch_id and bi.order_item_id = v_oi.id;

    if v_existing_id is not null then
      update public.shipping_batch_items
      set quantity = quantity + v_qty_int
      where id = v_existing_id;
    else
      insert into public.shipping_batch_items (batch_id, order_item_id, quantity)
      values (p_batch_id, v_oi.id, v_qty_int);
    end if;

    select * into v_order from public.orders where id = v_oi.order_id;
    perform public._notify(
      v_order.user_id, 'batch_assigned', 'Assigned to a shipping batch',
      format('%s × %s from order %s has been assigned to %s.', v_qty_int, v_oi.product_name, v_order.order_number, v_batch.batch_number),
      '/account/purchases', v_order.id, p_batch_id,
      'assigned:' || p_batch_id::text || ':' || v_oi.id::text
    );
  end loop;

  -- Adding units to a batch that was marked ready sends it back to preparing.
  if v_batch.status = 'ready_for_shipment' then
    update public.shipping_batches set status = 'preparing' where id = p_batch_id;
    v_batch.status := 'preparing';
  end if;

  insert into public.batch_status_history (batch_id, status, note, created_by)
  values (p_batch_id, v_batch.status, format('%s unit(s) assigned', v_incoming), v_admin);

  perform public._log_activity(v_admin, 'batch_items_assigned', 'batch', p_batch_id::text, jsonb_build_object('quantity', v_incoming));

  return jsonb_build_object('assigned', v_incoming, 'status', v_batch.status);
end;
$$;

create or replace function public.remove_batch_item(p_batch_item_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin uuid := auth.uid();
  v_batch_item public.shipping_batch_items%rowtype;
  v_batch public.shipping_batches%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;

  select * into v_batch_item from public.shipping_batch_items where id = p_batch_item_id for update;
  if not found then
    raise exception 'Batch assignment not found.';
  end if;

  select * into v_batch from public.shipping_batches where id = v_batch_item.batch_id for update;
  if not found or v_batch.status not in ('preparing', 'ready_for_shipment') then
    raise exception 'Assignments cannot be removed after a batch has shipped.';
  end if;

  if v_batch_item.collected_quantity > 0
     or exists (select 1 from public.collection_records cr where cr.batch_item_id = p_batch_item_id) then
    raise exception 'Collected units cannot be removed from a batch.';
  end if;

  delete from public.shipping_batch_items where id = p_batch_item_id;

  insert into public.batch_status_history (batch_id, status, note, created_by)
  values (v_batch.id, v_batch.status, format('%s unit(s) removed from the batch', v_batch_item.quantity), v_admin);

  perform public._log_activity(v_admin, 'batch_item_removed', 'batch', v_batch.id::text, jsonb_build_object('quantity', v_batch_item.quantity));

  return jsonb_build_object('removed', true);
end;
$$;

create or replace function public.transition_batch(p_batch_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin uuid := auth.uid();
  v_batch public.shipping_batches%rowtype;
  v_to text;
  v_note text;
  v_item_count int;
  v_order record;
  v_items_text text;
  v_instructions text;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;

  select * into v_batch from public.shipping_batches where id = p_batch_id for update;
  if not found then
    raise exception 'Batch not found.';
  end if;

  case p_action
    when 'ready' then
      if v_batch.status <> 'preparing' then
        raise exception 'This batch cannot move from % to %.', replace(v_batch.status, '_', ' '), 'ready for shipment';
      end if;
      v_to := 'ready_for_shipment';
      v_note := 'Marked ready for shipment';
    when 'ship' then
      if v_batch.status not in ('preparing', 'ready_for_shipment') then
        raise exception 'This batch cannot move from % to %.', replace(v_batch.status, '_', ' '), 'shipped';
      end if;
      v_to := 'shipped';
      v_note := 'Batch shipped';
    when 'arrive' then
      if v_batch.status <> 'shipped' then
        raise exception 'This batch cannot move from % to %.', replace(v_batch.status, '_', ' '), 'arrived';
      end if;
      v_to := 'arrived';
      v_note := 'Batch arrived at destination';
    when 'pickup' then
      if v_batch.status <> 'arrived' then
        raise exception 'This batch cannot move from % to %.', replace(v_batch.status, '_', ' '), 'ready for pickup';
      end if;
      v_to := 'ready_for_pickup';
      v_note := 'Products ready for pickup';
    when 'complete' then
      if v_batch.status <> 'ready_for_pickup' then
        raise exception 'This batch cannot move from % to %.', replace(v_batch.status, '_', ' '), 'completed';
      end if;
      v_to := 'completed';
      v_note := 'Batch completed';
    else
      raise exception 'Unknown batch action.';
  end case;

  select count(*) into v_item_count from public.shipping_batch_items where batch_id = p_batch_id;
  if p_action <> 'complete' and v_item_count = 0 then
    raise exception 'Add products to this batch before changing its status.';
  end if;
  if p_action = 'complete' and exists (
    select 1 from public.shipping_batch_items
    where batch_id = p_batch_id and collected_quantity < quantity
  ) then
    raise exception 'All assigned units must be collected before the batch can be completed.';
  end if;

  update public.shipping_batches
  set status = v_to,
      shipped_at = case when p_action = 'ship' then now() else shipped_at end,
      actual_arrival_date = case when p_action = 'arrive' then current_date else actual_arrival_date end,
      ready_for_pickup_at = case when p_action = 'pickup' then now() else ready_for_pickup_at end,
      completed_at = case when p_action = 'complete' then now() else completed_at end
  where id = p_batch_id;

  insert into public.batch_status_history (batch_id, status, note, created_by)
  values (p_batch_id, v_to, v_note, v_admin);

  if p_action in ('ship', 'arrive', 'pickup', 'complete') then
    for v_order in
      select distinct o.id, o.order_number, o.user_id
      from public.shipping_batch_items bi
      join public.order_items oi on oi.id = bi.order_item_id
      join public.orders o on o.id = oi.order_id
      where bi.batch_id = p_batch_id
    loop
      if v_order.user_id is not null then
        select string_agg(format('%s × %s', bi.quantity, oi.product_name), ', ' order by bi.assigned_at, bi.id)
        into v_items_text
        from public.shipping_batch_items bi
        join public.order_items oi on oi.id = bi.order_item_id
        where bi.batch_id = p_batch_id and oi.order_id = v_order.id;

        if p_action = 'ship' then
          perform public._notify(
            v_order.user_id, 'batch_shipped', 'Your products have shipped',
            format('Order %s: %s left on %s. We will notify you when it arrives at %s.',
                   v_order.order_number, v_items_text, v_batch.batch_number, v_batch.collection_location),
            '/account/purchases', v_order.id, p_batch_id,
            'ship:' || p_batch_id::text || ':' || v_order.id::text
          );
        elsif p_action = 'arrive' then
          perform public._notify(
            v_order.user_id, 'batch_arrived', 'Batch arrived',
            format('Order %s: %s arrived at %s on %s. We will confirm when it is ready for pickup.',
                   v_order.order_number, v_items_text, v_batch.collection_location, v_batch.batch_number),
            '/account/purchases', v_order.id, p_batch_id,
            'arrive:' || p_batch_id::text || ':' || v_order.id::text
          );
        elsif p_action = 'pickup' then
          v_instructions := coalesce(
            nullif(trim(coalesce(v_batch.collection_instructions, '')), ''),
            'Bring your order number and a valid ID.'
          );
          perform public._notify(
            v_order.user_id, 'ready_for_pickup', 'Ready for pickup',
            format('Order %s: %s is ready for collection at %s. %s',
                   v_order.order_number, v_items_text, v_batch.collection_location, v_instructions),
            '/account/pickup', v_order.id, p_batch_id,
            'pickup:' || p_batch_id::text || ':' || v_order.id::text
          );
        end if;
      end if;

      if p_action = 'ship' then
        update public.orders set order_status = 'in_transit'
        where id = v_order.id and order_status not in ('cancelled', 'rejected', 'completed');
      elsif p_action = 'pickup' then
        update public.orders set order_status = 'ready_for_pickup'
        where id = v_order.id and order_status not in ('cancelled', 'rejected', 'completed');
      elsif p_action = 'complete' then
        update public.orders set order_status = 'completed'
        where id = v_order.id and order_status not in ('cancelled', 'rejected');
      end if;
    end loop;
  end if;

  perform public._log_activity(v_admin, 'batch_' || p_action, 'batch', p_batch_id::text, jsonb_build_object('batch_number', v_batch.batch_number));

  return jsonb_build_object('id', p_batch_id, 'batch_number', v_batch.batch_number, 'status', v_to);
end;
$$;

-- Desk search: uncollected units on arrived / ready-for-pickup batches that
-- match an order number, customer name, phone, product or batch number.
create or replace function public.collection_lookup(p_query text)
returns table (
  id uuid,
  batch_id uuid,
  batch_number text,
  batch_status text,
  collection_location text,
  collection_instructions text,
  ready_for_pickup_at timestamptz,
  quantity int,
  collected_quantity int,
  remaining_quantity int,
  order_item_id uuid,
  product_id uuid,
  product_name text,
  product_image text,
  unit_price numeric,
  purchased_quantity int,
  order_id uuid,
  order_number text,
  customer_id uuid,
  customer_name text,
  customer_phone text,
  customer_email text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_q text := lower(trim(coalesce(p_query, '')));
begin
  if not public.is_staff() then
    raise exception 'Authorised staff access is required.';
  end if;
  if char_length(v_q) < 2 then
    return;
  end if;

  return query
    select
      bi.id,
      bi.batch_id,
      b.batch_number,
      b.status,
      b.collection_location,
      b.collection_instructions,
      b.ready_for_pickup_at,
      bi.quantity,
      bi.collected_quantity,
      greatest(bi.quantity - bi.collected_quantity, 0) as remaining_quantity,
      bi.order_item_id,
      oi.product_id,
      oi.product_name,
      oi.product_image,
      oi.unit_price,
      oi.quantity as purchased_quantity,
      o.id as order_id,
      o.order_number,
      o.user_id as customer_id,
      o.customer_name,
      o.customer_phone,
      o.customer_email
    from public.shipping_batch_items bi
    join public.shipping_batches b on b.id = bi.batch_id
    join public.order_items oi on oi.id = bi.order_item_id
    join public.orders o on o.id = oi.order_id
    where b.status in ('arrived', 'ready_for_pickup')
      and bi.quantity - bi.collected_quantity > 0
      and position(
        v_q in lower(concat_ws(' ', o.order_number, o.customer_name, o.customer_phone, oi.product_name, b.batch_number, b.collection_location))
      ) > 0
    order by bi.assigned_at, bi.id;
end;
$$;

create or replace function public.record_collection(
  p_batch_item_id uuid,
  p_quantity numeric,
  p_collected_by text,
  p_id_type text default null,
  p_id_number text default null,
  p_authorised_by text default null,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_staff uuid := auth.uid();
  v_bi public.shipping_batch_items%rowtype;
  v_batch public.shipping_batches%rowtype;
  v_oi public.order_items%rowtype;
  v_order public.orders%rowtype;
  v_remaining int;
  v_qty int;
  v_collected_by text := trim(coalesce(p_collected_by, ''));
  v_authorised_by text := trim(coalesce(p_authorised_by, ''));
  v_reference text;
  v_record public.collection_records%rowtype;
begin
  if not public.is_staff() then
    raise exception 'Authorised staff access is required.';
  end if;

  select * into v_bi from public.shipping_batch_items where id = p_batch_item_id for update;
  if not found then
    raise exception 'Batch assignment not found.';
  end if;

  select * into v_batch from public.shipping_batches where id = v_bi.batch_id;
  if not found or v_batch.status not in ('arrived', 'ready_for_pickup') then
    raise exception 'This product is not available for collection yet.';
  end if;

  v_remaining := v_bi.quantity - v_bi.collected_quantity;
  if p_quantity is null or p_quantity <> trunc(p_quantity) then
    raise exception 'Enter a quantity of at least 1.';
  end if;
  v_qty := p_quantity::int;
  if v_qty < 1 then
    raise exception 'Enter a quantity of at least 1.';
  end if;
  if v_qty > v_remaining then
    raise exception 'Only % unit(s) remain to be collected.', v_remaining;
  end if;
  if v_collected_by = '' then
    raise exception 'Enter the name of the person collecting.';
  end if;
  if v_authorised_by = '' then
    raise exception 'Enter who authorised the collection.';
  end if;

  select * into v_oi from public.order_items where id = v_bi.order_item_id;
  select * into v_order from public.orders where id = v_oi.order_id;

  v_reference := 'COL-' || upper(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint))
    || upper(substr(md5(random()::text || p_batch_item_id::text), 1, 4));

  insert into public.collection_records (
    collection_reference, batch_item_id, batch_id, order_item_id, quantity,
    collected_by, id_type, id_number, authorised_by, collected_by_staff, notes, collected_at
  ) values (
    v_reference, v_bi.id, v_bi.batch_id, v_bi.order_item_id, v_qty,
    left(v_collected_by, 200), nullif(trim(coalesce(p_id_type, '')), ''), nullif(trim(coalesce(p_id_number, '')), ''),
    left(v_authorised_by, 200), v_staff, nullif(trim(coalesce(p_notes, '')), ''), now()
  )
  returning * into v_record;

  update public.shipping_batch_items
  set collected_quantity = collected_quantity + v_qty
  where id = v_bi.id;

  perform public._notify(
    v_order.user_id, 'collected', 'Collection recorded',
    format('%s × %s from order %s was collected. Collection reference %s.',
           v_qty, v_oi.product_name, v_order.order_number, v_record.collection_reference),
    '/account/purchases', v_order.id, v_batch.id,
    'collected:' || v_record.id::text
  );
  perform public._log_activity(v_staff, 'collection_recorded', 'collection', v_record.id::text,
    jsonb_build_object('quantity', v_qty, 'batch', v_batch.batch_number));

  return to_jsonb(v_record) || jsonb_build_object(
    'batch_number', v_batch.batch_number,
    'order_number', v_order.order_number,
    'product_name', v_oi.product_name
  );
end;
$$;

-- ============================================================================
-- 5. Admin: inventory, products, dashboard, reports
-- ============================================================================
create or replace function public.adjust_stock(
  p_product_id uuid,
  p_change numeric,
  p_reason text default 'manual_adjustment'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin uuid := auth.uid();
  v_product public.products%rowtype;
  v_change int;
  v_reason text;
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;

  if p_change is null or p_change <> trunc(p_change) or p_change = 0 then
    raise exception 'Enter a non-zero whole number.';
  end if;
  if abs(p_change) > 1000000 then
    raise exception 'Enter a smaller stock adjustment.';
  end if;
  v_change := p_change::int;

  select * into v_product from public.products where id = p_product_id for update;
  if not found then
    raise exception 'Product not found.';
  end if;
  if v_product.stock_quantity + v_change < 0 then
    raise exception 'Stock cannot go below zero.';
  end if;

  v_reason := coalesce(nullif(trim(coalesce(p_reason, '')), ''), 'manual_adjustment');

  update public.products
  set stock_quantity = stock_quantity + v_change
  where id = p_product_id;

  insert into public.inventory_movements (product_id, change, reason, reference, created_by)
  values (p_product_id, v_change, v_reason, null, v_admin);

  perform public._log_activity(v_admin, 'inventory_adjusted', 'product', p_product_id::text,
    jsonb_build_object('change', v_change, 'reason', v_reason));

  select to_jsonb(p)
    || jsonb_build_object(
         'category', (
           select jsonb_build_object('id', c.id, 'name', c.name, 'slug', c.slug)
           from public.categories c where c.id = p.category_id
         ),
         'images', coalesce((
           select jsonb_agg(jsonb_build_object('id', i.id, 'url', i.url, 'alt', i.alt, 'sort_order', i.sort_order) order by i.sort_order, i.created_at)
           from public.product_images i where i.product_id = p.id
         ), '[]'::jsonb),
         'specs', coalesce((
           select jsonb_agg(jsonb_build_object('label', s.label, 'value', s.value, 'sort_order', s.sort_order) order by s.sort_order, s.created_at)
           from public.product_specs s where s.product_id = p.id
         ), '[]'::jsonb)
       )
  into v_result
  from public.products p where p.id = p_product_id;

  return v_result;
end;
$$;

create or replace function public.save_product(p_product jsonb)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin uuid := auth.uid();
  v_id uuid;
  v_name text;
  v_slug text;
  v_base_slug text;
  v_counter int := 2;
  v_sku text;
  v_brand text;
  v_category uuid;
  v_model text;
  v_warranty text;
  v_short text;
  v_description text;
  v_price numeric(14, 2);
  v_compare numeric(14, 2);
  v_stock int;
  v_low int;
  v_active boolean;
  v_featured boolean;
  v_old_stock int;
  v_is_update boolean := false;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  if p_product is null or jsonb_typeof(p_product) <> 'object' then
    raise exception 'Product details are required.';
  end if;

  v_name := trim(coalesce(p_product ->> 'name', ''));
  if v_name = '' then
    raise exception 'Product name is required.';
  end if;
  v_brand := trim(coalesce(p_product ->> 'brand', ''));
  if v_brand = '' then
    raise exception 'Brand is required.';
  end if;
  v_sku := upper(trim(coalesce(p_product ->> 'sku', '')));
  if v_sku = '' then
    raise exception 'SKU is required.';
  end if;

  begin
    v_category := nullif(trim(coalesce(p_product ->> 'category_id', '')), '')::uuid;
  exception when invalid_text_representation then
    raise exception 'Choose a valid category.';
  end;
  if v_category is null or not exists (select 1 from public.categories where id = v_category) then
    raise exception 'Choose a valid category.';
  end if;

  v_model := nullif(trim(coalesce(p_product ->> 'model', '')), '');
  v_warranty := nullif(trim(coalesce(p_product ->> 'warranty', '')), '');
  v_short := nullif(trim(coalesce(p_product ->> 'short_description', '')), '');
  v_description := coalesce(p_product ->> 'description', '');

  begin
    v_price := (p_product ->> 'price')::numeric;
    v_compare := coalesce(nullif(p_product ->> 'compare_at_price', '')::numeric, 0);
    v_stock := coalesce(nullif(p_product ->> 'stock_quantity', '')::numeric, 0)::int;
    v_low := coalesce(nullif(p_product ->> 'low_stock_threshold', '')::numeric, 5)::int;
    v_active := coalesce((p_product ->> 'is_active')::boolean, true);
    v_featured := coalesce((p_product ->> 'is_featured')::boolean, false);
  exception when others then
    raise exception 'Check the price, stock and threshold values.';
  end;

  if v_price is null or v_price < 0 then
    raise exception 'Enter a valid price.';
  end if;
  if v_compare < 0 then
    raise exception 'Enter a valid compare-at price.';
  end if;
  if v_stock < 0 then
    raise exception 'Stock cannot be below zero.';
  end if;
  if v_low < 0 then
    raise exception 'Low-stock threshold cannot be below zero.';
  end if;

  -- URL-safe unique slug from the product name.
  v_base_slug := trim(both '-' from regexp_replace(lower(v_name), '[^a-z0-9]+', '-', 'g'));
  if v_base_slug = '' then
    v_base_slug := 'product';
  end if;
  v_slug := v_base_slug;

  begin
    v_id := nullif(trim(coalesce(p_product ->> 'id', '')), '')::uuid;
  exception when invalid_text_representation then
    raise exception 'Product not found.';
  end;

  while exists (
    select 1 from public.products p
    where p.slug = v_slug and (v_id is null or p.id <> v_id)
  ) loop
    v_slug := v_base_slug || '-' || v_counter;
    v_counter := v_counter + 1;
  end loop;

  if v_id is not null then
    select stock_quantity into v_old_stock from public.products where id = v_id for update;
    if not found then
      raise exception 'Product not found.';
    end if;
    v_is_update := true;

    update public.products
    set name = v_name,
        slug = v_slug,
        category_id = v_category,
        brand = v_brand,
        model = v_model,
        sku = v_sku,
        price = v_price,
        compare_at_price = v_compare,
        stock_quantity = v_stock,
        low_stock_threshold = v_low,
        warranty = v_warranty,
        short_description = v_short,
        description = v_description,
        is_active = v_active,
        is_featured = v_featured
    where id = v_id;

    if v_stock <> v_old_stock then
      insert into public.inventory_movements (product_id, change, reason, reference, created_by)
      values (v_id, v_stock - v_old_stock, 'manual_adjustment', 'product_edit', v_admin);
    end if;

    delete from public.product_specs where product_id = v_id;
    delete from public.product_images where product_id = v_id;
  else
    v_id := gen_random_uuid();
    insert into public.products (
      id, name, slug, category_id, brand, model, sku, short_description, description,
      price, compare_at_price, stock_quantity, low_stock_threshold, warranty, is_active, is_featured
    ) values (
      v_id, v_name, v_slug, v_category, v_brand, v_model, v_sku, v_short, v_description,
      v_price, v_compare, v_stock, v_low, v_warranty, v_active, v_featured
    );

    insert into public.inventory_movements (product_id, change, reason, reference, created_by)
    values (v_id, v_stock, 'initial_stock', v_sku, v_admin);
  end if;

  if p_product ? 'specs' and jsonb_typeof(p_product -> 'specs') = 'array' then
    insert into public.product_specs (product_id, label, value, sort_order)
    select v_id, trim(s ->> 'label'), trim(s ->> 'value'), (ord - 1)::int
    from jsonb_array_elements(p_product -> 'specs') with ordinality as t(s, ord)
    where coalesce(trim(s ->> 'label'), '') <> '' and coalesce(trim(s ->> 'value'), '') <> '';
  end if;

  if p_product ? 'images' and jsonb_typeof(p_product -> 'images') = 'array' then
    insert into public.product_images (product_id, url, alt, sort_order)
    select v_id, trim(i ->> 'url'), coalesce(nullif(trim(coalesce(i ->> 'alt', '')), ''), v_name), (ord - 1)::int
    from jsonb_array_elements(p_product -> 'images') with ordinality as t(i, ord)
    where coalesce(trim(i ->> 'url'), '') <> '';
  end if;

  perform public._log_activity(
    v_admin,
    case when v_is_update then 'product_updated' else 'product_created' end,
    'product', v_id::text, jsonb_build_object('name', v_name)
  );

  return v_id;
end;
$$;

create or replace function public.admin_dashboard(
  p_from timestamptz default null,
  p_to timestamptz default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_from timestamptz := coalesce(p_from, now() - interval '29 days');
  v_to timestamptz := coalesce(p_to, now());
  v_metrics jsonb;
  v_sales_series jsonb;
  v_registration_series jsonb;
  v_top_products jsonb;
  v_category_perf jsonb;
  v_provider jsonb;
  v_inventory jsonb;
  v_batch_perf jsonb;
  v_collection_series jsonb;
  v_recent jsonb;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;

  -- --------------------------------------------------------------------------
  -- Headline metrics (p_from / p_to null means unbounded, matching the app).
  -- --------------------------------------------------------------------------
  select jsonb_build_object(
    'customers', (
      select count(*) from public.profiles p
      join public.user_roles r on r.user_id = p.id and r.role = 'customer'
    ),
    'newCustomers', (
      select count(*) from public.profiles p
      join public.user_roles r on r.user_id = p.id and r.role = 'customer'
      where (p_from is null or p.created_at >= p_from) and (p_to is null or p.created_at <= p_to)
    ),
    'activeCustomers', (
      select count(distinct o.user_id) from public.orders o
      where o.user_id is not null
        and (p_from is null or o.created_at >= p_from) and (p_to is null or o.created_at <= p_to)
    ),
    'orders', (
      select count(*) from public.orders o
      where (p_from is null or o.created_at >= p_from) and (p_to is null or o.created_at <= p_to)
    ),
    'pendingOrders', (
      select count(*) from public.orders o
      where o.approval_status = 'pending'
        and (p_from is null or o.created_at >= p_from) and (p_to is null or o.created_at <= p_to)
    ),
    'approvedOrders', (
      select count(*) from public.orders o
      where o.approval_status = 'approved'
        and (p_from is null or o.created_at >= p_from) and (p_to is null or o.created_at <= p_to)
    ),
    'rejectedOrders', (
      select count(*) from public.orders o
      where o.approval_status = 'rejected'
        and (p_from is null or o.created_at >= p_from) and (p_to is null or o.created_at <= p_to)
    ),
    'totalSales', (
      select coalesce(sum(p.amount), 0) from public.payments p
      where p.status = 'paid' and p.paid_at is not null
        and (p_from is null or p.paid_at >= p_from) and (p_to is null or p.paid_at <= p_to)
    ),
    'verifiedRevenue', (
      select coalesce(sum(p.amount), 0) from public.payments p
      where p.status = 'paid' and p.paid_at is not null
        and (p_from is null or p.paid_at >= p_from) and (p_to is null or p.paid_at <= p_to)
    ),
    'pendingPayments', (
      select count(*) from public.payments p where p.status = 'pending'
    ),
    'successfulPayments', (
      select count(*) from public.payments p
      where p.status = 'paid' and p.paid_at is not null
        and (p_from is null or p.paid_at >= p_from) and (p_to is null or p.paid_at <= p_to)
    ),
    'failedPayments', (
      select count(*) from public.payments p
      where p.status = 'failed'
        and (p_from is null or p.created_at >= p_from) and (p_to is null or p.created_at <= p_to)
    ),
    'products', (
      select count(*) from public.products p where p.is_active = true
    ),
    'lowStock', (
      select count(*) from public.products p
      where p.is_active = true and p.stock_quantity > 0 and p.stock_quantity <= p.low_stock_threshold
    ),
    'outOfStock', (
      select count(*) from public.products p
      where p.is_active = true and p.stock_quantity <= 0
    ),
    'batches', (select count(*) from public.shipping_batches),
    'preparingBatches', (
      select count(*) from public.shipping_batches b where b.status in ('preparing', 'ready_for_shipment')
    ),
    'shippedBatches', (
      select count(*) from public.shipping_batches b where b.status = 'shipped'
    ),
    'inTransitBatches', (
      select count(*) from public.shipping_batches b where b.status = 'shipped'
    ),
    'arrivedBatches', (
      select count(*) from public.shipping_batches b where b.status = 'arrived'
    ),
    'readyBatches', (
      select count(*) from public.shipping_batches b where b.status = 'ready_for_pickup'
    ),
    'completedBatches', (
      select count(*) from public.shipping_batches b where b.status = 'completed'
    ),
    'awaitingCollection', (
      select coalesce(sum(greatest(bi.quantity - bi.collected_quantity, 0)), 0)::int
      from public.shipping_batch_items bi
      join public.shipping_batches b on b.id = bi.batch_id
      where b.status in ('arrived', 'ready_for_pickup')
    ),
    'collected', (
      select coalesce(sum(cr.quantity), 0)::int from public.collection_records cr
    )
  ) into v_metrics;

  -- --------------------------------------------------------------------------
  -- Daily series (UTC days, capped at 120 points).
  -- --------------------------------------------------------------------------
  with days as (
    select gs::date as day
    from generate_series(
      ((v_from at time zone 'UTC')::date)::timestamp,
      least((v_to at time zone 'UTC')::date, (v_from at time zone 'UTC')::date + 119)::timestamp,
      interval '1 day'
    ) gs
  ),
  pay as (
    select (p.paid_at at time zone 'UTC')::date as day, sum(p.amount) as revenue
    from public.payments p
    where p.status = 'paid' and p.paid_at is not null
    group by 1
  ),
  ord as (
    select (o.created_at at time zone 'UTC')::date as day, count(*)::int as orders
    from public.orders o
    group by 1
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'date', to_char(d.day, 'YYYY-MM-DD'),
      'revenue', coalesce(pay.revenue, 0),
      'orders', coalesce(ord.orders, 0)
    ) order by d.day
  ), '[]'::jsonb)
  into v_sales_series
  from days d
  left join pay on pay.day = d.day
  left join ord on ord.day = d.day;

  with days as (
    select gs::date as day
    from generate_series(
      ((v_from at time zone 'UTC')::date)::timestamp,
      least((v_to at time zone 'UTC')::date, (v_from at time zone 'UTC')::date + 119)::timestamp,
      interval '1 day'
    ) gs
  ),
  reg as (
    select (p.created_at at time zone 'UTC')::date as day, count(*)::int as cnt
    from public.profiles p
    join public.user_roles r on r.user_id = p.id and r.role = 'customer'
    group by 1
  )
  select coalesce(jsonb_agg(
    jsonb_build_object('date', to_char(d.day, 'YYYY-MM-DD'), 'count', coalesce(reg.cnt, 0)) order by d.day
  ), '[]'::jsonb)
  into v_registration_series
  from days d
  left join reg on reg.day = d.day;

  with prod_stats as (
    select oi.product_id,
           min(oi.product_name) as name,
           sum(oi.quantity)::int as units,
           sum(oi.line_total) as revenue
    from public.orders o
    join public.order_items oi on oi.order_id = o.id
    where o.payment_status = 'paid'
      and (p_from is null or o.created_at >= p_from)
      and (p_to is null or o.created_at <= p_to)
    group by oi.product_id
  )
  select coalesce(jsonb_agg(
    jsonb_build_object('name', t.name, 'units', t.units, 'revenue', t.revenue) order by t.revenue desc
  ), '[]'::jsonb)
  into v_top_products
  from (select * from prod_stats order by revenue desc limit 6) t;

  with prod_stats as (
    select oi.product_id,
           sum(oi.quantity)::int as units,
           sum(oi.line_total) as revenue
    from public.orders o
    join public.order_items oi on oi.order_id = o.id
    where o.payment_status = 'paid'
      and (p_from is null or o.created_at >= p_from)
      and (p_to is null or o.created_at <= p_to)
    group by oi.product_id
  ),
  cat_stats as (
    select p.category_id, sum(ps.revenue) as revenue, sum(ps.units)::int as units
    from prod_stats ps
    join public.products p on p.id = ps.product_id
    group by p.category_id
  )
  select coalesce(jsonb_agg(
    jsonb_build_object('name', c.name, 'revenue', coalesce(cs.revenue, 0), 'units', coalesce(cs.units, 0))
    order by c.sort_order, c.name
  ), '[]'::jsonb)
  into v_category_perf
  from public.categories c
  left join cat_stats cs on cs.category_id = c.id;

  select coalesce(jsonb_agg(
    jsonb_build_object('provider', t.provider, 'amount', t.amount, 'count', t.cnt) order by t.provider
  ), '[]'::jsonb)
  into v_provider
  from (
    select p.provider, sum(p.amount) as amount, count(*)::int as cnt
    from public.payments p
    where p.status = 'paid' and p.paid_at is not null
      and (p_from is null or p.paid_at >= p_from) and (p_to is null or p.paid_at <= p_to)
    group by p.provider
  ) t;

  select jsonb_build_array(
    jsonb_build_object('name', 'In stock', 'value', count(*) filter (where p.stock_quantity > p.low_stock_threshold)),
    jsonb_build_object('name', 'Low stock', 'value', count(*) filter (where p.stock_quantity > 0 and p.stock_quantity <= p.low_stock_threshold)),
    jsonb_build_object('name', 'Out of stock', 'value', count(*) filter (where p.stock_quantity <= 0))
  ) into v_inventory
  from public.products p
  where p.is_active = true;

  select coalesce(jsonb_agg(jsonb_build_object('status', t.status, 'count', t.cnt) order by t.status), '[]'::jsonb)
  into v_batch_perf
  from (
    select b.status, count(*)::int as cnt from public.shipping_batches b group by b.status
  ) t;

  with days as (
    select gs::date as day
    from generate_series(
      ((v_from at time zone 'UTC')::date)::timestamp,
      least((v_to at time zone 'UTC')::date, (v_from at time zone 'UTC')::date + 119)::timestamp,
      interval '1 day'
    ) gs
  ),
  col as (
    select (cr.collected_at at time zone 'UTC')::date as day, sum(cr.quantity)::int as qty
    from public.collection_records cr
    group by 1
  )
  select coalesce(jsonb_agg(
    jsonb_build_object('date', to_char(d.day, 'YYYY-MM-DD'), 'count', coalesce(col.qty, 0)) order by d.day
  ), '[]'::jsonb)
  into v_collection_series
  from days d
  left join col on col.day = d.day;

  select coalesce(jsonb_agg(
    to_jsonb(o) || jsonb_build_object(
      'items', coalesce((
        select jsonb_agg(to_jsonb(oi) order by oi.created_at, oi.id)
        from public.order_items oi where oi.order_id = o.id
      ), '[]'::jsonb)
    ) order by o.created_at desc
  ), '[]'::jsonb)
  into v_recent
  from (select * from public.orders order by created_at desc limit 6) o;

  return jsonb_build_object(
    'metrics', v_metrics,
    'salesSeries', v_sales_series,
    'registrationSeries', v_registration_series,
    'topProducts', v_top_products,
    'categoryPerformance', v_category_perf,
    'providerBreakdown', v_provider,
    'inventoryStatus', v_inventory,
    'batchPerformance', v_batch_perf,
    'collectionSeries', v_collection_series,
    'recentOrders', v_recent
  );
end;
$$;

create or replace function public.admin_report(
  p_type text,
  p_from timestamptz default null,
  p_to timestamptz default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_result jsonb := '[]'::jsonb;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;

  case p_type
    when 'sales', 'revenue' then
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'reference', p.reference,
          'order_number', o.order_number,
          'customer', o.customer_name,
          'provider', p.provider,
          'amount', p.amount,
          'status', p.status,
          'date', p.paid_at
        ) order by p.paid_at desc
      ), '[]'::jsonb)
      into v_result
      from public.payments p
      join public.orders o on o.id = p.order_id
      where p.status = 'paid' and p.paid_at is not null
        and (p_from is null or p.paid_at >= p_from)
        and (p_to is null or p.paid_at <= p_to);

    when 'orders' then
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'order_number', o.order_number,
          'customer', o.customer_name,
          'phone', o.customer_phone,
          'total', o.total,
          'payment_status', o.payment_status,
          'approval_status', o.approval_status,
          'date', o.created_at
        ) order by o.created_at desc
      ), '[]'::jsonb)
      into v_result
      from public.orders o
      where (p_from is null or o.created_at >= p_from)
        and (p_to is null or o.created_at <= p_to);

    when 'customers' then
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'name', p.full_name,
          'email', p.email,
          'phone', p.phone,
          'registered', p.created_at,
          'orders', (select count(*) from public.orders o where o.user_id = p.id),
          'spent', coalesce((select sum(pay.amount) from public.payments pay where pay.user_id = p.id and pay.status = 'paid'), 0)
        ) order by p.created_at desc
      ), '[]'::jsonb)
      into v_result
      from public.profiles p
      join public.user_roles r on r.user_id = p.id and r.role = 'customer';

    when 'payments' then
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'reference', p.reference,
          'provider', p.provider,
          'amount', p.amount,
          'status', p.status,
          'date', p.created_at
        ) order by p.created_at desc
      ), '[]'::jsonb)
      into v_result
      from public.payments p;

    when 'inventory' then
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'sku', p.sku,
          'product', p.name,
          'brand', p.brand,
          'stock', p.stock_quantity,
          'threshold', p.low_stock_threshold,
          'price', p.price,
          'value', p.price * p.stock_quantity
        ) order by p.name
      ), '[]'::jsonb)
      into v_result
      from public.products p;

    when 'batches' then
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'batch_number', b.batch_number,
          'name', b.name,
          'status', b.status,
          'destination', b.destination,
          'assigned', coalesce((select sum(bi.quantity) from public.shipping_batch_items bi where bi.batch_id = b.id), 0),
          'capacity', b.max_capacity,
          'customers', (
            select count(distinct o.user_id)
            from public.shipping_batch_items bi
            join public.order_items oi on oi.id = bi.order_item_id
            join public.orders o on o.id = oi.order_id
            where bi.batch_id = b.id
          ),
          'shipping_date', b.shipping_date,
          'expected_arrival', b.expected_arrival_date
        ) order by b.created_at desc
      ), '[]'::jsonb)
      into v_result
      from public.shipping_batches b;

    when 'pickup' then
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'order_number', o.order_number,
          'customer', o.customer_name,
          'phone', o.customer_phone,
          'product', oi.product_name,
          'quantity', bi.quantity - bi.collected_quantity,
          'batch', b.batch_number,
          'location', b.collection_location
        ) order by o.order_number, bi.assigned_at
      ), '[]'::jsonb)
      into v_result
      from public.shipping_batch_items bi
      join public.shipping_batches b on b.id = bi.batch_id
      join public.order_items oi on oi.id = bi.order_item_id
      join public.orders o on o.id = oi.order_id
      where b.status in ('arrived', 'ready_for_pickup')
        and bi.quantity - bi.collected_quantity > 0;

    when 'collections' then
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'reference', cr.collection_reference,
          'order_number', o.order_number,
          'customer', o.customer_name,
          'product', oi.product_name,
          'quantity', cr.quantity,
          'collected_by', cr.collected_by,
          'authorised_by', cr.authorised_by,
          'date', cr.collected_at
        ) order by cr.collected_at desc
      ), '[]'::jsonb)
      into v_result
      from public.collection_records cr
      join public.order_items oi on oi.id = cr.order_item_id
      join public.orders o on o.id = oi.order_id;

    else
      v_result := '[]'::jsonb;
  end case;

  return v_result;
end;
$$;

-- ============================================================================
-- 6. Service-role functions (called only by Edge Functions via the service
--    role key; never reachable from the browser).
-- ============================================================================

-- Atomically marks a payment as paid and applies all order side effects.
-- Idempotent: repeat calls for an already-paid payment return alreadyProcessed.
create or replace function public.settle_payment(
  p_reference text,
  p_provider_reference text default null,
  p_paid_at timestamptz default now()
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_pay public.payments%rowtype;
  v_order public.orders%rowtype;
  v_now timestamptz := coalesce(p_paid_at, now());
  v_updated int;
  v_item record;
begin
  select * into v_pay from public.payments where reference = p_reference for update;
  if not found then
    return jsonb_build_object('error', 'Payment reference not found.');
  end if;
  if v_pay.status = 'paid' then
    return jsonb_build_object('status', 'paid', 'orderId', v_pay.order_id, 'alreadyProcessed', true);
  end if;
  if v_pay.status = 'failed' then
    return jsonb_build_object('error', 'This payment failed. Start a new payment attempt.');
  end if;
  if v_pay.status = 'refunded' then
    return jsonb_build_object('error', 'This payment has been refunded.');
  end if;

  select * into v_order from public.orders where id = v_pay.order_id for update;
  if not found then
    return jsonb_build_object('error', 'Order not found for this payment.');
  end if;

  update public.payments
  set status = 'paid',
      paid_at = v_now,
      provider_reference = coalesce(nullif(trim(coalesce(p_provider_reference, '')), ''), nullif(v_pay.provider_reference, ''), v_pay.reference)
  where id = v_pay.id;

  insert into public.order_status_history (order_id, status, note, created_by)
  values (v_order.id, 'paid', format('%s payment verified', v_pay.provider), null);

  -- Money arrived for an order that was already closed before confirmation:
  -- keep the payment as paid for reconciliation but do not reopen the order.
  if v_order.order_status in ('cancelled', 'rejected') then
    perform public._log_activity(null, 'payment_received_for_closed_order', 'payment', v_pay.id::text,
      jsonb_build_object('reference', v_pay.reference, 'provider', v_pay.provider, 'amount', v_pay.amount));
    return jsonb_build_object('error', 'This order was closed before payment was confirmed. Please contact support for a refund.');
  end if;

  update public.orders
  set payment_status = 'paid', order_status = 'placed', paid_at = v_now
  where id = v_order.id;

  -- Only the first successful payment for an order contributes to sold_count:
  -- increment when no other payment for this order is already paid.
  for v_item in
    select oi.product_id, oi.quantity
    from public.order_items oi
    where oi.order_id = v_order.id
      and not exists (
        select 1 from public.payments p2
        where p2.order_id = v_order.id and p2.status = 'paid' and p2.id <> v_pay.id
      )
  loop
    update public.products
    set sold_count = sold_count + v_item.quantity
    where id = v_item.product_id;
  end loop;

  perform public._notify(
    v_order.user_id, 'payment_confirmed', 'Payment confirmed',
    format('We received %s payment for order %s. Our team will review it for approval.', v_pay.provider, v_order.order_number),
    format('/account/orders/%s', v_order.id), v_order.id, null, 'paid:' || v_pay.id::text
  );
  perform public._log_activity(null, 'payment_verified', 'payment', v_pay.id::text,
    jsonb_build_object('reference', v_pay.reference, 'provider', v_pay.provider, 'amount', v_pay.amount));

  return jsonb_build_object('status', 'paid', 'orderId', v_order.id);
end;
$$;

-- Marks a pending payment as failed. Never downgrades a payment that is
-- already paid. Idempotent: repeat failure calls are acknowledged.
create or replace function public.fail_payment(p_reference text, p_reason text default 'Payment failed at provider')
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_pay public.payments%rowtype;
  v_order public.orders%rowtype;
begin
  select * into v_pay from public.payments where reference = p_reference for update;
  if not found then
    return jsonb_build_object('error', 'Payment reference not found.');
  end if;
  if v_pay.status = 'paid' then
    return jsonb_build_object('status', 'paid', 'orderId', v_pay.order_id, 'alreadyProcessed', true);
  end if;
  if v_pay.status = 'failed' then
    return jsonb_build_object('status', 'failed', 'orderId', v_pay.order_id, 'alreadyProcessed', true);
  end if;
  if v_pay.status = 'refunded' then
    return jsonb_build_object('error', 'This payment has been refunded.');
  end if;

  update public.payments set status = 'failed' where id = v_pay.id;

  select * into v_order from public.orders where id = v_pay.order_id for update;
  if found and v_order.payment_status = 'pending' then
    update public.orders set payment_status = 'failed' where id = v_order.id;

    insert into public.order_status_history (order_id, status, note, created_by)
    values (v_order.id, 'payment_failed', coalesce(nullif(trim(coalesce(p_reason, '')), ''), 'Payment failed at provider'), null);

    perform public._notify(
      v_order.user_id, 'payment_failed', 'Payment failed',
      format('Payment for order %s did not go through. You can try again from your order page.', v_order.order_number),
      format('/account/orders/%s', v_order.id), v_order.id, null, 'failed:' || v_pay.id::text
    );
  end if;

  perform public._log_activity(null, 'payment_failed', 'payment', v_pay.id::text,
    jsonb_build_object('reference', v_pay.reference, 'reason', p_reason));

  return jsonb_build_object('status', 'failed', 'orderId', v_pay.order_id);
end;
$$;

-- Replaces a user's role. The Edge Function admin-set-role has already
-- verified that p_changed_by is an administrator.
create or replace function public.set_user_role(
  p_user_id uuid,
  p_role text,
  p_changed_by uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if p_role is null or p_role not in ('customer', 'admin', 'collection_officer') then
    raise exception 'Unknown role.';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'User not found.';
  end if;
  if p_changed_by is not null and p_changed_by = p_user_id and p_role <> 'admin' then
    raise exception 'You cannot remove your own administrator access.';
  end if;

  delete from public.user_roles where user_id = p_user_id;
  insert into public.user_roles (user_id, role) values (p_user_id, p_role);

  perform public._log_activity(p_changed_by, 'role_changed', 'user', p_user_id::text, jsonb_build_object('role', p_role));

  return jsonb_build_object('updated', true, 'role', p_role);
end;
$$;

-- ============================================================================
-- 7. Privileges
-- ============================================================================

-- Internal / trigger / policy-helper functions: not executable by API roles
-- unless explicitly granted below.
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.prepare_product_review() from public, anon, authenticated;
revoke all on function public.refresh_product_rating_for(uuid) from public, anon, authenticated;
revoke all on function public.refresh_product_rating() from public, anon, authenticated;
revoke all on function public.set_service_sort_order() from public, anon, authenticated;
revoke all on function public.generate_order_number() from public, anon, authenticated;
revoke all on function public.generate_batch_number() from public, anon, authenticated;
revoke all on function public._setting_text(text) from public, anon, authenticated;
revoke all on function public._setting_numeric(text, numeric) from public, anon, authenticated;
revoke all on function public._notify(uuid, text, text, text, text, uuid, uuid, text) from public, anon, authenticated;
revoke all on function public._log_activity(uuid, text, text, text, jsonb) from public, anon, authenticated;

-- Policy helpers: evaluated as the signed-in (or anonymous) caller by RLS.
revoke all on function public.has_role(text) from public;
revoke all on function public.is_admin() from public;
revoke all on function public.is_staff() from public;
revoke all on function public.user_owns_cart(uuid) from public;
revoke all on function public.user_owns_order(uuid) from public;
revoke all on function public.user_owns_order_item(uuid) from public;
revoke all on function public.user_owns_batch(uuid) from public;
revoke all on function public.user_owns_batch_item(uuid) from public;
revoke all on function public.staff_can_view_batch(uuid) from public;
revoke all on function public.staff_can_view_order_item(uuid) from public;
revoke all on function public.staff_can_view_order(uuid) from public;
grant execute on function public.has_role(text) to anon, authenticated, service_role;
grant execute on function public.is_admin() to anon, authenticated, service_role;
grant execute on function public.is_staff() to anon, authenticated, service_role;
grant execute on function public.user_owns_cart(uuid) to authenticated, service_role;
grant execute on function public.user_owns_order(uuid) to anon, authenticated, service_role;
grant execute on function public.user_owns_order_item(uuid) to anon, authenticated, service_role;
grant execute on function public.user_owns_batch(uuid) to anon, authenticated, service_role;
grant execute on function public.user_owns_batch_item(uuid) to anon, authenticated, service_role;
grant execute on function public.staff_can_view_batch(uuid) to anon, authenticated, service_role;
grant execute on function public.staff_can_view_order_item(uuid) to anon, authenticated, service_role;
grant execute on function public.staff_can_view_order(uuid) to anon, authenticated, service_role;

-- Customer / staff / admin RPCs: authenticated only (functions check roles).
revoke all on function public.log_activity(text, text, text, jsonb) from public, anon;
revoke all on function public.record_login_activity(text) from public, anon;
revoke all on function public.validate_coupon(text) from public, anon;
revoke all on function public.can_review_product(uuid) from public, anon;
revoke all on function public.place_order(jsonb) from public, anon;
revoke all on function public.cancel_order(uuid) from public, anon;
revoke all on function public.order_status_counts() from public, anon;
revoke all on function public.approve_order(uuid, uuid[]) from public, anon;
revoke all on function public.reject_order(uuid, text) from public, anon;
revoke all on function public.assign_batch_items(uuid, jsonb) from public, anon;
revoke all on function public.remove_batch_item(uuid) from public, anon;
revoke all on function public.transition_batch(uuid, text) from public, anon;
revoke all on function public.collection_lookup(text) from public, anon;
revoke all on function public.record_collection(uuid, numeric, text, text, text, text, text) from public, anon;
revoke all on function public.adjust_stock(uuid, numeric, text) from public, anon;
revoke all on function public.save_product(jsonb) from public, anon;
revoke all on function public.admin_dashboard(timestamptz, timestamptz) from public, anon;
revoke all on function public.admin_report(text, timestamptz, timestamptz) from public, anon;

grant execute on function public.log_activity(text, text, text, jsonb) to authenticated, service_role;
grant execute on function public.record_login_activity(text) to authenticated, service_role;
grant execute on function public.validate_coupon(text) to authenticated, service_role;
grant execute on function public.can_review_product(uuid) to authenticated, service_role;
grant execute on function public.place_order(jsonb) to authenticated, service_role;
grant execute on function public.cancel_order(uuid) to authenticated, service_role;
grant execute on function public.order_status_counts() to authenticated, service_role;
grant execute on function public.approve_order(uuid, uuid[]) to authenticated, service_role;
grant execute on function public.reject_order(uuid, text) to authenticated, service_role;
grant execute on function public.assign_batch_items(uuid, jsonb) to authenticated, service_role;
grant execute on function public.remove_batch_item(uuid) to authenticated, service_role;
grant execute on function public.transition_batch(uuid, text) to authenticated, service_role;
grant execute on function public.collection_lookup(text) to authenticated, service_role;
grant execute on function public.record_collection(uuid, numeric, text, text, text, text, text) to authenticated, service_role;
grant execute on function public.adjust_stock(uuid, numeric, text) to authenticated, service_role;
grant execute on function public.save_product(jsonb) to authenticated, service_role;
grant execute on function public.admin_dashboard(timestamptz, timestamptz) to authenticated, service_role;
grant execute on function public.admin_report(text, timestamptz, timestamptz) to authenticated, service_role;

-- Service-role only: called by Edge Functions after JWT / webhook verification.
revoke all on function public.settle_payment(text, text, timestamptz) from public, anon, authenticated;
revoke all on function public.fail_payment(text, text) from public, anon, authenticated;
revoke all on function public.set_user_role(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.settle_payment(text, text, timestamptz) to service_role;
grant execute on function public.fail_payment(text, text) to service_role;
grant execute on function public.set_user_role(uuid, text, uuid) to service_role;
