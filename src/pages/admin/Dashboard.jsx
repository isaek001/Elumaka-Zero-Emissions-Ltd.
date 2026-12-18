import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowRight,
  Bell,
  ChartBar,
  Package,
  ShieldCheck,
  Truck,
  Users,
  Wallet,
  Warehouse,
} from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { DateRangeFilter } from '../../components/admin/DateRangeFilter'
import { MetricGrid, Panel, StatCard } from '../../components/dashboard/StatCard'
import { OrderSummaryCard } from '../../components/order/OrderSummaryCard'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/Card'
import { ErrorState, EmptyState } from '../../components/ui/States'
import { formatNaira, formatNairaCompact, formatNumber, resolveDateRange } from '../../lib/utils'
import { BATCH_STATUS } from '../../lib/constants'

const PIE_COLORS = ['#26231f', '#d9b98a', '#7a5f38', '#3d5d78', '#a13c32']
const CHART_COLORS = ['#26231f', '#d9b98a', '#7a5f38', '#3d5d78', '#a13c32', '#3c6b48']

function ChartTooltip({ active, payload, label, money = true }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-md border border-line bg-white px-3 py-2 text-caption shadow-dropdown">
      <p className="font-semibold text-ink">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey ?? entry.name} className="mt-0.5 text-body">
          {entry.name}: <span className="font-semibold text-ink tnum">{money ? formatNaira(entry.value) : formatNumber(entry.value)}</span>
        </p>
      ))}
    </div>
  )
}

const shortDate = (value) => {
  const date = new Date(value)
  return date.toLocaleDateString('en-NG', { day: '2-digit', month: 'short' })
}

