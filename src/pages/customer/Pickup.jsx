import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle, Clock, IdentificationCard, MapPin, Package, Phone, Storefront } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useSettings } from '../../context/SettingsContext'
import { formatDateTime, formatNaira } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { ProductImage } from '../../components/commerce/Primitives'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

export default function Pickup() {
  const { settings } = useSettings()
  const { data, loading, error, reload } = useAsync(async () => {
    const [ready, collections] = await Promise.all([api.orders.readyForPickup(), api.collections.myCollections()])
    return { ready, collections }
  }, [])

  const locations = useMemo(() => {
    const map = {}
    for (const location of settings.collection_locations ?? []) map[location.name] = location
    return map
  }, [settings])

  return (
    <div>
      <PageHeader
        title="Ready for pickup"
        description="Items that have arrived at your collection location and are waiting for you."
        actions={
          <Button to="/account/purchases" variant="secondary" icon={Package}>
            All purchases
          </Button>
        }
      />

      {loading && <LoadingBlock label="Loading pickup information…" />}
      {error && <ErrorState title="Could not load pickup information" message={error.message} onRetry={reload} />}

      {!loading && !error && (
        <div className="space-y-5">
          {data.ready.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="Nothing is ready for pickup right now"
              description="You will receive a notification as soon as your items arrive and are confirmed ready at your collection location."
              action={
                <Button to="/account/shipping" variant="secondary">
                  Track my shipments
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {data.ready.map((item) => {
                const batch = item.batch ?? {}
                const readyQty = Math.max(item.quantity - (item.collected_quantity ?? 0), 0)
                const raisedQty = Math.min(item.quantity, item.collected_quantity ?? 0)
                const location = locations[batch.collection_location]
                return (
                  <article key={`${item.id}-${batch.id ?? 'batch'}`} className="rounded-card border border-success/25 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-success-soft/50 px-4 py-3">
                      <p className="flex items-center gap-1.5 text-small font-semibold text-brand-deep">
                        <CheckCircle size={17} weight="fill" /> Ready for pickup
                      </p>
                      <p className="text-caption font-medium text-body">
                        {batch.batch_number} · Ready {batch.ready_for_pickup_at ? formatDateTime(batch.ready_for_pickup_at) : ''}
                      </p>
                    </div>
                    <div className="grid gap-4 p-4 lg:grid-cols-[1.4fr_1fr]">
                      <div>
                        <div className="flex gap-3">
                          <ProductImage
                            src={item.product_image}
                            alt={item.product_name}
                            className="h-20 w-20 shrink-0 rounded-md border border-line"
                          />
                          <div className="min-w-0">
                            <p className="text-small font-semibold text-ink">{item.product_name}</p>
                            <p className="mt-0.5 text-caption text-muted">
                              Order{' '}
                              <Link to={`/account/orders/${item.order_id}`} className="font-medium text-brand-dark hover:underline">
                                {item.order_number}
                              </Link>{' '}
                              · {formatNaira(item.unit_price)} each
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5 text-caption">
                              <span className="rounded-badge bg-soft px-2 py-1 font-semibold text-brand-dark tnum">
                                Ready to collect: {readyQty}
                              </span>
                              {raisedQty > 0 && (
                                <span className="rounded-badge bg-surface px-2 py-1 font-medium text-body tnum">
                                  Already collected: {raisedQty}
                                </span>
                              )}
                              <span className="rounded-badge bg-surface px-2 py-1 font-medium text-body tnum">
                                In this batch: {batch.quantity ?? item.quantity}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="mt-4 rounded-card border border-line bg-surface p-3">
                          <p className="text-caption font-semibold uppercase tracking-wide text-muted">Pickup instructions</p>
                          <p className="mt-1 text-small leading-relaxed text-body">
                            {batch.collection_instructions ||
                              'Bring your order number and a valid means of identification. Our team will confirm the units collected and record a collection reference.'}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-3 rounded-card border border-line p-3.5">
                        <div className="flex items-start gap-2.5">
                          <Storefront size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                          <div>
                            <p className="text-caption font-semibold uppercase tracking-wide text-muted">Collection location</p>
                            <p className="mt-0.5 text-small font-semibold text-ink">{batch.collection_location}</p>
                            {location ? (
                              <>
                                <p className="mt-0.5 text-caption text-body">{location.address}</p>
                                <p className="text-caption text-muted">
                                  {location.city}, {location.state}
                                </p>
                                <p className="mt-1 flex items-center gap-1 text-caption text-body">
                                  <Clock size={13} className="shrink-0" aria-hidden="true" /> {location.hours}
                                </p>
                              </>
                            ) : (
                              <p className="mt-0.5 text-caption text-body">
                                The exact address and pickup window are confirmed in your notification before you
                                travel.
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5 border-t border-line pt-3">
                          <IdentificationCard size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                          <div>
                            <p className="text-caption font-semibold uppercase tracking-wide text-muted">What to bring</p>
                            <ul className="mt-1 space-y-1 text-caption text-body">
                              <li>• Your order number ({item.order_number})</li>
                              <li>• A valid means of identification</li>
                              <li>• The phone number used for the order</li>
                            </ul>
                            <p className="mt-2 text-caption text-muted">
                              Someone else can collect on your behalf. They should present your order number and their
                              ID, and our team records who authorised the collection.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[17px] font-semibold text-ink">Collection history</h2>
              <Link to="/account/support" className="text-small font-semibold text-brand-dark hover:underline">
                Missing a collection? Contact support
              </Link>
            </div>
            {(data.collections ?? []).length === 0 ? (
              <EmptyState
                icon={Package}
                compact
                title="No collections recorded yet"
                description="Every unit you collect is recorded here with a collection reference."
              />
            ) : (
              <TableShell minWidth="min-w-[720px]">
                <thead>
                  <tr>
                    <Th>Collection reference</Th>
                    <Th>Product</Th>
                    <Th>Order</Th>
                    <Th align="right">Quantity</Th>
                    <Th>Collected by</Th>
                    <Th>Date</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.collections.length === 0 ? (
                    <TableEmpty colSpan={6}>No collections recorded.</TableEmpty>
                  ) : (
                    data.collections.map((record) => (
                      <TableRow key={record.id}>
                        <Td className="font-mono text-caption font-medium">{record.collection_reference}</Td>
                        <Td>{record.product_name}</Td>
                        <Td className="text-caption">{record.order_number}</Td>
                        <Td align="right" className="font-semibold tnum">
                          {record.quantity}
                        </Td>
                        <Td>{record.collected_by}</Td>
                        <Td className="text-caption text-body">{formatDateTime(record.collected_at)}</Td>
                      </TableRow>
                    ))
                  )}
                </tbody>
              </TableShell>
            )}
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-white p-4">
            <div className="flex items-start gap-2.5">
              <Phone size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <p className="text-small font-semibold text-ink">Need to check before you travel?</p>
                <p className="mt-0.5 text-caption text-body">
                  Call {settings.phone} during {settings.support_hours}.
                </p>
              </div>
            </div>
            <Button to="/account/support" variant="secondary" size="sm">
              Contact support
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
