# Elumaka Zero Emissions Ltd. — Solar E-Commerce & Business Management Platform

A complete solar storefront and back-office workspace for **Elumaka Zero Emissions Ltd.**, built with **React + Vite**, **Tailwind CSS v4**, **Supabase**, and **Paystack**.

Customers can browse the catalogue, search and filter products, manage a cart and wishlist, check out with delivery or collection-hub pickup, pay online, and follow every unit they buy from approval to handover — including partial shipments across multiple batches. Administrators manage the catalogue, stock, orders, payments, shipping batches, collections, reports, settings and activity logs. Collection officers work a focused pickup-and-collection desk.

The UI follows `DESIGN.md`: white and green identity, Inter typography, Phosphor icons only, Nigerian Naira (₦) throughout, and responsive layouts for mobile and desktop.

---

## Quick start (local development)

Requirements: Node.js 20+ (verified on Node 24) and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

No environment variables are needed for local development. When `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are absent (or `VITE_FORCE_LOCAL_BACKEND=true`), the app automatically uses a **localStorage-backed backend** that mirrors the Supabase contract, so every workflow can be exercised end to end without a cloud project.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server at `http://localhost:5173` |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint source files |

### Demo accounts (local backend)

| Email | Password | Role |
| --- | --- | --- |
| `admin@elumaka.ng` | `Password123!` | Administrator |
| `customer@elumaka.ng` | `Password123!` | Customer |
| `customer2@elumaka.ng` | `Password123!` | Customer |
| `officer@elumaka.ng` | `Password123!` | Collection officer |

Where each role lands after signing in:

- **Administrator** → `/admin` (full workspace).
- **Collection officer** → `/admin/pickup` (pickup queue). The sidebar only exposes **Ready for pickup**, **Verify collection** and **Collection records**; any other `/admin/*` route shows "Administrator access required" with a link back to the pickup desk.
- **Customer** → `/account`.

Local data lives in browser `localStorage` under `elumaka.local.v2` and `elumaka.session.v1`. Administrators can wipe and reseed it from **Settings → Reset demo data** (only appears in local mode).

---

## Backend modes

| Mode | When it is used | Storage / API |
| --- | --- | --- |
| **Local** | `VITE_SUPABASE_*` values are empty, or `VITE_FORCE_LOCAL_BACKEND=true` | `src/data/localBackend.js` persists a relational store in `localStorage` using the same API contract as production |
| **Supabase** | `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set | `src/data/supabaseBackend.js` calls Supabase Postgres RPCs, RLS-scoped tables and Edge Functions |

Both backends expose the same `api` surface (`auth`, `catalog`, `cart`, `wishlist`, `reviews`, `orders`, `payments`, `batches`, `collections`, `notifications`, `admin`, `realtime`), selected in `src/data/index.js`. `IS_LOCAL` and `BACKEND_MODE` are exported from there for UI decisions.

### Local payment simulator

In local mode, `api.payments.initialize(orderId, provider)` returns `authorization_url: /payment/simulate?reference=...`. That page is clearly labelled **Development gateway simulator** and never moves real money.

- **Pay ₦… successfully** verifies the payment on the local backend (same effect as a confirmed provider callback).
- **Simulate a failed payment** marks that attempt as failed and leaves the order unpaid.
- **Retry payment** on a failed attempt starts a brand-new reference for the same order (`ELM-<PROVIDER>-<timestamp>-<suffix>`); failed references are never reused.
- **Return to order without paying** keeps the order awaiting payment; unpaid orders can be cancelled by the customer and release their reserved stock.

In live mode the same flow redirects to the provider's hosted checkout, then returns to `/payment/callback`, which verifies the payment **server-side only**. Secret keys never reach the browser.

---

## Production deployment (Supabase)

### 1. Create the project and configure the frontend

Create a project at [supabase.com](https://supabase.com), then copy `.env.example` to `.env.local` and fill in:

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
VITE_SITE_URL=https://<your-storefront-domain>
VITE_FORCE_LOCAL_BACKEND=false
```

`VITE_SITE_URL` is optional and only supplies the public base URL used to build payment callback links if the checkout does not pass one explicitly.

### 2. Apply the database migrations

The SQL is split into four ordered migrations in `supabase/migrations/`:

