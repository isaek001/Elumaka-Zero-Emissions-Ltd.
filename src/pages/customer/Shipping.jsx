import { useMemo } from 'react'
import { MapPin, Package, Truck } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { formatDateTime } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { BatchStatusBadge, ItemStatusBadge, TrackerBar } from '../../components/order/OrderPieces'
import { ProductImage } from '../../components/commerce/Primitives'

export default function Shipping() {
  const { data: purchases, loading, error, reload } = useAsync(() => api.orders.myPurchases(), [])

  const { batches, unassigned } = useMemo(() => {
    const map = new Map()
    const waiting = []
    for (const item of purchases ?? []) {
      if (item.stage === 'rejected') continue
      if (!item.batches?.length) {
        if (['approved', 'placed'].includes(item.stage)) waiting.push(item)
        continue
      }
      for (const batch of item.batches) {
        if (!map.has(batch.id)) map.set(batch.id, { ...batch, items: [] })
        map.get(batch.id).items.push({
          purchaseId: item.id,
          order_number: item.order_number,
          product_name: item.product_name,
          product_image: item.product_image,
          stage: item.stage,
          quantity: batch.quantity,
          purchased: item.quantity,
          collected: item.collected_quantity ?? 0,
          timeline: item.timeline ?? {},
        })
      }
    }
    return { batches: [...map.values()], unassigned: waiting }
  }, [purchases])

  return (
    <div>
      <PageHeader
        title="Shipping & tracking"
        description="Follow every batch your items travel in. When an order is split across batches, each batch is tracked separately."
        actions={
          <Button to="/account/purchases" variant="secondary" icon={Package}>
            Unit-by-unit view
          </Button>
        }
      />

      {loading && <LoadingBlock label="Loading your shipments…" />}
      {error && <ErrorState title="Could not load your shipments" message={error.message} onRetry={reload} />}

      {!loading && !error && (
        <div className="space-y-5">
          {batches.length === 0 && unassigned.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="Nothing is in shipping yet"
              description="Once your paid order is approved and assigned to a shipping batch, you will see its progress here."
              action={
                <Button to="/account/orders" variant="secondary">
                  View my orders
                </Button>
              }
            />
          ) : (
            <>
              {unassigned.length > 0 && (
                <section className="rounded-card border border-line bg-white p-4">
                  <h2 className="text-[16px] font-semibold text-ink">Approved — awaiting batch assignment</h2>
                  <p className="mt-1 text-small text-body">
                    These units are approved and will be added to a shipping batch shortly. You will be notified when
                    they are assigned.
                  </p>
                  <ul className="mt-3 divide-y divide-line">
                    {unassigned.map((item) => (
                      <li key={item.id} className="flex items-center gap-3 py-2.5">
                        <ProductImage
                          src={item.product_image}
                          alt={item.product_name}
                          className="h-11 w-11 shrink-0 rounded-md border border-line"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-small font-medium text-ink">{item.product_name}</p>
                          <p className="text-caption text-muted">
                            {item.order_number} · {item.quantity} unit(s)
                          </p>
                        </div>
                        <ItemStatusBadge status={item.stage} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {batches.map((batch) => (
                <article key={batch.id} className="overflow-hidden rounded-card border border-line bg-white">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[16px] font-semibold text-ink">{batch.batch_number}</h2>
                        <BatchStatusBadge status={batch.status} />
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-small text-body">
                        <MapPin size={15} className="shrink-0 text-brand" aria-hidden="true" />
                        {batch.collection_location}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {batch.status === 'ready_for_pickup' && (
                        <Button to="/account/pickup" size="sm" icon={MapPin}>
                          Pickup instructions
                        </Button>
                      )}
                      {['shipped', 'arrived'].includes(batch.status) && (
                        <Badge tone="info">
                          {batch.status === 'shipped' ? 'On the way to your collection point' : 'Arrived — being prepared for pickup'}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <dl className="grid gap-3 border-b border-line bg-surface px-4 py-3 text-caption sm:grid-cols-4">
                    <div>
                      <dt className="text-muted">Shipped</dt>
                      <dd className="mt-0.5 font-medium text-ink">{batch.shipped_at ? formatDateTime(batch.shipped_at) : 'Not yet'}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Arrived</dt>
                      <dd className="mt-0.5 font-medium text-ink">
                        {batch.actual_arrival_date ? formatDateTime(batch.actual_arrival_date) : 'Not yet'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Ready for pickup</dt>
                      <dd className="mt-0.5 font-medium text-ink">
                        {batch.ready_for_pickup_at ? formatDateTime(batch.ready_for_pickup_at) : 'Not yet'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Your units in this batch</dt>
                      <dd className="mt-0.5 font-medium text-ink tnum">
                        {batch.items.reduce((sum, item) => sum + item.quantity, 0)}
                      </dd>
                    </div>
                  </dl>

                  {batch.status === 'ready_for_pickup' && batch.collection_instructions && (
                    <div className="border-b border-line bg-success-soft/40 px-4 py-3 text-small text-brand-deep">
                      <strong className="font-semibold">Pickup instructions:</strong> {batch.collection_instructions}
                    </div>
                  )}

                  <ul className="divide-y divide-line">
                    {batch.items.map((item, index) => (
                      <li key={`${item.purchaseId}-${index}`} className="px-4 py-3.5">
                        <div className="flex items-start gap-3">
                          <ProductImage
                            src={item.product_image}
                            alt={item.product_name}
                            className="h-14 w-14 shrink-0 rounded-md border border-line"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <p className="text-small font-medium text-ink">{item.product_name}</p>
                                <p className="text-caption text-muted">
                                  Order {item.order_number} · {item.quantity} of {item.purchased} unit(s) in this batch
                                  {item.collected > 0 ? ` · ${item.collected} collected` : ''}
                                </p>
                              </div>
                              <ItemStatusBadge status={item.stage} />
                            </div>
                            {item.stage !== 'collected' && (
                              <div className="mt-2.5">
                                <TrackerBar stage={item.stage} />
                              </div>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </>
          )}

          {batches.length > 0 && (
            <p className="text-caption text-muted">
              You are notified at every stage: when a batch ships, arrives and is ready for pickup.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
