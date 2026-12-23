-- ============================================================================
-- Elumaka Zero Emissions Ltd. — Migration 9
-- Delivery-only ordering, service images and high voltage battery service
--
-- * Removes pickup / collection points from active workflows and settings.
-- * Retires the collection officer role.
-- * Adds the High voltage battery and monitoring system service and images
--   for every service.
-- * Replaces the order, batch and reporting RPCs with delivery-only versions.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Keep the seeded 200W portable panel available to order
-- ----------------------------------------------------------------------------
update public.products
set stock_quantity = 20, updated_at = now()
where id = '22222222-2222-4222-8222-222222222204'
  and stock_quantity <= 0;

-- ----------------------------------------------------------------------------
-- Services: image_url column, images and the new high voltage service
-- ----------------------------------------------------------------------------
alter table public.services add column if not exists image_url text;

update public.services
set image_url = '/service-installation.jpg', updated_at = now()
where id in (
  '33333333-3333-4333-8333-333333333301',
  '33333333-3333-4333-8333-333333333304'
);

update public.services
set image_url = '/service-maintenance.jpg', updated_at = now()
where id in (
  '33333333-3333-4333-8333-333333333302',
  '33333333-3333-4333-8333-333333333303'
);

insert into public.services (id, title, summary, description, image_url, price_from, is_active, sort_order) values
  ('33333333-3333-4333-8333-333333333305', 'High voltage battery and monitoring system',
   'High voltage battery storage design, installation and live system monitoring.',
   'We specify, install and commission high voltage lithium battery systems with compatible inverters, then configure monitoring so you can follow state of charge, charge and discharge activity and system alarms. The service covers battery rack installation, high voltage cabling, protective devices, commissioning checks and a monitoring handover.',
   '/service-high-voltage-battery.jpg', 350000, true, 5)
on conflict (id) do update
set title = excluded.title,
    summary = excluded.summary,
    description = excluded.description,
    image_url = excluded.image_url,
    price_from = excluded.price_from,
    is_active = excluded.is_active,
    sort_order = excluded.sort_order,
    updated_at = now();

-- ----------------------------------------------------------------------------
-- Site settings: delivery-only content and no collection locations / pickup FAQs
-- ----------------------------------------------------------------------------
update public.site_settings
set value = to_jsonb('Verified payments via Paystack · Delivery nationwide'::text),
    updated_at = now()
where key = 'announcement';

update public.site_settings
set value = jsonb_set(
      value,
      '{subtitle}',
      to_jsonb('Genuine panels, inverters and batteries with clear specifications, verified payments and tracked delivery across Nigeria.'::text)
    ),
    updated_at = now()
where key = 'hero';

update public.site_settings
set value = jsonb_set(
      value,
      '{body}',
      to_jsonb('Compare real specifications, confirm stock before you pay, and follow every unit from approval to delivery.'::text)
    ),
    updated_at = now()
where key = 'promo';

update public.site_settings
set value = $json$[
  {
    "q": "How do I know a product is in stock?",
    "a": "Stock levels shown on each product page come directly from our inventory records. If a product is unavailable, the add-to-cart action is disabled until stock is replenished."
  },
  {
    "q": "When is my order approved?",
    "a": "Payment confirmation is automatic, but every order is reviewed by our team before it enters shipping. You will see the approval status in My Orders and receive a notification when it changes."
  },
  {
    "q": "Can my order be shipped in parts?",
    "a": "Yes. If you buy several units, they can travel in different shipping batches. Each batch is tracked separately, and your purchase page shows exactly how many units are assigned, shipped, arrived and delivered."
  },
  {
    "q": "How is my order delivered?",
    "a": "Orders are delivered to the address you provide at checkout. We confirm dispatch and arrival through your account notifications, and you can follow each shipping batch from your purchases page."
  },
  {
    "q": "Are payments verified?",
    "a": "Every Paystack transaction is verified on our backend before an order is marked as paid. A browser success message alone is never treated as proof of payment."
  }
]$json$::jsonb,
    updated_at = now()
where key = 'faqs';

delete from public.site_settings where key = 'collection_locations';

-- ----------------------------------------------------------------------------
-- Retire the collection officer role
-- ----------------------------------------------------------------------------
update public.user_roles
set role = 'customer'
where role = 'collection_officer';

alter table public.user_roles drop constraint if exists user_roles_role_check;
alter table public.user_roles
  add constraint user_roles_role_check check (role in ('customer', 'admin'));

alter table public.orders drop constraint if exists orders_order_status_check;
alter table public.orders
  add constraint orders_order_status_check check (
    order_status in ('pending_payment', 'placed', 'processing', 'in_transit', 'completed', 'cancelled', 'rejected')
  );

alter table public.shipping_batches drop constraint if exists shipping_batches_status_check;
alter table public.shipping_batches
  add constraint shipping_batches_status_check check (
    status in ('preparing', 'ready_for_shipment', 'shipped', 'arrived', 'completed')
  );