| File | Contents |
| --- | --- |
| `20261217000100_schema.sql` | Enums, tables, indexes, `updated_at` triggers, `handle_new_user` trigger (creates a profile and default `customer` role for every new `auth.users` row) |
| `20261217000200_functions.sql` | `SECURITY DEFINER` helper functions, business RPCs, and explicit `revoke`/`grant` privileges |
| `20261217000300_rls.sql` | Row Level Security enabled on every table with role-scoped policies |
| `20261217000400_seed.sql` | Sample catalogue, services, settings, coupon and collection locations (no users, orders, payments or reviews) |

Apply them with the Supabase CLI:

```bash
supabase link --project-ref <project-ref>
supabase db push
```

or paste the four files, in numeric order, into the Supabase SQL Editor. The migrations are idempotent-safe for a fresh project; run them once against an empty database.

There is **no `supabase/seed.sql`**; the seed data is the fourth migration.

### 3. Create users and assign roles

Demo users are intentionally **not** created by SQL, because accounts belong to Supabase Auth. Create them in **Authentication → Users → Add user** (enable **Auto Confirm User**), or with the Auth Admin API:

```bash
curl -X POST "https://<project-ref>.supabase.co/auth/v1/admin/users" \
  -H "apikey: <SERVICE_ROLE_KEY>" \
  -H "Authorization: Bearer <SERVICE_ROLE_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@elumaka.ng","password":"Password123!","email_confirm":true,"user_metadata":{"full_name":"Elumaka Administrator","phone":"08030000000"}}'
```

Every new user automatically receives a profile and the `customer` role. Promote staff roles in the SQL Editor (runs as `postgres`, which is permitted to call `set_user_role`):

```sql
select public.set_user_role((select id from auth.users where email = 'admin@elumaka.ng'), 'admin', null);
select public.set_user_role((select id from auth.users where email = 'officer@elumaka.ng'), 'collection_officer', null);
```

After at least one administrator exists, roles can also be changed in the admin UI (**Customers → customer detail**), which calls the `admin-set-role` Edge Function. That function re-checks the caller's JWT and admin role and refuses self-demotion.

### 4. Configure Edge Function secrets

Set these as Supabase function secrets — never in a `VITE_*` variable:

```bash
supabase secrets set \
  SUPABASE_URL=https://<project-ref>.supabase.co \
  SUPABASE_ANON_KEY=<anon-public-key> \
  SUPABASE_SERVICE_ROLE_KEY=<service-role-key> \
  PAYSTACK_SECRET_KEY=<paystack-secret> \
  SITE_URL=https://<your-storefront-domain>
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically in hosted Supabase; listing them is harmless. `SITE_URL` (or `APP_URL`) is only a fallback for payment callbacks. `PAYSTACK_PUBLIC_KEY` is documented in `.env.example` for completeness; the current functions authorize entirely with secret keys.

### 5. Deploy the Edge Functions

| Function | Auth | Env vars used | Purpose |
| --- | --- | --- | --- |
| `payment-initialize` | Caller JWT (order must belong to caller or caller is admin) | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, `SITE_URL`/`APP_URL` | Creates a pending payment with a fresh `ELM-PAYSTACK-<timestamp>-<suffix>` reference and returns `{ reference, provider, amount, authorization_url, mode: 'live' }` |
| `payment-verify` | Caller JWT (owner or admin) | same + `SITE_URL`/`APP_URL` | Confirms a payment with the provider, checks currency, amount (0.5 NGN tolerance) and ownership, then calls `settle_payment` or `fail_payment`; returns `{ status: 'paid', orderId, alreadyProcessed? }`, `{ status: 'pending', … }` or `{ error }` |
| `payment-webhook` | Provider signature (`--no-verify-jwt`) | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY` | Verifies `x-paystack-signature` as HMAC-SHA512 over the raw body, handles `charge.success` / `charge.failed` / `charge.reversed`, settles or fails idempotently and logs the outcome |
| `admin-set-role` | Caller JWT + admin role | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Body `{ userId, role }`; forbids self-demotion and calls `set_user_role` |
| `contact-message` | Public (`--no-verify-jwt`) with server-side validation and rate limiting | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `BREVO_API_KEY`, optional `CONTACT_EMAIL` / `BREVO_SENDER_EMAIL` / `BREVO_SENDER_NAME` | Stores contact and support messages in `service_requests` and emails them to `elumakazeltd@gmail.com` through Brevo |

Deploy:

```bash
supabase functions deploy payment-initialize payment-verify admin-set-role
supabase functions deploy payment-webhook --no-verify-jwt
supabase functions deploy contact-message --no-verify-jwt
```