export default function Dashboard() {
  const [range, setRange] = useState({ key: '30d', from: '', to: '' })
  const resolved = useMemo(() => resolveDateRange(range.key, range), [range])
  const { data, loading, error, reload } = useAsync(
    () => api.admin.dashboard(resolved),
    [resolved.from, resolved.to],
  )

  const salesData = useMemo(
    () => (data?.salesSeries ?? []).map((day) => ({ ...day, label: shortDate(day.date) })),
    [data],
  )

  const inventoryData = useMemo(
    () =>
      (data?.inventoryStatus ?? []).map((entry, index) => ({
        ...entry,
        color: [PIE_COLORS[0], PIE_COLORS[2], PIE_COLORS[4]][index] ?? PIE_COLORS[0],
      })),
    [data],
  )

  const m = data?.metrics

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Live operational picture built from real orders, payments, inventory, shipping batches and collections."
        actions={
          <>
            <Button to="/admin/reports" variant="secondary" icon={ChartBar}>
              Reports
            </Button>
            <Button to="/admin/orders?status=pending" icon={ShieldCheck}>
              Review orders
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <DateRangeFilter value={range} onChange={setRange} />
        <p className="text-caption text-muted">
          {loading ? 'Refreshing figures…' : `Showing data from ${shortDate(resolved.from)} to ${shortDate(resolved.to)}`}
        </p>
      </div>

      {error && <ErrorState title="Could not load the dashboard" message={error.message} onRetry={reload} className="mb-4" />}

      {!data && loading && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="skeleton h-[108px] rounded-card" />
          ))}
        </div>
      )}

      {data && m && (
        <div className="space-y-4">
          <MetricGrid className="xl:grid-cols-4">
            <StatCard
              label="Verified revenue"
              value={formatNaira(m.verifiedRevenue)}
              icon="Wallet"
              tone="success"
              hint={`${formatNumber(m.successfulPayments)} successful payment(s) in range`}
              to="/admin/payments"
            />
            <StatCard
              label="Orders in range"
              value={formatNumber(m.orders)}
              icon="ClipboardText"
              tone="brand"
              hint={`${formatNumber(m.approvedOrders)} approved · ${formatNumber(m.rejectedOrders)} rejected`}
              to="/admin/orders"
            />
            <StatCard
              label="Pending approvals"
              value={formatNumber(m.pendingOrders)}
              icon="ShieldCheck"
              tone="warning"
              hint="Paid orders waiting for review"
              to="/admin/orders?status=pending"
            />
            <StatCard
              label="Customers"
              value={formatNumber(m.customers)}
              icon="Users"
              tone="info"
              hint={`${formatNumber(m.newCustomers)} new · ${formatNumber(m.activeCustomers)} ordered in range`}
              to="/admin/customers"
            />
            <StatCard
              label="Active batches"
              value={formatNumber(m.preparingBatches + m.inTransitBatches + m.arrivedBatches)}
              icon="Truck"
              tone="brand"
              hint={`${formatNumber(m.preparingBatches)} preparing · ${formatNumber(m.inTransitBatches)} shipped · ${formatNumber(m.arrivedBatches)} arrived`}
              to="/admin/batches"
            />
            <StatCard
              label="Ready for pickup"
              value={formatNumber(m.readyBatches)}
              icon="MapPin"
              tone="success"
              hint={`${formatNumber(m.awaitingCollection)} unit(s) awaiting collection`}
              to="/admin/pickup"
            />
            <StatCard
              label="Stock alerts"
              value={formatNumber(m.lowStock + m.outOfStock)}
              icon="Warehouse"
              tone={m.lowStock + m.outOfStock > 0 ? 'warning' : 'neutral'}
              hint={`${formatNumber(m.lowStock)} low stock · ${formatNumber(m.outOfStock)} out of stock`}
              to="/admin/inventory"
            />
            <StatCard
              label="Units collected"
              value={formatNumber(m.collected)}
              icon="Package"
              tone="success"
              hint={`${formatNumber(m.products)} active products · ${formatNumber(m.batches)} total batches`}
              to="/admin/collections"
            />
          </MetricGrid>

          <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
            <Panel
              title="Revenue over time"
              description="Verified payments only, plotted by the date the payment was confirmed."
              action={
                <span className="rounded-badge bg-mint px-2 py-1 text-caption font-semibold text-brand-dark tnum">
                  {formatNaira(m.totalSales)} verified
                </span>
              }
            >
              {m.totalSales === 0 || salesData.length === 0 ? (
                <EmptyState
                  compact
                  icon={ChartBar}
                  title="No verified payments in this range"
                  description="Revenue appears here after the first payment is confirmed."
                />
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={salesData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#7a5f38" stopOpacity={0.28} />
                          <stop offset="100%" stopColor="#7a5f38" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ddd6c9" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#7b756b' }}
                        tickLine={false}
                        axisLine={{ stroke: '#ddd6c9' }}
                        minTickGap={24}
                      />
                      <YAxis
                        tickFormatter={(value) => formatNairaCompact(value)}
                        tick={{ fontSize: 11, fill: '#7b756b' }}
                        tickLine={false}
                        axisLine={false}
                        width={54}
                      />
                      <Tooltip content={<ChartTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        name="Revenue"
                        stroke="#7a5f38"
                        strokeWidth={2}
                        fill="url(#revenueFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>

            <Panel title="Payment providers" description="Verified payments split by provider.">
              {data.providerBreakdown.length === 0 ? (
                <EmptyState compact icon={Wallet} title="No verified payments yet" description="Provider split appears after the first verified payment." />
              ) : (
                <>
                  <div className="flex items-center gap-4">
                    <div className="h-[170px] w-[150px] shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={data.providerBreakdown}
                            dataKey="amount"
                            nameKey="provider"
                            innerRadius={44}
                            outerRadius={68}
                            paddingAngle={2}
                          >
                            {data.providerBreakdown.map((entry, index) => (
                              <Cell key={entry.provider} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip content={<ChartTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <ul className="min-w-0 flex-1 space-y-2.5">
                      {data.providerBreakdown.map((entry, index) => (
                        <li key={entry.provider} className="text-small">
                          <span className="flex items-center gap-1.5 font-semibold capitalize text-ink">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                            />
                            {entry.provider}
                          </span>
                          <span className="mt-0.5 block text-caption text-muted tnum">
                            {formatNaira(entry.amount)} · {entry.count} payment(s)
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <p className="mt-3 border-t border-line pt-3 text-caption text-muted">
                    Failed payments in range: <strong className="font-semibold text-ink tnum">{m.failedPayments}</strong> ·
                    Pending now: <strong className="font-semibold text-ink tnum">{m.pendingPayments}</strong>
                  </p>
                </>
              )}
            </Panel>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <Panel
              title="Top products"
              description="Ranked by paid order value in the selected range."
            >
              {data.topProducts.length === 0 ? (
                <EmptyState compact icon={Package} title="No paid sales in this range" />
              ) : (
                <ul className="space-y-3">
                  {data.topProducts.map((product, index) => {
                    const max = data.topProducts[0].revenue || 1
                    return (
                      <li key={product.name}>
                        <div className="flex items-baseline justify-between gap-2 text-small">
                          <span className="min-w-0 truncate text-ink">
                            <span className="mr-1.5 text-caption font-semibold text-muted tnum">{index + 1}.</span>
                            {product.name}
                          </span>
                          <span className="shrink-0 font-semibold text-ink tnum">{formatNaira(product.revenue)}</span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
                            <div
                              className="h-full rounded-full bg-brand"
                              style={{ width: `${Math.max((product.revenue / max) * 100, 4)}%` }}
                            />
                          </div>
                          <span className="w-14 text-right text-caption text-muted tnum">{product.units} unit(s)</span>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Panel>

            <Panel title="Inventory by day" description="Current stock position of active products.">
              {inventoryData.length === 0 ? (
                <EmptyState compact icon={Warehouse} title="No products" />
              ) : (
                <>
                  <div className="h-[160px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={inventoryData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ddd6c9" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#7b756b' }} tickLine={false} axisLine={{ stroke: '#ddd6c9' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#7b756b' }} tickLine={false} axisLine={false} />
                        <Tooltip content={<ChartTooltip money={false} />} cursor={{ fill: 'rgba(122,95,56,0.07)' }} />
                        <Bar dataKey="value" name="Products" radius={[6, 6, 0, 0]} maxBarSize={48}>
                          {inventoryData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-caption">
                    <span className="text-muted tnum">
                      {formatNumber(m.lowStock)} low stock · {formatNumber(m.outOfStock)} out of stock
                    </span>
                    <Link to="/admin/inventory" className="font-semibold text-brand-dark hover:underline">
                      Manage inventory →
                    </Link>
                  </div>
                </>
              )}
            </Panel>

            <Panel title="Shipping batches" description="Batch pipeline across all statuses.">
              {data.batchPerformance.length === 0 ? (
                <EmptyState compact icon={Truck} title="No shipping batches yet" />
              ) : (
                <ul className="space-y-2">
                  {data.batchPerformance.map((entry) => (
                    <li
                      key={entry.status}
                      className="flex items-center justify-between gap-2 rounded-md border border-line px-3 py-2"
                    >
                      <span className="text-small capitalize text-ink">
                        {(BATCH_STATUS[entry.status]?.label ?? entry.status).toLowerCase()}
                      </span>
                      <span className="rounded-full bg-surface px-2 py-0.5 text-caption font-semibold text-ink tnum">
                        {entry.count}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                <Button to="/admin/batches" size="sm" variant="secondary" iconRight={ArrowRight}>
                  All batches
                </Button>
                <Button to="/admin/pickup" size="sm" variant="ghost" icon={Truck}>
                  Pickup queue
                </Button>
              </div>
            </Panel>
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
            <Panel
              title="Recent orders"
              description="Latest orders placed across the store."
              action={
                <Button to="/admin/orders" size="sm" variant="ghost" iconRight={ArrowRight}>
                  View all
                </Button>
              }
            >
              {data.recentOrders.length === 0 ? (
                <EmptyState compact icon={Package} title="No orders yet" description="New orders will appear here as customers check out." />
              ) : (
                <div className="space-y-3">
                  {data.recentOrders.map((order) => (
                    <OrderSummaryCard key={order.id} order={order} href={`/admin/orders/${order.id}`} showCustomer />
                  ))}
                </div>
              )}
            </Panel>

            <Panel title="What needs attention" description="Action queues updated live.">
              <ul className="space-y-2">
                {[
                  {
                    to: '/admin/orders?status=pending',
                    icon: ShieldCheck,
                    label: 'Orders awaiting approval',
                    count: data.metrics.pendingOrders,
                    tone: 'warning',
                  },
                  {
                    to: '/admin/batches',
                    icon: Truck,
                    label: 'Batches being prepared',
                    count: m.preparingBatches,
                    tone: 'info',
                  },
                  {
                    to: '/admin/pickup',
                    icon: Package,
                    label: 'Units awaiting collection',
                    count: m.awaitingCollection,
                    tone: 'brand',
                  },
                  {
                    to: '/admin/inventory',
                    icon: Warehouse,
                    label: 'Products at or below threshold',
                    count: m.lowStock + m.outOfStock,
                    tone: 'warning',
                  },
                  {
                    to: '/admin/reviews',
                    icon: Bell,
                    label: 'Reviews in the moderation queue',
                    count: null,
                    tone: 'neutral',
                  },
                ].map((item) => (
                  <li key={item.label}>
                    <Link
                      to={item.to}
                      className="flex items-center gap-2.5 rounded-md border border-line px-3 py-2.5 transition-colors hover:border-brand/40 hover:bg-mint/40"
                    >
                      <item.icon size={18} className="shrink-0 text-brand-dark" aria-hidden="true" />
                      <span className="min-w-0 flex-1 text-small text-ink">{item.label}</span>
                      {item.count !== null && (
                        <span className="rounded-full bg-surface px-2 py-0.5 text-caption font-semibold text-ink tnum">
                          {item.count}
                        </span>
                      )}
                      <ArrowRight size={14} className="shrink-0 text-muted" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      )}
    </div>
  )
}
