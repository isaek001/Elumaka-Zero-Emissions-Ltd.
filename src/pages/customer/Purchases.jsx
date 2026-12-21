import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Package, ShoppingCart } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { cn, formatDate, formatDateTime, formatNaira } from '../../lib/utils'
import { ITEM_STAGE_INDEX } from '../../lib/constants'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { ItemStatusBadge, TrackingTimeline, TrackerBar } from '../../components/order/OrderPieces'
import { ProductImage } from '../../components/commerce/Primitives'

const FILTERS = [
  { id: 'all', label: 'All units' },
  { id: 'open', label: 'In progress' },
  { id: 'approved', label: 'Approved' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'ready_for_pickup', label: 'Ready for pickup' },
  { id: 'collected', label: 'Collected' },
  { id: 'rejected', label: 'Rejected' },
]

function matchesFilter(item, filter) {
  if (filter === 'all') return true
  if (filter === 'open') return !['collected', 'rejected'].includes(item.stage)
  if (filter === 'shipped') return ['shipped', 'arrived', 'ready_for_pickup'].includes(item.stage)
  return item.stage === filter
}

export default function Purchases() {
  const { data: purchases, loading, error, reload } = useAsync(() => api.orders.myPurchases(), [])
  const [filter, setFilter] = useState('all')
  const [expanded, setExpanded] = useState(null)

  const counts = useMemo(() => {
    const map = {}
    for (const option of FILTERS) map[option.id] = (purchases ?? []).filter((p) => matchesFilter(p, option.id)).length
    return map
  }, [purchases])

  const filtered = useMemo(
    () => (purchases ?? []).filter((purchase) => matchesFilter(purchase, filter)),
    [purchases, filter],
  )

  return (
    <div>
      <PageHeader
        title="My purchases"
        description="Every product unit you have bought, tracked step by step from approval to collection — including partial shipments."
        actions={
          <Button to="/account/shop" variant="secondary" icon={ShoppingCart}>
            Browse products
          </Button>
        }
      />

      <div className="no-scrollbar -mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {FILTERS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setFilter(option.id)}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-caption font-medium transition-colors',
              filter === option.id
                ? 'border-brand bg-brand text-white'
                : 'border-line bg-white text-body hover:border-brand/40 hover:text-ink',
            )}
          >
            {option.label}
            <span
              className={cn(
                'tnum rounded-full px-1.5 text-[11px] font-semibold',
                filter === option.id ? 'bg-white/20 text-white' : 'bg-surface text-body',
              )}
            >
              {counts[option.id] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {loading && <LoadingBlock label="Loading your purchases…" />}
      {error && <ErrorState title="Could not load your purchases" message={error.message} onRetry={reload} />}

      {!loading && !error && (
        <>
          {filtered.length === 0 ? (
            <EmptyState
              icon={Package}
              title={(purchases ?? []).length === 0 ? 'No purchases yet' : 'No units in this view'}
              description={
                (purchases ?? []).length === 0
                  ? 'Once you place a paid order, each product unit will be tracked here.'
                  : 'Try a different filter to see your other purchases.'
              }
              action={
                (purchases ?? []).length === 0 ? (
                  <Button to="/account/shop" icon={ShoppingCart}>
                    Browse products
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={() => setFilter('all')}>
                    Show all units
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {filtered.map((item) => {
                const isOpen = expanded === item.id
                const stageIndex = ITEM_STAGE_INDEX[item.stage] ?? 0
                const inBatches = item.batches ?? []
                const assignedQty = inBatches.reduce((sum, batch) => sum + Number(batch.quantity ?? 0), 0)
                return (
                  <article key={item.id} className="rounded-card border border-line bg-white">
                    <div className="flex flex-col gap-3 p-4 sm:flex-row">
                      <ProductImage
                        src={item.product_image}
                        alt={item.product_name}
                        className="h-20 w-20 shrink-0 rounded-md border border-line"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-small font-semibold leading-snug text-ink">{item.product_name}</p>
                            <p className="mt-0.5 text-caption text-muted">
                              Order{' '}
                              <Link to={`/account/orders/${item.order_id}`} className="font-medium text-brand-dark hover:underline">
                                {item.order_number}
                              </Link>{' '}
                              · Placed {formatDate(item.order_date)}
                            </p>
                          </div>
                          <ItemStatusBadge status={item.stage} />
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-body">
                          <span className="tnum">
                            Purchased: <strong className="font-semibold text-ink">{item.quantity}</strong>
                          </span>
                          <span className="tnum">
                            Assigned to batches: <strong className="font-semibold text-ink">{assignedQty}</strong>
                          </span>
                          <span className="tnum">
                            Collected: <strong className="font-semibold text-ink">{item.collected_quantity ?? 0}</strong>
                          </span>
                          <span className="tnum">
                            Total: <strong className="font-semibold text-ink">{formatNaira(item.line_total)}</strong>
                          </span>
                        </div>

                        {item.stage !== 'rejected' && (
                          <div className="mt-3">
                            <TrackerBar stage={item.stage} />
                          </div>
                        )}

                        {item.approval_status === 'rejected' && (
                          <p className="mt-2 text-caption text-danger">
                            This item was rejected and is not eligible for shipping. Contact support for a refund review.
                          </p>
                        )}

                        {inBatches.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {inBatches.map((batch) => (
                              <span
                                key={batch.id}
                                className="inline-flex items-center gap-1.5 rounded-badge border border-line bg-surface px-2 py-1 text-[11px] text-body"
                              >
                                <span className="font-semibold text-ink">{batch.batch_number}</span>
                                <span className="tnum">{batch.quantity} unit(s)</span>
                                <Badge size="sm" tone={batch.status === 'completed' ? 'success' : 'info'}>
                                  {batch.status.replace(/_/g, ' ')}
                                </Badge>
                              </span>
                            ))}
                          </div>
                        )}

                        {item.stage !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => setExpanded(isOpen ? null : item.id)}
                            aria-expanded={isOpen}
                            className="mt-3 inline-flex items-center gap-1 text-caption font-semibold text-brand-dark hover:underline"
                          >
                            {isOpen ? 'Hide tracking timeline' : 'View tracking timeline'}
                            <ArrowRight size={13} weight="bold" className={cn('transition-transform', isOpen && 'rotate-90')} />
                          </button>
                        )}

                        {isOpen && item.stage !== 'rejected' && (
                          <div className="mt-3 grid gap-4 rounded-card border border-line bg-surface p-3 lg:grid-cols-2">
                            <div>
                              <p className="mb-2 text-caption font-semibold uppercase tracking-wide text-muted">Progress</p>
                              <TrackingTimeline stage={item.stage} timeline={item.timeline ?? {}} />
                            </div>
                            <div>
                              <p className="mb-2 text-caption font-semibold uppercase tracking-wide text-muted">Batch details</p>
                              {inBatches.length === 0 ? (
                                <p className="text-small text-body">
                                  Not yet assigned to a shipping batch. You will be notified as soon as it is assigned.
                                </p>
                              ) : (
                                <ul className="space-y-2">
                                  {inBatches.map((batch) => (
                                    <li key={batch.id} className="rounded-md border border-line bg-white p-2.5 text-caption">
                                      <p className="flex items-center justify-between gap-2 text-small font-semibold text-ink">
                                        {batch.batch_number}
                                        <span className="tnum">{batch.quantity} unit(s)</span>
                                      </p>
                                      <p className="mt-1 text-body">
                                        Collection: <span className="font-medium text-ink">{batch.collection_location}</span>
                                      </p>
                                      {batch.shipped_at && <p className="text-body">Shipped {formatDateTime(batch.shipped_at)}</p>}
                                      {batch.actual_arrival_date && (
                                        <p className="text-body">Arrived {formatDateTime(batch.actual_arrival_date)}</p>
                                      )}
                                      {batch.ready_for_pickup_at && (
                                        <p className="text-success">Ready for pickup {formatDateTime(batch.ready_for_pickup_at)}</p>
                                      )}
                                      {batch.status === 'ready_for_pickup' && batch.collection_instructions && (
                                        <p className="mt-1 text-body">{batch.collection_instructions}</p>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {item.stage === 'ready_for_pickup' && (
                                <Button to="/account/pickup" size="sm" className="mt-3" iconRight={ArrowRight}>
                                  Pickup instructions
                                </Button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
