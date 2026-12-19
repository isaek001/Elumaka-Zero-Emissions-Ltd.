import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  ClipboardText,
  Headset,
  Heart,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingCart,
  Truck,
  UserCircle,
  Wallet,
} from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { MetricGrid, Panel, StatCard } from '../../components/dashboard/StatCard'
import { OrderSummaryCard } from '../../components/order/OrderSummaryCard'
import { ItemStatusBadge } from '../../components/order/OrderPieces'
import { ProductImage } from '../../components/commerce/Primitives'
import { NotificationList } from '../../components/notifications/NotificationList'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/Card'
import { InlineNotice, LoadingBlock, ErrorState, EmptyState } from '../../components/ui/States'
import { formatDate, formatNaira } from '../../lib/utils'

const QUICK_LINKS = [
  { to: '/account/orders', label: 'My orders', icon: ClipboardText, text: 'Review every order, its payment and approval status.' },
  { to: '/account/purchases', label: 'My purchases', icon: Package, text: 'Track each product unit from approval to collection.' },
  { to: '/account/pickup', label: 'Ready for pickup', icon: MapPin, text: 'See what is waiting for you and what to bring.' },
  { to: '/account/wishlist', label: 'Wishlist', icon: Heart, text: 'Products you saved for later.' },
  { to: '/account/payments', label: 'Payments', icon: Wallet, text: 'Every payment attempt and verified receipt.' },
  { to: '/account/profile', label: 'My profile', icon: UserCircle, text: 'Update your name, phone and delivery address.' },
  { to: '/account/support', label: 'Customer support', icon: Headset, text: 'Get help with an order, payment or collection.' },
]

