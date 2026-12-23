import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MagnifyingGlass, Plus, Truck } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { batchSchema, validate } from '../../lib/schemas'
import { BATCH_STATUS } from '../../lib/constants'
import { cn, formatDate, formatNumber, formatNaira } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { ProgressBar } from '../../components/ui/Navigation'
import { Input } from '../../components/ui/Form'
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

const emptyForm = () => {
  const today = new Date()
  const arrival = new Date(today)
  arrival.setDate(arrival.getDate() + 5)
  return {
    name: '',
    shippingDate: dateInput(today),
    expectedArrivalDate: dateInput(arrival),
    origin: 'Lagos, Nigeria',
    destination: '',
    maxCapacity: '50',
    notes: '',
  }
}

export default function Batches() {
  const navigate = useNavigate()
  const toast = useToast()
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const { data: batches, loading, error, reload } = useAsync(
    () => api.batches.list({ status, search }),
    [status, search],
  )

  const [createOpen, setCreateOpen] = useState(false)
  const [values, setValues] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const openCreate = () => {
    setValues(emptyForm())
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
  const active = list.filter((batch) => ['preparing', 'ready_for_shipment', 'shipped', 'arrived'].includes(batch.status))
  const delivered = list.filter((batch) => batch.status === 'completed')

  return (
    <div>
      <PageHeader
        title="Shipping batches"
        description="Group approved units from different customers into shipment batches and move each batch from preparation to delivery."
        actions={
          <Button icon={Plus} onClick={openCreate}>
            New batch
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-caption font-medium text-body">Batches in view</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNumber(list.length)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-caption font-medium text-body">Active pipeline</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-brand-dark tnum">{formatNumber(active.length)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-caption font-medium text-body">Units loaded</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">
            {formatNumber(list.reduce((sum, batch) => sum + Number(batch.assigned_quantity ?? 0), 0))}
          </p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-caption font-medium text-body">Delivered batches</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-success tnum">{formatNumber(delivered.length)}</p>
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

      {loading && !batches && <LoadingBlock label="Loading shipping batches..." />}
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
                        </Td>
                        <Td className="text-caption text-body">
                          {batch.origin} to {batch.destination}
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
                          <p className="mt-1 text-micro text-muted">{batch.items.length} product line(s)</p>
                        </Td>
                        <Td align="right" className="tnum font-medium">
                          {batch.customer_count}
                        </Td>
                        <Td>
                          <BatchStatusBadge status={batch.status} />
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
        description="Set the route, schedule and capacity. You will add products on the next screen."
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
          <p className="text-caption text-muted">
            Batches move through: preparing, ready for shipment, shipped, arrived, delivered.
          </p>
        </form>
      </Modal>
    </div>
  )
}