`contact-message` needs a Brevo API key stored as a Function secret:

```bash
supabase secrets set BREVO_API_KEY=xkeysib-... CONTACT_EMAIL=elumakazeltd@gmail.com
```

The default sender is `elumakazeltd@gmail.com`; add it as a verified sender in
Brevo, or set `BREVO_SENDER_EMAIL` to another verified sender address. The
sender display name can be customised with `BREVO_SENDER_NAME`.

Shared code lives in `supabase/functions/_shared/` (`http.ts`, `supabase.ts`, `activity.ts`, `signature.ts`, `providers.ts`) and is bundled automatically by the Supabase CLI.

Then point each provider's webhook at:

```text
https://<project-ref>.supabase.co/functions/v1/payment-webhook
```

### 6. Build

```bash
npm run build
```

The production bundle splits vendor, chart and export (PDF/Excel) code into separate chunks; Vite's large-chunk warning for those libraries is expected.

---

## How payments settle

1. Checkout calls `place_order` (server-side pricing, stock reservation, coupon validation) and then `payments.initialize(orderId, provider)`.
2. `payment-initialize` re-checks the caller's ownership of the order and creates a fresh pending `payments` row with a unique reference before requesting a hosted checkout URL from Paystack.
3. The customer pays on the provider's page and returns to `/payment/callback?reference=...`.
4. `/payment/callback` calls `payment-verify`, which asks the provider for the authoritative status and confirms amount, currency and ownership before settling.
5. `payment-webhook` independently receives provider events and calls the same idempotent `settle_payment` / `fail_payment` RPCs. Replays, mismatched providers and unknown references are acknowledged and logged without double-crediting an order.

Only the service role can execute `settle_payment`, `fail_payment` and `set_user_role`, so browsers can never mark a payment as paid or change roles directly.

The exact browser-to-backend contract is implemented in `src/data/supabaseBackend.js` and mirrored in `src/data/localBackend.js`.

---

## Roles and security model

| Role | Label | Access |
| --- | --- | --- |
| `customer` | Customer | Storefront, cart, wishlist, checkout, own orders / purchases / payments / pickup / notifications, support requests and verified-purchase reviews |
| `admin` | Administrator | Full workspace: products, categories, inventory, orders, payments, customers, shipping batches, pickup queue, collection verification, collection records, reviews, services, notifications, reports, activity logs, settings |
| `collection_officer` | Collection officer | Pickup queue (`/admin/pickup`), collection verification (`/admin/collections/verify`) and collection records (`/admin/collections`) |

Enforcement layers:

- **Frontend routing**: `RequireAuth`, `RequireAdmin` and `RequireStaff` in `src/components/layout/AuthLayout.jsx`; the admin sidebar filters items by role. Route guards are convenience only — the database is the authority.
- **Row Level Security**: `supabase/migrations/20261217000300_rls.sql`. Customers read only their own carts, wishlists, orders, order items, payments, notifications and collection records. Staff can read the order, batch and payment rows needed for the pickup desk via `SECURITY DEFINER` helper predicates (`is_admin`, `is_staff`, `user_owns_*`, `staff_can_view_*`). Orders, order items, payments, batch items created by assignment and collection records are written only through RPCs, not by direct table writes. `notifications` updates are limited to marking a notification read, and `profiles` updates are limited to editable contact/address columns.
- **RPC checks**: every `SECURITY DEFINER` business function re-checks `auth.uid()` and the required role internally, uses an explicit `search_path`, and raises a clear error for unauthorised calls.
- **Edge Functions**: server-side secrets, JWT verification and signature checks as described above.
- **Public access**: anonymous visitors can read active catalogue data (categories, products, images, specs, services, reviews, public settings) and submit a service request; nothing else.

---

## Database overview

Main tables (all in `public`):

- **Identity**: `profiles`, `user_roles`, `login_activities`
- **Catalogue**: `categories`, `products`, `product_images`, `product_specs`, `product_reviews`, `services`, `service_requests`, `site_settings`, `coupons`
- **Shopping**: `carts`, `cart_items`, `wishlist_items`, `orders`, `order_status_history`, `payments`, `inventory_movements`
- **Fulfilment**: `shipping_batches`, `batch_status_history`, `shipping_batch_items`, `collection_records`
- **Engagement / audit**: `notifications`, `activity_logs`

