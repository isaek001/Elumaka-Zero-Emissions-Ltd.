import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  Info,
  MagnifyingGlass,
  MapPin,
  Package,
  PaperPlaneTilt,
  PencilSimple,
  Plus,
  Trash,
  Truck,
  Warehouse,
} from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { useSettings } from '../../context/SettingsContext'
import { batchSchema, validate } from '../../lib/schemas'
import { BATCH_STATUS } from '../../lib/constants'
import { cn, formatDate, formatDateTime, formatNaira, formatNumber } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { ProgressBar } from '../../components/ui/Navigation'
import { Input, Select, Textarea } from '../../components/ui/Form'
import { ConfirmDialog, Modal } from '../../components/ui/Modal'
import { EmptyState, ErrorState, InlineNotice, LoadingBlock } from '../../components/ui/States'
import { BatchStatusBadge, ItemStatusBadge } from '../../components/order/OrderPieces'
import { ProductImage } from '../../components/commerce/Primitives'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

const ACTION_COPY = {
  ready: {
    title: 'Mark ready for shipment?',
    description:
      'The batch will be marked ready for shipment. You can still add or remove products until the batch is shipped.',
    confirmLabel: 'Mark ready',
    success: 'Batch marked ready for shipment.',
  },
  ship: {
    title: 'Ship this batch?',
    description:
      'Customers with units in this batch are notified that their products have shipped. Once shipped, products cannot be added to or removed from the batch.',
    confirmLabel: 'Ship batch',
    success: 'Batch shipped. Customers have been notified.',
  },
  arrive: {
    title: 'Confirm batch arrival?',
    description:
      'This confirms the batch has arrived at its destination. Customers are notified that their units have arrived and are being prepared.',
    confirmLabel: 'Confirm arrival',
    success: 'Batch arrival confirmed. Customers have been notified.',
  },
  pickup: {
    title: 'Mark products ready for pickup?',
    description:
      'Customers are notified that their units are ready for collection and shown your collection instructions. Collection can now be recorded from the pickup queue.',
    confirmLabel: 'Mark ready for pickup',
    success: 'Products are now ready for pickup. Customers have been notified.',
  },
  complete: {
    title: 'Complete this batch?',
    description: 'Every assigned unit has been collected. The batch will be closed and marked completed.',
    confirmLabel: 'Complete batch',
    success: 'Batch completed.',
  },
}