export default function Overview() {
  const { profile, isAdmin, isStaff } = useAuth()
  const { data, loading, error, reload } = useAsync(async () => {
    const [stats, orders, purchases, pickup, notifications] = await Promise.all([
      api.orders.statsForCustomer(),
      api.orders.listMine(),
      api.orders.myPurchases(),
      api.orders.readyForPickup(),
      api.notifications.listMine(),
    ])
    return { stats, orders, purchases, pickup, notifications }
  }, [])

  const firstName = profile?.full_name?.split(' ')[0] ?? 'there'
  const locationParts = [profile?.city, profile?.state].filter(Boolean)

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Here is a summary of your orders, deliveries and collections."
        actions={
          <Button to="/account/shop" icon={ShoppingCart}>
            Continue shopping
          </Button>
        }
      />

      {loading && <LoadingBlock label="Loading your account overview…" />}
      {error && <ErrorState title="Could not load your overview" message={error.message} onRetry={reload} />}

      {data && (
        <div className="space-y-5">
          {data.stats.unpaidOrders > 0 && (
            <InlineNotice
              tone="warning"
              title="You have an order awaiting payment"
              action={
                <Button to="/account/orders" size="sm" variant="secondary">
                  View orders
                </Button>
              }
            >
              Unpaid orders are not reviewed or reserved for shipping. Complete payment from the order page to have
              your order reviewed by our team.
            </InlineNotice>
          )}

          <MetricGrid>
            <StatCard label="Total orders" value={data.stats.totalOrders} icon="ClipboardText" to="/account/orders" />
            <StatCard
              label="Awaiting approval"
              value={data.stats.pendingOrders}
              icon="ShieldCheck"
              tone="warning"
              hint="Paid orders being reviewed"
              to="/account/orders"
            />
            <StatCard
              label="In transit / ready"
              value={data.stats.shippedItems}
              icon="Truck"
              tone="info"
              hint="Units shipped or waiting"
              to="/account/shipping"
            />
            <StatCard
              label="Completed purchases"
              value={data.stats.completedPurchases}
              icon="Package"
              tone="success"
              hint={`${data.stats.readyForPickup} unit(s) ready for pickup`}
              to="/account/purchases"
            />
          </MetricGrid>

          <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
            <div className="space-y-5">
              {data.pickup.length > 0 && (
                <Panel
                  title="Ready for pickup"
                  description="These units have arrived and are waiting for you at your collection location."
                  action={
                    <Button to="/account/pickup" size="sm" variant="secondary" iconRight={ArrowRight}>
                      Pickup details
                    </Button>
                  }
                >
                  <ul className="space-y-2.5">
                    {data.pickup.slice(0, 3).map((item) => (
                      <li key={item.id} className="rounded-card border border-success/25 bg-success-soft/40 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-small font-semibold text-ink">
                            {item.quantity - item.collected_quantity > 0 ? item.remaining_quantity : item.quantity} ×{' '}
                            {item.product_name}
                          </p>
                          <span className="text-caption font-medium text-brand-deep">{item.order_number}</span>
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 text-caption text-body">
                          <MapPin size={14} className="shrink-0 text-brand" aria-hidden="true" />
                          {item.batch?.collection_location} · {item.batch?.batch_number}
                        </p>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}

              <Panel
                title="My products"
                description="Product units from your orders and how far along each one is."
                action={
                  <Button to="/account/purchases" size="sm" variant="secondary" iconRight={ArrowRight}>
                    All purchases
                  </Button>
                }
                bodyClassName="p-3"
              >
                {data.purchases.length === 0 ? (
                  <p className="px-1 py-2 text-small text-body">
                    Products you buy will appear here with their approval, shipping and pickup progress.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {data.purchases.slice(0, 4).map((item) => (
                      <li key={item.id}>
                        <Link
                          to="/account/purchases"
                          className="flex items-center gap-3 rounded-card border border-line p-2.5 transition-colors hover:border-brand/40 hover:bg-mint/30"
                        >
                          <ProductImage
                            src={item.product_image}
                            alt={item.product_name}
                            className="h-14 w-14 shrink-0 rounded-md border border-line"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-small font-semibold text-ink">{item.product_name}</p>
                            <p className="mt-0.5 text-caption text-muted tnum">
                              Qty {item.quantity} · {formatNaira(item.line_total)}
                            </p>
                            <p className="mt-0.5 text-caption text-muted">Order {item.order_number}</p>
                          </div>
                          <ItemStatusBadge status={item.stage} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>

              <section>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[17px] font-semibold text-ink">Recent orders</h2>
                  <Link to="/account/orders" className="inline-flex items-center gap-1 text-small font-semibold text-brand-dark hover:underline">
                    View all orders <ArrowRight size={14} weight="bold" />
                  </Link>
                </div>
                {data.orders.length === 0 ? (
                  <EmptyState
                    icon={ShoppingCart}
                    title="You have not placed an order yet"
                    description="Browse our solar panels, inverters, batteries and accessories to get started."
                    action={
                      <Button to="/account/shop" icon={ShoppingCart}>
                        Browse products
                      </Button>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {data.orders.slice(0, 3).map((order) => (
                      <OrderSummaryCard key={order.id} order={order} />
                    ))}
                  </div>
                )}
              </section>
            </div>

            <div className="space-y-5">
              <Panel
                title="Recent notifications"
                action={
                  <Button to="/account/notifications" size="sm" variant="ghost" icon={Bell}>
                    All
                  </Button>
                }
                bodyClassName="p-0"
              >
                <div className="max-h-[420px] overflow-y-auto p-3 scrollbar-thin">
                  <NotificationList items={data.notifications.slice(0, 5)} />
                </div>
              </Panel>

              <Panel
                title="Account details"
                description="Contact details used for orders."
                action={
                  <Button to="/account/profile" size="sm" variant="ghost">
                    Edit
                  </Button>
                }
              >
                <dl className="divide-y divide-line text-small">
                  <div className="flex items-start justify-between gap-3 pb-2">
                    <dt className="text-body">Full name</dt>
                    <dd className="text-right font-medium text-ink">{profile?.full_name || 'Not added'}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-3 py-2">
                    <dt className="text-body">Email</dt>
                    <dd className="min-w-0 truncate text-right font-medium text-ink">{profile?.email}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-3 py-2">
                    <dt className="text-body">Phone</dt>
                    <dd className="text-right font-medium text-ink">{profile?.phone || 'Not added'}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-3 py-2">
                    <dt className="text-body">Location</dt>
                    <dd className="text-right font-medium text-ink">
                      {locationParts.length ? locationParts.join(', ') : 'Not added'}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3 pt-2">
                    <dt className="text-body">Member since</dt>
                    <dd className="text-right font-medium text-ink">{formatDate(profile?.created_at)}</dd>
                  </div>
                </dl>
              </Panel>

              <Panel title="Quick links">
                <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
                  {QUICK_LINKS.map(({ to, label, icon: IconComponent, text }) => (
                    <li key={to}>
                      <Link
                        to={to}
                        className="flex items-start gap-2.5 rounded-card border border-line p-2.5 transition-colors hover:border-brand/40 hover:bg-mint/40"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-mint text-brand-dark">
                          <IconComponent size={17} aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-small font-semibold text-ink">{label}</span>
                          <span className="block text-caption text-body">{text}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                  {isStaff && (
                    <li>
                      <Link
                        to={isAdmin ? '/admin' : '/admin/pickup'}
                        className="flex items-start gap-2.5 rounded-card border border-line p-2.5 transition-colors hover:border-brand/40 hover:bg-mint/40"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-mint text-brand-dark">
                          <ShieldCheck size={17} aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-small font-semibold text-ink">Admin dashboard</span>
                          <span className="block text-caption text-body">
                            Review orders, products, payments and fulfilment.
                          </span>
                        </span>
                      </Link>
                    </li>
                  )}
                </ul>
              </Panel>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
