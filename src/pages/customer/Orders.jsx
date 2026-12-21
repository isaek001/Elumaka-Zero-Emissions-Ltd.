import { useMemo, useState } from 'react'
import { ClipboardText, MagnifyingGlass, ShoppingCart } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { cn } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { OrderSummaryCard } from '../../components/order/OrderSummaryCard'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { Pagination } from '../../components/ui/Navigation'

const TABS = [
  { id: 'all', label: 'All orders' },
  { id: 'pending_payment', label: 'Unpaid' },
  { id: 'awaiting_approval', label: 'Awaiting approval' },
  { id: 'processing', label: 'Processing' },
  { id: 'in_transit', label: 'In transit' },
  { id: 'ready_for_pickup', label: 'Ready for pickup' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Rejected / cancelled' },
]

function matchesTab(order, tab) {
  switch (tab) {
    case 'pending_payment':
      return order.payment_status !== 'paid' && !['cancelled', 'rejected'].includes(order.order_status)
    case 'awaiting_approval':
      return order.payment_status === 'paid' && ['pending', 'partially_approved'].includes(order.approval_status)
    case 'processing':
      return order.approval_status === 'approved' && ['processing', 'placed'].includes(order.order_status)
    case 'in_transit':
      return order.order_status === 'in_transit'
    case 'ready_for_pickup':
      return order.order_status === 'ready_for_pickup'
    case 'completed':
      return order.order_status === 'completed'
    case 'cancelled':
      return ['cancelled', 'rejected'].includes(order.order_status) || order.approval_status === 'rejected'
    default:
      return true
  }
}

export default function Orders() {
  const { data: orders, loading, error, reload } = useAsync(() => api.orders.listMine(), [])
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 8

  const counts = useMemo(() => {
    const map = {}
    for (const item of TABS) map[item.id] = (orders ?? []).filter((order) => matchesTab(order, item.id)).length
    return map
  }, [orders])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (orders ?? []).filter((order) => {
      if (!matchesTab(order, tab)) return false
      if (!q) return true
      return (
        order.order_number.toLowerCase().includes(q) ||
        (order.items ?? []).some((item) => item.product_name.toLowerCase().includes(q))
      )
    })
  }, [orders, tab, search])

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div>
      <PageHeader
        title="My orders"
        description="Every order you have placed, with its payment and approval status."
        actions={
          <Button to="/account/shop" variant="secondary" icon={ShoppingCart}>
            Browse products
          </Button>
        }
      />

      <div className="mb-4 space-y-3">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id)
                setPage(1)
              }}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-caption font-medium transition-colors',
                tab === item.id
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-body hover:border-brand/40 hover:text-ink',
              )}
            >
              {item.label}
              <span
                className={cn(
                  'tnum rounded-full px-1.5 text-[11px] font-semibold',
                  tab === item.id ? 'bg-white/20 text-white' : 'bg-surface text-body',
                )}
              >
                {counts[item.id] ?? 0}
              </span>
            </button>
          ))}
        </div>

        <div className="relative max-w-md">
          <MagnifyingGlass
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder="Search by order number or product"
            aria-label="Search orders"
            className="field pl-9"
          />
        </div>
      </div>

      {loading && <LoadingBlock label="Loading your orders…" />}
      {error && <ErrorState title="Could not load your orders" message={error.message} onRetry={reload} />}

      {!loading && !error && (
        <>
          {paged.length === 0 ? (
            <EmptyState
              icon={ClipboardText}
              title={search ? 'No orders match your search' : 'No orders in this view'}
              description={
                (orders ?? []).length === 0
                  ? 'When you place an order, it will appear here with its payment and delivery status.'
                  : 'Try a different tab or search term.'
              }
              action={
                (orders ?? []).length === 0 ? (
                  <Button to="/account/shop" icon={ShoppingCart}>
                    Browse products
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setTab('all')
                      setSearch('')
                    }}
                  >
                    Clear filters
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {paged.map((order) => (
                <OrderSummaryCard key={order.id} order={order} />
              ))}
            </div>
          )}
          <Pagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
