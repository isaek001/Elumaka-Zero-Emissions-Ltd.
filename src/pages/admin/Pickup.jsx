import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MagnifyingGlass, MapPin, Package, ShieldCheck } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAuth } from '../../context/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import { BATCH_STATUS } from '../../lib/constants'
import { cn, formatDateTime, formatNumber } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { BatchStatusBadge } from '../../components/order/OrderPieces'
import { ProductImage } from '../../components/commerce/Primitives'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

const TABS = [
  { id: 'all', label: 'All awaiting collection' },
  { id: 'ready_for_pickup', label: 'Ready for pickup' },
  { id: 'arrived', label: 'Arrived — not yet ready' },
]

export default function Pickup() {
  const { isAdmin } = useAuth()
  const { data: queue, loading, error, reload } = useAsync(() => api.batches.pickupQueue(), [])
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (queue ?? []).filter((item) => {
      if (tab !== 'all' && item.batch_status !== tab) return false
      if (!q) return true
      return `${item.order_number} ${item.customer_name} ${item.customer_phone} ${item.product_name} ${item.batch_number} ${item.collection_location}`
        .toLowerCase()
        .includes(q)
    })
  }, [queue, tab, search])

  const summary = useMemo(() => {
    const list = queue ?? []
    const ready = list.filter((item) => item.batch_status === 'ready_for_pickup')
    const arrived = list.filter((item) => item.batch_status === 'arrived')
    return {
      lines: list.length,
      units: list.reduce((sum, item) => sum + Number(item.remaining_quantity ?? 0), 0),
      readyLines: ready.length,
      readyUnits: ready.reduce((sum, item) => sum + Number(item.remaining_quantity ?? 0), 0),
      arrivedLines: arrived.length,
      customers: new Set(list.map((item) => item.customer_id)).size,
    }
  }, [queue])

  return (
    <div>
      <PageHeader
        title="Pickup queue"
        description="Units that have arrived or are ready for collection. Confirm pickup readiness, then record each collection at the desk."
        actions={
          <Button to="/admin/collections/verify" icon={ShieldCheck}>
            Verify collection
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Product lines waiting</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNumber(summary.lines)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Units awaiting collection</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNumber(summary.units)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Ready for pickup</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-success tnum">{formatNumber(summary.readyUnits)}</p>
          <p className="mt-1 text-[11px] text-muted">{summary.readyLines} line(s) across batches</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Arrived, not yet ready</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-warning tnum">{formatNumber(summary.arrivedLines)}</p>
          <p className="mt-1 text-[11px] text-muted">Mark ready from the batch page</p>
        </div>
      </div>

      {summary.arrivedLines > 0 && (
        <div className="mb-4 rounded-card border border-warning/30 bg-warning-soft/50 p-3.5 text-small text-[#92400e]">
          {summary.arrivedLines} line(s) are on arrived batches that have not been marked ready for pickup yet. Open the
          batch and choose <strong className="font-semibold">Mark ready for pickup</strong> so customers receive their
          pickup notification.
        </div>
      )}

      <div className="mb-4 space-y-3">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1.5 text-caption font-medium transition-colors',
                tab === item.id
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-body hover:border-brand/40 hover:text-ink',
              )}
            >
              {item.label}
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
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Order number, customer, phone, product or batch"
            aria-label="Search pickup queue"
            className="field pl-9"
          />
        </div>
      </div>

      {loading && !queue && <LoadingBlock label="Loading pickup queue…" />}
      {error && <ErrorState title="Could not load the pickup queue" message={error.message} onRetry={reload} />}

      {!error && queue && rows.length === 0 && !loading ? (
        <EmptyState
          icon={MapPin}
          title={search || tab !== 'all' ? 'No units match these filters' : 'Nothing is waiting for collection'}
          description={
            search || tab !== 'all'
              ? 'Try a different tab or search term.'
              : 'When a batch is marked ready for pickup, its uncollected units appear here.'
          }
          action={
            search || tab !== 'all' ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setTab('all')
                  setSearch('')
                }}
              >
                Clear filters
              </Button>
            ) : isAdmin ? (
              <Button to="/admin/batches" variant="secondary" icon={Package}>
                View shipping batches
              </Button>
            ) : null
          }
        />
      ) : (
        !error &&
        queue && (
          <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
            <TableShell minWidth="min-w-[1080px]">
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Batch &amp; location</Th>
                  <Th align="right">Qty in batch</Th>
                  <Th align="right">Collected</Th>
                  <Th align="right">Remaining</Th>
                  <Th>Status</Th>
                  <Th align="right">Action</Th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <TableEmpty colSpan={9}>No units match these filters.</TableEmpty>
                ) : (
                  rows.map((item) => (
                    <TableRow key={item.id}>
                      <Td>
                        <div className="flex items-center gap-2.5">
                          <ProductImage
                            src={item.product_image}
                            alt={item.product_name}
                            className="h-11 w-11 shrink-0 rounded-md border border-line"
                          />
                          <p className="max-w-[200px] truncate text-small font-medium text-ink">{item.product_name}</p>
                        </div>
                      </Td>
                      <Td>
                        {isAdmin && item.order_id ? (
                          <Link
                            to={`/admin/orders/${item.order_id}`}
                            className="font-semibold text-brand-dark hover:underline"
                          >
                            {item.order_number}
                          </Link>
                        ) : (
                          <span className="font-semibold text-ink">{item.order_number ?? '—'}</span>
                        )}
                      </Td>
                      <Td>
                        <p className="font-medium text-ink">{item.customer_name}</p>
                        <p className="text-caption text-muted tnum">{item.customer_phone}</p>
                      </Td>
                      <Td>
                        {isAdmin ? (
                          <Link
                            to={`/admin/batches/${item.batch_id}`}
                            className="font-semibold text-brand-dark hover:underline"
                          >
                            {item.batch_number}
                          </Link>
                        ) : (
                          <span className="font-semibold text-ink">{item.batch_number}</span>
                        )}
                        <p className="text-caption text-muted">{item.collection_location}</p>
                      </Td>
                      <Td align="right" className="tnum">
                        {item.quantity}
                      </Td>
                      <Td align="right" className="tnum">
                        {item.collected_quantity ?? 0}
                      </Td>
                      <Td align="right" className="tnum font-semibold text-warning">
                        {item.remaining_quantity}
                      </Td>
                      <Td>
                        <BatchStatusBadge status={item.batch_status} />
                        {item.batch_status === 'ready_for_pickup' && item.ready_for_pickup_at && (
                          <p className="mt-1 text-[11px] text-muted tnum">{formatDateTime(item.ready_for_pickup_at)}</p>
                        )}
                      </Td>
                      <Td align="right">
                        {item.batch_status === 'ready_for_pickup' ? (
                          <Link
                            to={`/admin/collections/verify?q=${encodeURIComponent(item.order_number)}`}
                            className="inline-flex h-8 items-center gap-1 rounded-btn border border-brand bg-brand px-2.5 text-caption font-semibold text-white hover:bg-brand-dark"
                          >
                            Record collection <ArrowRight size={12} weight="bold" />
                          </Link>
                        ) : isAdmin ? (
                          <Link
                            to={`/admin/batches/${item.batch_id}`}
                            className="inline-flex h-8 items-center gap-1 rounded-btn border border-line px-2.5 text-caption font-semibold text-brand-dark hover:border-brand hover:bg-mint"
                          >
                            Open batch
                          </Link>
                        ) : (
                          <span className="text-caption font-medium text-muted">Awaiting pickup readiness</span>
                        )}
                        <p className="mt-1 text-[10px] text-muted">{BATCH_STATUS[item.batch_status]?.label}</p>
                      </Td>
                    </TableRow>
                  ))
                )}
              </tbody>
            </TableShell>
          </div>
        )
      )}
    </div>
  )
}