-- ----------------------------------------------------------------------------
-- Delivery-only business logic
-- ----------------------------------------------------------------------------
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

  v_fulfilment := 'delivery';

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

  if nullif(trim(coalesce(p_customer ->> 'delivery_address', '')), '') is null
     or nullif(trim(coalesce(p_customer ->> 'city', '')), '') is null then
    raise exception 'A delivery address and city are required.';
  end if;

  insert into public.orders (
    user_id, customer_name, customer_email, customer_phone, fulfilment_method,
    delivery_address, state, city, delivery_notes,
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
    when 'complete' then
      if v_batch.status <> 'arrived' then
        raise exception 'This batch cannot move from % to %.', replace(v_batch.status, '_', ' '), 'delivered';
      end if;
      v_to := 'completed';
      v_note := 'Batch delivered';
    else
      raise exception 'Unknown batch action.';
  end case;

  select count(*) into v_item_count from public.shipping_batch_items where batch_id = p_batch_id;
  if p_action <> 'complete' and v_item_count = 0 then
    raise exception 'Add products to this batch before changing its status.';
  end if;
  update public.shipping_batches
  set status = v_to,
      shipped_at = case when p_action = 'ship' then now() else shipped_at end,
      actual_arrival_date = case when p_action = 'arrive' then current_date else actual_arrival_date end,
      completed_at = case when p_action = 'complete' then now() else completed_at end
  where id = p_batch_id;

  insert into public.batch_status_history (batch_id, status, note, created_by)
  values (p_batch_id, v_to, v_note, v_admin);

  if p_action in ('ship', 'arrive', 'complete') then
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
                   v_order.order_number, v_items_text, v_batch.batch_number, v_batch.destination),
            '/account/purchases', v_order.id, p_batch_id,
            'ship:' || p_batch_id::text || ':' || v_order.id::text
          );
        elsif p_action = 'arrive' then
          perform public._notify(
            v_order.user_id, 'batch_arrived', 'Batch arrived',
            format('Order %s: %s arrived at %s on %s. Your items are out for delivery.',
                   v_order.order_number, v_items_text, v_batch.destination, v_batch.batch_number),
            '/account/purchases', v_order.id, p_batch_id,
            'arrive:' || p_batch_id::text || ':' || v_order.id::text
          );
        elsif p_action = 'complete' then
          perform public._notify(
            v_order.user_id, 'order_delivered', 'Order delivered',
            format('Order %s: %s has been delivered to %s.',
                   v_order.order_number, v_items_text, v_batch.destination),
            '/account/purchases', v_order.id, p_batch_id,
            'complete:' || p_batch_id::text || ':' || v_order.id::text
          );
        end if;
      end if;

      if p_action = 'ship' then
        update public.orders set order_status = 'in_transit'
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
    'deliveredBatches', (
      select count(*) from public.shipping_batches b where b.status = 'completed'
    ),
    'deliveredUnits', (
      select coalesce(sum(bi.quantity), 0)::int
      from public.shipping_batch_items bi
      join public.shipping_batches b on b.id = bi.batch_id
      where b.status = 'completed'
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

    else
      v_result := '[]'::jsonb;
  end case;

  return v_result;
end;
$$;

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
  if p_role is null or p_role not in ('customer', 'admin') then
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

-- ----------------------------------------------------------------------------
-- Row Level Security: delivery-only policies, no staff collection desk
-- ----------------------------------------------------------------------------
drop policy if exists orders_select_access on public.orders;
create policy orders_select_access on public.orders
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists order_items_select_access on public.order_items;
create policy order_items_select_access on public.order_items
  for select to authenticated
  using (public.user_owns_order(order_id) or public.is_admin());

drop policy if exists shipping_batches_select_access on public.shipping_batches;
create policy shipping_batches_select_access on public.shipping_batches
  for select to authenticated
  using (public.is_admin() or public.user_owns_batch(id));

drop policy if exists shipping_batch_items_select_access on public.shipping_batch_items;
create policy shipping_batch_items_select_access on public.shipping_batch_items
  for select to authenticated
  using (public.is_admin() or public.user_owns_batch(batch_id));

drop policy if exists batch_status_history_select_access on public.batch_status_history;
create policy batch_status_history_select_access on public.batch_status_history
  for select to authenticated
  using (public.is_admin() or public.user_owns_batch(batch_id));

-- ----------------------------------------------------------------------------
-- Remove pickup / collection RPCs and the legacy collection records table
-- ----------------------------------------------------------------------------
drop table if exists public.collection_records cascade;
drop function if exists public.collection_lookup(text);
drop function if exists public.record_collection(uuid, numeric, text, text, text, text, text);
drop function if exists public.staff_can_view_batch(uuid);
drop function if exists public.staff_can_view_order_item(uuid);
drop function if exists public.staff_can_view_order(uuid);
drop function if exists public.is_staff();