Enums: `order_status`, `approval_status`, `payment_status`, `payment_provider`, `batch_status`, `item_stage`, `notification_type` (see the schema migration for current values).

### Partial shipments and collection

`shipping_batch_items` is the source of truth for fulfilment. Each row assigns a quantity of one approved order line to one batch, and a single order line can be split across several batches and several shipping events.

- Assigning stock checks approved-but-unassigned quantities and batch capacity inside `assign_batch_items` (row-locked, so concurrent assignments cannot over-allocate).
- A batch moves through `preparing → ready_for_shipment → shipped → arrived → ready_for_pickup → completed` via `transition_batch`, with each change written to `batch_status_history`.
- Collection officers record each handover against a specific batch assignment with `record_collection`; partial quantities are allowed and cumulative collected quantity can never exceed the assigned quantity or the purchased quantity.
- Customer-facing purchase tracking (`my_purchases`) derives `collected_quantity` from `collection_records` rather than from a stored counter, so partial handovers across batches appear immediately. The local backend mirrors the same derivation.
- Completing a batch requires that every unit in it has been collected.

### RPC contract

| Function | Signature | Notes |
| --- | --- | --- |
| `place_order` | `(p_customer jsonb) → uuid` | Validates prices, stock, fulfilment method, collection location and coupon; reserves stock |
| `validate_coupon` | `(p_code text) → jsonb` | Checks active flag, expiry, minimum subtotal and maximum discount |
| `cancel_order` | `(p_order_id uuid) → jsonb` | Owner cancels an unpaid order; releases reserved stock |
| `approve_order` | `(p_order_id uuid, p_item_ids uuid[] default null) → jsonb` | Admin approves all or selected pending lines |
| `reject_order` | `(p_order_id uuid, p_reason text) → jsonb` | Admin rejects an order with a reason; releases stock |
| `assign_batch_items` | `(p_batch_id uuid, p_items jsonb) → jsonb` | Adds `{ order_item_id, quantity }` allocations to a preparing batch |
| `remove_batch_item` | `(p_batch_item_id uuid) → jsonb` | Admin removes an uncollected assignment from a preparing/ready batch |
| `transition_batch` | `(p_batch_id uuid, p_action text) → jsonb` | Advances the batch lifecycle with prerequisite checks |
| `collection_lookup` | `(p_query text) → table(...)` | Staff search for collectable units by order number, customer or product |
| `record_collection` | `(p_batch_item_id uuid, p_quantity numeric, p_collected_by text, p_id_type text, p_id_number text, p_authorised_by text, p_notes text) → jsonb` | Records a partial or full handover and notifies the customer |
| `adjust_stock` | `(p_product_id uuid, p_change numeric, p_reason text) → jsonb` | Admin stock adjustment with inventory movement |
| `save_product` | `(p_product jsonb) → uuid` | Creates or updates a product (admin only) |
| `admin_dashboard` | `(p_from timestamptz, p_to timestamptz) → jsonb` | Dashboard metrics for the selected period |
| `admin_report` | `(p_type text, p_from timestamptz, p_to timestamptz) → jsonb` | Returns the report rows directly as a JSON array |
| `order_status_counts` | `() → jsonb` | Counts for order status tabs |
| `can_review_product` | `(p_product_id uuid) → jsonb` | Verified-purchase check before a review can be submitted |
| `log_activity` | `(p_action text, p_entity_type text, p_entity_id text, p_details jsonb) → void` | Client-callable audit entry for non-financial events |
| `record_login_activity` | `(p_status text) → void` | Login audit trail |
| `settle_payment` | `(p_reference text, p_provider_reference text, p_paid_at timestamptz) → jsonb` | Service role only; idempotent payment settlement |
| `fail_payment` | `(p_reference text, p_reason text) → jsonb` | Service role only; marks a pending attempt failed |
| `set_user_role` | `(p_user_id uuid, p_role text, p_changed_by uuid) → jsonb` | Service role only; replaces the user's role and logs the change |

Reports in the admin UI (`/admin/reports`) cover **Sales & revenue, Orders, Customers, Payments, Inventory, Shipping batches, Pickup queue** and **Collections**, with downloadable **CSV**, **Excel** and **PDF** exports.

---

## Seed data (local and `20261217000400_seed.sql`)