function dateInput(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

function itemStage(batch, item) {
  if (batch.status === 'completed' || item.remaining_quantity <= 0) return 'collected'
  if (batch.status === 'preparing' || batch.status === 'ready_for_shipment') return 'assigned'
  if (batch.status === 'shipped') return 'shipped'
  if (batch.status === 'arrived') return 'arrived'
  if (batch.status === 'ready_for_pickup') return 'ready_for_pickup'
  return 'assigned'
}

export default function BatchDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { settings } = useSettings()
  const { data: batch, loading, error, reload } = useAsync(() => api.batches.get(id), [id])

  const [confirm, setConfirm] = useState(null)
  const [working, setWorking] = useState(false)

  const [editOpen, setEditOpen] = useState(false)
  const [editValues, setEditValues] = useState(null)
  const [editErrors, setEditErrors] = useState({})
  const [editError, setEditError] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  const [assignOpen, setAssignOpen] = useState(false)
  const [assignSearch, setAssignSearch] = useState('')
  const [quantities, setQuantities] = useState({})
  const [assignError, setAssignError] = useState('')
  const [assigning, setAssigning] = useState(false)

  const [removeTarget, setRemoveTarget] = useState(null)
  const [removing, setRemoving] = useState(false)

  const {
    data: eligible,
    loading: eligibleLoading,
    error: eligibleError,
  } = useAsync(
    () => (assignOpen ? api.batches.eligibleItems({ search: assignSearch }) : Promise.resolve([])),
    [assignOpen, assignSearch],
  )

  useEffect(() => {
    if (!assignOpen) return
    setQuantities({})
    setAssignSearch('')
    setAssignError('')
  }, [assignOpen])

  const locations = settings.collection_locations ?? []

  const eligibleRows = eligible ?? []
  const remainingCapacity = batch?.remaining_capacity ?? 0
  const plannedTotal = useMemo(
    () =>
      eligibleRows.reduce((sum, row) => {
        const value = Number(quantities[row.id])
        return sum + (Number.isInteger(value) && value > 0 ? value : 0)
      }, 0),
    [eligibleRows, quantities],
  )

  if (loading && !batch) return <LoadingBlock label="Loading shipping batch…" />
  if (error) return <ErrorState title="Could not load this batch" message={error.message} onRetry={reload} />
  if (!batch) {
    return (
      <EmptyState
        icon={Truck}
        title="Shipping batch not found"
        description="This batch does not exist or may have been removed."
        action={
          <Button to="/admin/batches" icon={ArrowLeft}>
            Back to batches
          </Button>
        }
      />
    )
  }

  const items = batch.items ?? []
  const outstanding = items.reduce((sum, item) => sum + Number(item.remaining_quantity ?? 0), 0)
  const allCollected = items.length > 0 && outstanding === 0
  const editable = ['preparing', 'ready_for_shipment'].includes(batch.status)
  const loadPct = batch.max_capacity ? Math.round((batch.assigned_quantity / batch.max_capacity) * 100) : 0

  const runAction = async () => {
    if (!confirm) return
    setWorking(true)
    try {
      await api.batches.setStatus(batch.id, confirm.action)
      toast.success(ACTION_COPY[confirm.action].success)
      setConfirm(null)
      reload()
    } catch (statusError) {
      toast.error(statusError.message || 'The batch status could not be changed.')
      setConfirm(null)
    } finally {
      setWorking(false)
    }
  }

  const openEdit = () => {
    setEditValues({
      name: batch.name ?? '',
      shippingDate: dateInput(batch.shipping_date),
      expectedArrivalDate: dateInput(batch.expected_arrival_date),
      origin: batch.origin ?? '',
      destination: batch.destination ?? '',
      collectionLocation: batch.collection_location ?? '',
      collectionInstructions: batch.collection_instructions ?? '',
      maxCapacity: String(batch.max_capacity ?? ''),
      notes: batch.notes ?? '',
    })
    setEditErrors({})
    setEditError('')
    setEditOpen(true)
  }

  const updateEdit = (key) => (event) => {
    setEditValues((current) => ({ ...current, [key]: event.target.value }))
    setEditErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submitEdit = async (event) => {
    event.preventDefault()
    setEditError('')
    const result = validate(batchSchema, editValues)
    if (!result.success) {
      setEditErrors(result.errors)
      return
    }
    if (Number(result.data.maxCapacity) < Number(batch.assigned_quantity)) {
      setEditErrors((current) => ({
        ...current,
        maxCapacity: `Capacity cannot be less than the ${batch.assigned_quantity} unit(s) already assigned.`,
      }))
      return
    }
    if (new Date(result.data.expectedArrivalDate) < new Date(result.data.shippingDate)) {
      setEditErrors((current) => ({
        ...current,
        expectedArrivalDate: 'Expected arrival cannot be before the shipping date.',
      }))
      return
    }
    setSavingEdit(true)
    try {
      await api.batches.update(batch.id, result.data)
      toast.success('Batch details updated.')
      setEditOpen(false)
      reload()
    } catch (updateError) {
      setEditError(updateError.message || 'The batch could not be updated.')
    } finally {
      setSavingEdit(false)
    }
  }

  const submitAssign = async () => {
    setAssignError('')
    const planned = []
    for (const row of eligibleRows) {
      const raw = quantities[row.id]
      if (raw === undefined || raw === null || String(raw).trim() === '') continue
      const qty = Number(raw)
      if (!Number.isInteger(qty) || qty <= 0) {
        setAssignError(`Enter a positive whole number for ${row.product_name}.`)
        return
      }
      if (qty > row.remaining_quantity) {
        setAssignError(
          `Only ${row.remaining_quantity} unit(s) of ${row.product_name} from ${row.order_number} remain unassigned.`,
        )
        return
      }
      planned.push({ order_item_id: row.id, quantity: qty })
    }
    if (!planned.length) {
      setAssignError('Enter a quantity for at least one approved product line.')
      return
    }
    if (plannedTotal > remainingCapacity) {
      setAssignError(
        `This batch has ${remainingCapacity} unit(s) of capacity left, but ${plannedTotal} unit(s) were entered. Increase capacity or reduce quantities.`,
      )
      return
    }
    setAssigning(true)
    try {
      await api.batches.assign(batch.id, planned)
      toast.success(`${plannedTotal} unit(s) assigned to ${batch.batch_number}. Customers have been notified.`)
      setAssignOpen(false)
      reload()
    } catch (assignActionError) {
      setAssignError(assignActionError.message || 'Products could not be assigned to this batch.')
    } finally {
      setAssigning(false)
    }
  }

  const removeItem = async () => {
    if (!removeTarget) return
    setRemoving(true)
    try {
      await api.batches.removeItem(removeTarget.id)
      toast.success(`${removeTarget.product_name} assignment removed from this batch.`)
      setRemoveTarget(null)
      reload()
    } catch (removeError) {
      toast.error(removeError.message || 'The product could not be removed from this batch.')
      setRemoveTarget(null)
    } finally {
      setRemoving(false)
    }
  }

  return (
    <div>
      <Link
        to="/admin/batches"
        className="mb-3 inline-flex items-center gap-1.5 text-small font-medium text-body hover:text-brand-dark"
      >
        <ArrowLeft size={15} /> Back to shipping batches
      </Link>

      <PageHeader
        title={`${batch.batch_number} · ${batch.name}`}
        description={`${batch.origin} → ${batch.destination}`}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <BatchStatusBadge status={batch.status} />
            {editable && (
              <Button size="sm" variant="secondary" icon={PencilSimple} onClick={openEdit}>
                Edit
              </Button>
            )}
            {editable && (
              <Button size="sm" variant="secondary" icon={Plus} onClick={() => setAssignOpen(true)}>
                Add products
              </Button>
            )}
            {batch.status === 'preparing' && (
              <Button size="sm" variant="secondary" icon={CheckCircle} onClick={() => setConfirm({ action: 'ready' })}>
                Ready for shipment
              </Button>
            )}
            {['preparing', 'ready_for_shipment'].includes(batch.status) && (
              <Button size="sm" icon={PaperPlaneTilt} onClick={() => setConfirm({ action: 'ship' })}>
                Ship batch
              </Button>
            )}
            {batch.status === 'shipped' && (
              <Button size="sm" icon={Truck} onClick={() => setConfirm({ action: 'arrive' })}>
                Confirm arrival
              </Button>
            )}
            {batch.status === 'arrived' && (
              <Button size="sm" icon={CheckCircle} onClick={() => setConfirm({ action: 'pickup' })}>
                Mark ready for pickup
              </Button>
            )}
            {batch.status === 'ready_for_pickup' && (
              <Button
                size="sm"
                icon={CheckCircle}
                disabled={!allCollected}
                onClick={() => setConfirm({ action: 'complete' })}
                title={allCollected ? 'All units collected' : 'Collect all units before completing the batch'}
              >
                Complete batch
              </Button>
            )}
            {['arrived', 'ready_for_pickup'].includes(batch.status) && (
              <Button size="sm" variant="secondary" to="/admin/pickup">
                Pickup queue
              </Button>
            )}
          </div>
        }
      />

      {batch.status === 'ready_for_pickup' && !allCollected && (
        <InlineNotice tone="info" title="Collection in progress" className="mb-4">
          {outstanding} unit(s) are still awaiting collection. Record collections from the{' '}
          <Link to="/admin/pickup" className="font-semibold text-brand-dark underline">
            pickup queue
          </Link>{' '}
          — the batch can be completed once every assigned unit has been collected.
        </InlineNotice>
      )}

      {items.length === 0 && editable && (
        <InlineNotice
          tone="warning"
          title="This batch is empty"
          className="mb-4"
          action={
            <Button size="sm" icon={Plus} onClick={() => setAssignOpen(true)}>
              Add products
            </Button>
          }
        >
          Add approved units from one or more customer orders before moving the batch through the shipping workflow.
        </InlineNotice>
      )}

      <div className="mb-4 grid gap-3 lg:grid-cols-3">
        <section className="rounded-card border border-line bg-white p-4">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-mint text-brand-dark">
              <Warehouse size={17} />
            </span>
            <h2 className="text-[15px] font-semibold text-ink">Route &amp; collection</h2>
          </div>
          <dl className="space-y-2.5 text-small">
            <div>
              <dt className="text-caption text-muted">Origin</dt>
              <dd className="font-medium text-ink">{batch.origin}</dd>
            </div>
            <div>
              <dt className="text-caption text-muted">Destination</dt>
              <dd className="font-medium text-ink">{batch.destination}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-caption text-muted">
                <MapPin size={13} /> Collection location
              </dt>
              <dd className="font-medium text-ink">{batch.collection_location}</dd>
            </div>
            {batch.collection_instructions && (
              <div className="rounded-md bg-surface p-2.5">
                <dt className="text-caption font-semibold uppercase tracking-wide text-muted">Customer instructions</dt>
                <dd className="mt-1 text-caption leading-relaxed text-body">{batch.collection_instructions}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="rounded-card border border-line bg-white p-4">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-mint text-brand-dark">
              <Truck size={17} />
            </span>
            <h2 className="text-[15px] font-semibold text-ink">Schedule</h2>
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-3 text-small">
            <div>
              <dt className="text-caption text-muted">Shipping date</dt>
              <dd className="font-medium text-ink">{formatDate(batch.shipping_date)}</dd>
            </div>
            <div>
              <dt className="text-caption text-muted">Expected arrival</dt>
              <dd className="font-medium text-ink">{formatDate(batch.expected_arrival_date)}</dd>
            </div>
            <div>
              <dt className="text-caption text-muted">Shipped at</dt>
              <dd className="font-medium text-ink">{batch.shipped_at ? formatDateTime(batch.shipped_at) : 'Not yet'}</dd>
            </div>
            <div>
              <dt className="text-caption text-muted">Actual arrival</dt>
              <dd className="font-medium text-ink">
                {batch.actual_arrival_date ? formatDateTime(batch.actual_arrival_date) : 'Not yet'}
              </dd>
            </div>
            <div>
              <dt className="text-caption text-muted">Ready for pickup</dt>
              <dd className="font-medium text-ink">
                {batch.ready_for_pickup_at ? formatDateTime(batch.ready_for_pickup_at) : 'Not yet'}
              </dd>
            </div>
            <div>
              <dt className="text-caption text-muted">Completed</dt>
              <dd className="font-medium text-ink">
                {batch.completed_at ? formatDateTime(batch.completed_at) : 'Not yet'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-card border border-line bg-white p-4">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-mint text-brand-dark">
              <Package size={17} />
            </span>
            <h2 className="text-[15px] font-semibold text-ink">Load &amp; capacity</h2>
          </div>
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <p className="text-small font-semibold text-ink tnum">
              {formatNumber(batch.assigned_quantity)} of {formatNumber(batch.max_capacity)} units assigned
            </p>
            <span className="text-caption text-muted tnum">{loadPct}%</span>
          </div>
          <ProgressBar value={batch.assigned_quantity} max={batch.max_capacity} />
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-surface p-2">
              <dt className="text-[11px] text-muted">Capacity left</dt>
              <dd className="mt-0.5 text-small font-bold text-ink tnum">{formatNumber(batch.remaining_capacity)}</dd>
            </div>
            <div className="rounded-md bg-surface p-2">
              <dt className="text-[11px] text-muted">Customers</dt>
              <dd className="mt-0.5 text-small font-bold text-ink tnum">{batch.customer_count}</dd>
            </div>
            <div className="rounded-md bg-surface p-2">
              <dt className="text-[11px] text-muted">To collect</dt>
              <dd className="mt-0.5 text-small font-bold text-ink tnum">{formatNumber(outstanding)}</dd>
            </div>
          </dl>
          <p className="mt-3 border-t border-line pt-3 text-caption text-muted">
            Batch value:{' '}
            <strong className="font-semibold text-ink tnum">
              {formatNaira(items.reduce((sum, item) => sum + Number(item.unit_price) * Number(item.quantity), 0))}
            </strong>
          </p>
          {batch.notes && (
            <p className="mt-2 rounded-md bg-surface p-2.5 text-caption text-body">
              <span className="font-semibold text-ink">Notes:</span> {batch.notes}
            </p>
          )}
        </section>
      </div>

      <section className="mb-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[17px] font-semibold text-ink">Products in this batch ({items.length})</h2>
            <p className="mt-0.5 text-caption text-body">
              Units from different customer orders travelling together. Each line tracks its own collected quantity.
            </p>
          </div>
          {editable && (
            <Button size="sm" variant="secondary" icon={Plus} onClick={() => setAssignOpen(true)}>
              Add products
            </Button>
          )}
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={Package}
            compact
            title="No products assigned yet"
            description="Choose approved product units from paid orders. You can split an order across several batches."
            action={
              editable ? (
                <Button icon={Plus} onClick={() => setAssignOpen(true)}>
                  Add products
                </Button>
              ) : null
            }
          />
        ) : (
          <TableShell minWidth="min-w-[1040px]">
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th align="right">Assigned</Th>
                <Th align="right">Collected</Th>
                <Th align="right">Remaining</Th>
                <Th>Unit stage</Th>
                {editable && <Th align="right">Action</Th>}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <TableEmpty colSpan={editable ? 8 : 7}>No products in this batch.</TableEmpty>
              ) : (
                items.map((item) => (
                  <TableRow key={item.id}>
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <ProductImage
                          src={item.product_image}
                          alt={item.product_name}
                          className="h-11 w-11 shrink-0 rounded-md border border-line"
                        />
                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate text-small font-medium text-ink">{item.product_name}</p>
                          <p className="text-caption text-muted tnum">{formatNaira(item.unit_price)} each</p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      {item.order_id ? (
                        <Link
                          to={`/admin/orders/${item.order_id}`}
                          className="font-semibold text-brand-dark hover:underline"
                        >
                          {item.order_number}
                        </Link>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                      <p className="text-caption text-muted tnum">of {item.purchased_quantity} purchased</p>
                    </Td>
                    <Td>
                      <p className="font-medium text-ink">{item.customer_name}</p>
                      <p className="text-caption text-muted tnum">{item.customer_phone}</p>
                    </Td>
                    <Td align="right" className="tnum font-semibold">
                      {item.quantity}
                    </Td>
                    <Td align="right" className="tnum">
                      {item.collected_quantity ?? 0}
                    </Td>
                    <Td align="right" className={cn('tnum font-semibold', item.remaining_quantity > 0 ? 'text-warning' : 'text-success')}>
                      {item.remaining_quantity ?? 0}
                    </Td>
                    <Td>
                      <ItemStatusBadge status={itemStage(batch, item)} />
                    </Td>
                    {editable && (
                      <Td align="right">
                        <button
                          type="button"
                          onClick={() => setRemoveTarget(item)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-btn border border-line text-body hover:border-danger/40 hover:text-danger"
                          aria-label={`Remove ${item.product_name} from batch`}
                          title="Remove from batch"
                        >
                          <Trash size={15} />
                        </button>
                      </Td>
                    )}
                  </TableRow>
                ))
              )}
            </tbody>
          </TableShell>
        )}
      </section>

      <section className="rounded-card border border-line bg-white p-4">
        <h2 className="mb-3 text-[16px] font-semibold text-ink">Batch history</h2>
        {(batch.history ?? []).length === 0 ? (
          <p className="text-small text-muted">No history entries yet.</p>
        ) : (
          <ol className="space-y-3">
            {batch.history.map((entry) => (
              <li key={entry.id} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-body">
                  <Clock size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <BatchStatusBadge status={entry.status} />
                    <span className="text-caption text-muted tnum">{formatDateTime(entry.created_at)}</span>
                  </div>
                  {entry.note && <p className="mt-1 text-small text-body">{entry.note}</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => (working ? null : setConfirm(null))}
        onConfirm={runAction}
        title={confirm ? ACTION_COPY[confirm.action].title : ''}
        description={confirm ? ACTION_COPY[confirm.action].description : ''}
        confirmLabel={confirm ? ACTION_COPY[confirm.action].confirmLabel : 'Confirm'}
        loading={working}
      />

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => (removing ? null : setRemoveTarget(null))}
        onConfirm={removeItem}
        title="Remove product from batch?"
        description={
          removeTarget
            ? `${removeTarget.quantity} unit(s) of ${removeTarget.product_name} for ${removeTarget.customer_name} (${removeTarget.order_number}) will be removed from this batch and become available to assign to another batch.`
            : ''
        }
        confirmLabel="Remove from batch"
        tone="danger"
        loading={removing}
      />

      <Modal
        open={editOpen}
        onClose={() => (savingEdit ? null : setEditOpen(false))}
        title={`Edit ${batch.batch_number}`}
        description="Changes to dates, route, collection details and capacity are visible to staff immediately."
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditOpen(false)} disabled={savingEdit}>
              Cancel
            </Button>
            <Button type="submit" form="edit-batch-form" loading={savingEdit}>
              Save changes
            </Button>
          </div>
        }
      >
        {editValues && (
          <form id="edit-batch-form" onSubmit={submitEdit} noValidate className="space-y-4">
            {editError && <InlineNotice tone="danger">{editError}</InlineNotice>}
            <Input label="Batch name" required value={editValues.name} onChange={updateEdit('name')} error={editErrors.name} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Shipping date"
                type="date"
                required
                value={editValues.shippingDate}
                onChange={updateEdit('shippingDate')}
                error={editErrors.shippingDate}
              />
              <Input
                label="Expected arrival date"
                type="date"
                required
                value={editValues.expectedArrivalDate}
                onChange={updateEdit('expectedArrivalDate')}
                error={editErrors.expectedArrivalDate}
              />
              <Input label="Origin" required value={editValues.origin} onChange={updateEdit('origin')} error={editErrors.origin} />
              <Input
                label="Destination city / state"
                required
                value={editValues.destination}
                onChange={updateEdit('destination')}
                error={editErrors.destination}
              />
              <Select
                label="Collection location"
                required
                containerClassName="sm:col-span-2"
                value={editValues.collectionLocation}
                onChange={updateEdit('collectionLocation')}
                error={editErrors.collectionLocation}
              >
                <option value="">Select a collection location</option>
                {locations.map((location) => (
                  <option key={location.id ?? location.name} value={location.name}>
                    {location.name} — {location.city}, {location.state}
                  </option>
                ))}
                {editValues.collectionLocation &&
                  !locations.some((location) => location.name === editValues.collectionLocation) && (
                    <option value={editValues.collectionLocation}>{editValues.collectionLocation}</option>
                  )}
              </Select>
              <Input
                label="Maximum capacity (units)"
                type="number"
                min={Math.max(batch.assigned_quantity, 1)}
                step="1"
                required
                value={editValues.maxCapacity}
                onChange={updateEdit('maxCapacity')}
                error={editErrors.maxCapacity}
                hint={`${batch.assigned_quantity} unit(s) already assigned.`}
              />
              <Input label="Notes" optional value={editValues.notes} onChange={updateEdit('notes')} error={editErrors.notes} />
            </div>
            <Textarea
              label="Collection instructions for customers"
              optional
              rows={3}
              value={editValues.collectionInstructions}
              onChange={updateEdit('collectionInstructions')}
              error={editErrors.collectionInstructions}
            />
          </form>
        )}
      </Modal>

      <Modal
        open={assignOpen}
        onClose={() => (assigning ? null : setAssignOpen(false))}
        title={`Add products to ${batch.batch_number}`}
        description="Approved, unassigned units across all customer orders. Enter the quantity to place in this batch."
        size="xl"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-caption text-body">
              Planned: <strong className="font-semibold text-ink tnum">{plannedTotal}</strong> unit(s) · capacity left{' '}
              <strong className={cn('font-semibold tnum', plannedTotal > remainingCapacity ? 'text-danger' : 'text-ink')}>
                {remainingCapacity}
              </strong>
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setAssignOpen(false)} disabled={assigning}>
                Cancel
              </Button>
              <Button onClick={submitAssign} loading={assigning} disabled={!eligibleRows.length || eligibleLoading}>
                Assign to batch
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-3">
          {assignError && <InlineNotice tone="danger">{assignError}</InlineNotice>}
          <div className="relative">
            <MagnifyingGlass
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={assignSearch}
              onChange={(event) => setAssignSearch(event.target.value)}
              placeholder="Search by order number, customer or product"
              aria-label="Search approved unassigned products"
              className="field pl-9"
            />
          </div>

          {eligibleLoading && !eligible && <LoadingBlock label="Finding approved unassigned units…" rows={2} />}
          {eligibleError && <InlineNotice tone="danger">{eligibleError.message}</InlineNotice>}

          {!eligibleError && eligible && (
            <>
              {eligibleRows.length === 0 ? (
                <div className="rounded-card border border-dashed border-line px-4 py-8 text-center">
                  <Info size={22} className="mx-auto mb-2 text-muted" />
                  <p className="text-small font-medium text-ink">
                    {assignSearch ? 'No approved unassigned units match your search' : 'No approved units are waiting for a batch'}
                  </p>
                  <p className="mt-1 text-caption text-body">
                    Approve paid orders first. Units already fully assigned to batches do not appear here.
                  </p>
                </div>
              ) : (
                <ul className={cn('max-h-[46vh] space-y-2 overflow-y-auto pr-1 scrollbar-thin', eligibleLoading && 'opacity-60')}>
                  {eligibleRows.map((row) => {
                    const raw = quantities[row.id] ?? ''
                    const qty = Number(raw)
                    const invalid = raw !== '' && (!Number.isInteger(qty) || qty <= 0 || qty > row.remaining_quantity)
                    return (
                      <li key={row.id} className="rounded-card border border-line p-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <ProductImage
                            src={row.product_image}
                            alt={row.product_name}
                            className="h-12 w-12 shrink-0 rounded-md border border-line"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-small font-medium text-ink">{row.product_name}</p>
                            <p className="text-caption text-muted">
                              <Link
                                to={`/admin/orders/${row.order_id}`}
                                className="font-semibold text-brand-dark hover:underline"
                              >
                                {row.order_number}
                              </Link>{' '}
                              · {row.customer_name} · {row.customer_phone}
                            </p>
                            <p className="mt-0.5 text-caption text-body tnum">
                              Purchased {row.purchased_quantity} · already in batches {row.assigned_quantity} ·{' '}
                              <strong className="font-semibold text-brand-dark">unassigned {row.remaining_quantity}</strong>
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="1"
                              max={row.remaining_quantity}
                              step="1"
                              value={raw}
                              onChange={(event) => {
                                const value = event.target.value
                                setQuantities((current) => ({ ...current, [row.id]: value }))
                                setAssignError('')
                              }}
                              placeholder="Qty"
                              aria-label={`Quantity of ${row.product_name} from ${row.order_number}`}
                              className={cn('field h-10 w-20 px-2 text-right tnum', invalid && 'field-error')}
                            />
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setQuantities((current) => ({ ...current, [row.id]: String(row.remaining_quantity) }))
                                setAssignError('')
                              }}
                            >
                              All {row.remaining_quantity}
                            </Button>
                          </div>
                        </div>
                        {invalid && (
                          <p className="mt-2 text-caption font-medium text-danger">
                            Enter a whole number between 1 and {row.remaining_quantity}.
                          </p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </>
          )}
          {plannedTotal > remainingCapacity && (
            <InlineNotice tone="warning">
              Planned units exceed the {remainingCapacity} unit(s) of remaining capacity. Update the batch capacity or
              reduce the quantities.
            </InlineNotice>
          )}
        </div>
      </Modal>
    </div>
  )
}
