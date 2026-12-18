import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MagnifyingGlass, Plus, Truck } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { useSettings } from '../../context/SettingsContext'
import { batchSchema, validate } from '../../lib/schemas'
import { BATCH_STATUS } from '../../lib/constants'
import { cn, formatDate, formatNumber, formatNaira } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { ProgressBar } from '../../components/ui/Navigation'
import { Input, Select, Textarea } from '../../components/ui/Form'
import { Modal } from '../../components/ui/Modal'
import { EmptyState, ErrorState, InlineNotice, LoadingBlock } from '../../components/ui/States'
import { BatchStatusBadge } from '../../components/order/OrderPieces'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

const STATUS_TABS = [{ id: 'all', label: 'All batches' }, ...Object.entries(BATCH_STATUS).map(([id, meta]) => ({ id, label: meta.label }))]

const dateInput = (date) => {
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

const emptyForm = (locations) => {
  const today = new Date()
  const arrival = new Date(today)
  arrival.setDate(arrival.getDate() + 5)
  const defaultLocation = locations?.[0]
  return {
    name: '',
    shippingDate: dateInput(today),
    expectedArrivalDate: dateInput(arrival),
    origin: 'Lagos, Nigeria',
    destination: defaultLocation ? `${defaultLocation.city}, ${defaultLocation.state}` : '',
    collectionLocation: defaultLocation?.name ?? '',
    collectionInstructions: '',
    maxCapacity: '50',
    notes: '',
  }
}

export default function Batches() {
  const navigate = useNavigate()
  const toast = useToast()
  const { settings } = useSettings()
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const { data: batches, loading, error, reload } = useAsync(
    () => api.batches.list({ status, search }),
    [status, search],
  )

  const locations = settings.collection_locations ?? []
  const [createOpen, setCreateOpen] = useState(false)
  const [values, setValues] = useState(emptyForm(locations))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const openCreate = () => {
    setValues(emptyForm(locations))
    setErrors({})
    setFormError('')
    setCreateOpen(true)
  }

  const update = (key) => (event) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')
    const result = validate(batchSchema, values)
    if (!result.success) {
      setErrors(result.errors)
      return
    }
    if (new Date(result.data.expectedArrivalDate) < new Date(result.data.shippingDate)) {
      setErrors((current) => ({ ...current, expectedArrivalDate: 'Expected arrival cannot be before the shipping date.' }))
      return
    }
    setSaving(true)
    try {
      const created = await api.batches.create(result.data)
      toast.success(`${created.batch_number} created. Add products from approved orders to fill it.`)
      setCreateOpen(false)
      navigate(`/admin/batches/${created.id}`)
    } catch (createError) {
      setFormError(createError.message || 'The shipping batch could not be created.')
    } finally {
      setSaving(false)
    }
  }

  const list = batches ?? []
  const active = list.filter((batch) => ['preparing', 'ready_for_shipment', 'shipped', 'arrived', 'ready_for_pickup'].includes(batch.status))

  return (
    <div>
      <PageHeader
        title="Shipping batches"
        description="Group approved units from different customers into shipment batches and move each batch from preparation to collection."
        actions={
          <Button icon={Plus} onClick={openCreate}>
            New batch
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Batches in view</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNumber(list.length)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Active pipeline</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-brand-dark tnum">{formatNumber(active.length)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Units loaded</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">
            {formatNumber(list.reduce((sum, batch) => sum + Number(batch.assigned_quantity ?? 0), 0))}
          </p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Awaiting collection</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">
            {formatNumber(
              list
                .filter((batch) => ['arrived', 'ready_for_pickup'].includes(batch.status))
                .reduce(
                  (sum, batch) =>
                    sum + (batch.items ?? []).reduce((inner, item) => inner + Number(item.remaining_quantity ?? 0), 0),
                  0,
                ),
            )}
          </p>
        </div>
      </div>

      <div className="mb-4 space-y-3">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatus(tab.id)}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1.5 text-caption font-medium transition-colors',
                status === tab.id
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-body hover:border-brand/40 hover:text-ink',
              )}
            >
              {tab.label}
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
            placeholder="Search by batch number, name or destination"
            aria-label="Search shipping batches"
            className="field pl-9"
          />
        </div>
      </div>

      {loading && !batches && <LoadingBlock label="Loading shipping batches…" />}
      {error && <ErrorState title="Could not load shipping batches" message={error.message} onRetry={reload} />}

      {!error && batches && list.length === 0 && !loading ? (
        <EmptyState
          icon={Truck}
          title={search || status !== 'all' ? 'No batches match these filters' : 'No shipping batches yet'}
          description={
            search || status !== 'all'
              ? 'Try a different status or search term.'
              : 'Create a shipping batch, then assign approved product units from one or more customer orders.'
          }
          action={
            search || status !== 'all' ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setStatus('all')
                  setSearch('')
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button icon={Plus} onClick={openCreate}>
                Create first batch
              </Button>
            )
          }
        />
      ) : (
        !error &&
        batches && (
          <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
            <TableShell minWidth="min-w-[1040px]">
              <thead>
                <tr>
                  <Th>Batch</Th>
                  <Th>Destination</Th>
                  <Th>Ship / arrive</Th>
                  <Th>Load</Th>
                  <Th align="right">Customers</Th>
                  <Th>Status</Th>
                  <Th align="right">Action</Th>
                </tr>
              </thead>
              <tbody>
                {list.length === 0 ? (
                  <TableEmpty colSpan={7}>No batches match these filters.</TableEmpty>
                ) : (
                  list.map((batch) => {
                    const pct = batch.max_capacity ? Math.round((batch.assigned_quantity / batch.max_capacity) * 100) : 0
                    return (
                      <TableRow key={batch.id}>
                        <Td>
                          <Link
                            to={`/admin/batches/${batch.id}`}
                            className="block font-semibold text-brand-dark hover:underline"
                          >
                            {batch.batch_number}
                          </Link>
                          <p className="max-w-[220px] truncate text-caption text-body">{batch.name}</p>
                          <p className="text-caption text-muted">{batch.collection_location}</p>
                        </Td>
                        <Td className="text-caption text-body">
                          {batch.origin} → {batch.destination}
                        </Td>
                        <Td className="whitespace-nowrap text-caption text-body">
                          <span className="block">Ship: {formatDate(batch.shipping_date)}</span>
                          <span className="block text-muted">
                            ETA: {formatDate(batch.expected_arrival_date)}
                          </span>
                          {batch.actual_arrival_date && (
                            <span className="block text-success">Arrived: {formatDate(batch.actual_arrival_date)}</span>
                          )}
                        </Td>
                        <Td>
                          <div className="w-[140px]">
                            <div className="mb-1 flex items-baseline justify-between text-caption">
                              <span className="font-semibold text-ink tnum">
                                {batch.assigned_quantity} / {batch.max_capacity}
                              </span>
                              <span className="text-muted tnum">{pct}%</span>
                            </div>
                            <ProgressBar value={batch.assigned_quantity} max={batch.max_capacity} />
                          </div>
                          <p className="mt-1 text-[11px] text-muted">{batch.items.length} product line(s)</p>
                        </Td>
                        <Td align="right" className="tnum font-medium">
                          {batch.customer_count}
                        </Td>
                        <Td>
                          <BatchStatusBadge status={batch.status} />
                          <p className="mt-1 text-[11px] text-muted tnum">
                            {batch.items.reduce((sum, item) => sum + Number(item.remaining_quantity ?? 0), 0)} unit(s) to collect
                          </p>
                        </Td>
                        <Td align="right">
                          <Link
                            to={`/admin/batches/${batch.id}`}
                            className="inline-flex h-8 items-center rounded-btn border border-line px-2.5 text-caption font-semibold text-brand-dark hover:border-brand hover:bg-mint"
                          >
                            Open batch
                          </Link>
                        </Td>
                      </TableRow>
                    )
                  })
                )}
              </tbody>
            </TableShell>
            {list.length > 0 && (
              <p className="mt-3 text-caption text-muted">
                Batch value (customer prices):{' '}
                <strong className="font-semibold text-ink tnum">
                  {formatNaira(
                    list.reduce(
                      (sum, batch) =>
                        sum +
                        (batch.items ?? []).reduce(
                          (inner, item) => inner + Number(item.unit_price ?? 0) * Number(item.quantity ?? 0),
                          0,
                        ),
                      0,
                    ),
                  )}
                </strong>{' '}
                across {formatNumber(list.reduce((sum, batch) => sum + (batch.items?.length ?? 0), 0))} product line(s).
              </p>
            )}
          </div>
        )
      )}

      <Modal
        open={createOpen}
        onClose={() => (saving ? null : setCreateOpen(false))}
        title="Create shipping batch"
        description="Set the route, schedule, collection point and capacity. You will add products on the next screen."
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="create-batch-form" loading={saving}>
              Create batch
            </Button>
          </div>
        }
      >
        <form id="create-batch-form" onSubmit={submit} noValidate className="space-y-4">
          {formError && <InlineNotice tone="danger">{formError}</InlineNotice>}
          <Input
            label="Batch name"
            required
            value={values.name}
            onChange={update('name')}
            error={errors.name}
            placeholder="e.g. Lagos week 12 restock"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Shipping date"
              type="date"
              required
              value={values.shippingDate}
              onChange={update('shippingDate')}
              error={errors.shippingDate}
            />
            <Input
              label="Expected arrival date"
              type="date"
              required
              value={values.expectedArrivalDate}
              onChange={update('expectedArrivalDate')}
              error={errors.expectedArrivalDate}
            />
            <Input
              label="Origin"
              required
              value={values.origin}
              onChange={update('origin')}
              error={errors.origin}
              placeholder="e.g. Lagos warehouse"
            />
            <Input
              label="Destination city / state"
              required
              value={values.destination}
              onChange={update('destination')}
              error={errors.destination}
              placeholder="e.g. Abuja, FCT - Abuja"
            />
            <Select
              label="Collection location"
              required
              value={values.collectionLocation}
              onChange={update('collectionLocation')}
              error={errors.collectionLocation}
              containerClassName="sm:col-span-2"
              hint="Choose from the collection points configured in Settings."
            >
              <option value="">Select a collection location</option>
              {locations.map((location) => (
                <option key={location.id ?? location.name} value={location.name}>
                  {location.name} — {location.city}, {location.state}
                </option>
              ))}
              {values.collectionLocation && !locations.some((location) => location.name === values.collectionLocation) && (
                <option value={values.collectionLocation}>{values.collectionLocation}</option>
              )}
            </Select>
            <Input
              label="Maximum capacity (units)"
              type="number"
              min="1"
              step="1"
              required
              value={values.maxCapacity}
              onChange={update('maxCapacity')}
              error={errors.maxCapacity}
              hint="Total product units this batch can carry across all customers."
            />
            <Input
              label="Notes"
              optional
              value={values.notes}
              onChange={update('notes')}
              error={errors.notes}
              placeholder="Internal notes for the operations team"
            />
          </div>
          <Textarea
            label="Collection instructions for customers"
            optional
            rows={3}
            value={values.collectionInstructions}
            onChange={update('collectionInstructions')}
            error={errors.collectionInstructions}
            placeholder="e.g. Bring your order number and a valid ID. Pickup window 9am–5pm, Monday to Saturday."
            hint="Shown to customers once the batch is marked ready for pickup, and included in their notification."
          />
          <p className="text-caption text-muted">
            Batches move through: preparing → ready for shipment → shipped → arrived → ready for pickup → completed.
          </p>
        </form>
      </Modal>
    </div>
  )
}