- **4 categories**: Solar Panels, Solar Inverters, Solar Batteries, Solar Accessories.
- **12 sample products**, 4 installation/support **services**, 2 collection locations (`Lagos collection hub`, `Abuja collection point`).
- **Coupon `WELCOME5`**: 5% off, minimum subtotal ₦200,000, maximum discount ₦50,000.
- **Settings**: delivery fee ₦25,000, free-delivery threshold ₦1,500,000, company name, contact details, FAQs.
- **Deliberately not seeded**: reviews, ratings, sales counts, orders, payments or batches. Product prices and specifications are sample catalogue data — verify them with real supplier data before going live, and update them in **Admin → Products** or in the seed migration.

---

## Project structure

```text
public/                    Static hero, logo and product photos
src/
  main.jsx                 App entry
  index.css                Tailwind v4 import + @theme design tokens
  data/
    index.js               Backend selector, IS_LOCAL, api export
    supabaseBackend.js     Production RPC / Edge Function client
    localBackend.js        localStorage backend with the same contract
    seed.js                Local demo catalogue, settings, users
  lib/                     constants, schemas (Zod), utils, supabase client
  context/                 Auth, Cart, Wishlist, Settings, Toast providers
  hooks/                   useAsync, useAddToCart
  components/
    layout/                StoreLayout, CustomerLayout, AdminLayout, AuthLayout (route guards)
    ui/                    Button, Form controls, Modal/ConfirmDialog, States, Toast, Icon
    commerce/              Product cards, price/quantity primitives
    admin/                 Tables, stat cards, status badges, date range filter
    order/                 Tracking timeline and order summary pieces
  pages/
    public/                Home, Shop/listing, ProductDetail, Cart, Checkout,
                           PaymentSimulate, PaymentCallback, Services, About, Contact, …
    auth/                  Login, Register, VerifyEmail, ForgotPassword, ResetPassword
    customer/              Overview, Orders, OrderDetail, Purchases, Pickup, Payments,
                           Shipping, Wishlist, Notifications, Profile, Support
    admin/                 Dashboard, Products, ProductForm, Categories, Inventory,
                           Orders, OrderDetail, Payments, Customers, CustomerDetail,
                           Batches, BatchDetail, Pickup, CollectionVerify, Collections,
                           Reviews, Notifications, Services, Reports, ActivityLogs,
                           Settings, LoginActivity
supabase/
  migrations/              Four ordered SQL migrations (schema, functions, RLS, seed)
  functions/
    _shared/               http, supabase, activity, signature, providers helpers
    payment-initialize/
    payment-verify/
    payment-webhook/
    admin-set-role/
```

---

## Image credits and placeholders

| File | Work | Credit / licence |
| --- | --- | --- |
| `public/hero-solar.jpg` | "Solar Power Plant Keetmanshoop" | Hp.Baumeler, CC BY-SA 4.0, Wikimedia Commons |
| `public/products/panel.jpg` | "Closeup of solar panel IMG_9693" | John Englart (Takver), CC BY-SA 2.0, Flickr |
| `public/products/battery.jpg` | "VRLA Valve-Regulated Lead-Acid Batteries 82645" | Public Domain Photos, Flickr |
| `public/products/inverter.jpg` | Placeholder product photo | Flickr static image — artist, source URL and licence not yet confirmed |
| `public/products/controller.jpg` | Placeholder product photo | Flickr static image — artist, source URL and licence not yet confirmed |
| `public/products/streetlight.jpg` | Placeholder product photo | Flickr static image — artist, source URL and licence not yet confirmed |
| `public/products/installation.jpg` | Placeholder product photo | Flickr static image — artist, source URL and licence not yet confirmed |

Before launch, confirm the attribution and licence for the four placeholder photos (or replace them with your own licensed product photography) and add the matching credit lines here. `public/logo.jpeg` is the Elumaka logo supplied with the project. Branding and layout are original and do not copy any marketplace's identity.

---

## Going-live checklist

1. Apply all four migrations to a fresh Supabase project and verify RLS is enabled on every table.
2. Set Edge Function secrets and deploy the four functions (`payment-webhook` with `--no-verify-jwt`).
3. Register the webhook URL in the Paystack dashboard and test a live sandbox payment end to end, including a failed attempt and a webhook replay.
4. Create the real administrator account, then promote staff roles; remove or do not create the demo accounts in production.
5. Replace sample prices, specifications, phone numbers, addresses and FAQs with verified company data; confirm image licences above.
6. Configure the storefront domain in `VITE_SITE_URL` and the providers' callback settings, then run `npm run build`.
