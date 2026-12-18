import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle,
  Clock,
  IdentificationCard,
  MagnifyingGlass,
  MapPin,
  Package,
  ShieldCheck,
  UserCircle,
} from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { collectionSchema, validate } from '../../lib/schemas'
import { cn, formatDateTime, formatNaira } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/Form'
import { Modal } from '../../components/ui/Modal'
import { EmptyState, ErrorState, InlineNotice, LoadingBlock } from '../../components/ui/States'
import { BatchStatusBadge } from '../../components/order/OrderPieces'
import { ProductImage } from '../../components/commerce/Primitives'

const ID_TYPES = ["Nigerian National ID (NIN)", "Driver's licence", 'International passport', "Voter's card", 'Staff ID', 'Other']

const EMPTY_FORM = {
  quantity: '',
  collectedBy: '',
  idType: ID_TYPES[0],
  idNumber: '',
  authorisedBy: '',
  notes: '',
}

export default function CollectionVerify() {
  const [params] = useSearchParams()
  const qParam = params.get('q') ?? ''
  const toast = useToast()

  const [input, setInput] = useState(qParam)
  const [query, setQuery] = useState(qParam)
  const [target, setTarget] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [recording, setRecording] = useState(false)
  const [receipt, setReceipt] = useState(null)

  useEffect(() => {
    setInput(qParam)
    setQuery(qParam)
  }, [qParam])

  const { data: matches, loading, error, reload } = useAsync(
    () => (query.trim().length >= 2 ? api.batches.lookupForCollection(query.trim()) : Promise.resolve([])),
    [query],
  )

  const submitSearch = (event) => {
    event.preventDefault()
    setReceipt(null)
    setQuery(input.trim())
  }

  const openRecord = (item) => {
    setTarget(item)
    setForm({
      ...EMPTY_FORM,
      quantity: String(item.remaining_quantity ?? ''),
      collectedBy: item.customer_name ?? '',
      authorisedBy: item.customer_name ?? '',
    })
    setErrors({})
    setFormError('')
  }

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    setFormError('')
  }

  const submitRecord = async (event) => {
    event.preventDefault()
    if (!target) return
    setFormError('')
    const result = validate(collectionSchema, form)
    if (!result.success) {
      setErrors(result.errors)
      return
    }
    if (Number(result.data.quantity) > Number(target.remaining_quantity)) {
      setErrors((current) => ({
        ...current,
        quantity: `Only ${target.remaining_quantity} unit(s) remain to be collected on this line.`,
      }))
      return
    }
    setRecording(true)
    try {
      const record = await api.collections.record({
        batchItemId: target.id,
        quantity: result.data.quantity,
        collectedBy: result.data.collectedBy,
        idType: result.data.idType,
        idNumber: result.data.idNumber,
        authorisedBy: result.data.authorisedBy,
        notes: result.data.notes,
      })
      setReceipt({
        ...record,
        product_name: target.product_name,
        customer_name: target.customer_name,
        customer_phone: target.customer_phone,
        batch_number: target.batch_number,
        collection_location: target.collection_location,
      })
      setTarget(null)
      toast.success(`Collection recorded · ${record.collection_reference}`)
      reload()
    } catch (recordError) {
      setFormError(recordError.message || 'The collection could not be recorded. Please check the details and try again.')
    } finally {
      setRecording(false)
    }
  }

  const rows = matches ?? []

  return (
    <div>
      <PageHeader
        title="Verify collection"
        description="Search for a customer's arrived or ready units, confirm their identity and record the handover. Collections can be partial."
        actions={
          <Button to="/admin/collections" variant="secondary" icon={Package}>
            Collection records
          </Button>
        }
      />

      {receipt && (
        <div className="mb-5 rounded-card border border-success/30 bg-success-soft/50 p-4">
          <div className="flex items-start gap-3">
            <CheckCircle size={22} weight="fill" className="mt-0.5 shrink-0 text-success" />
            <div className="min-w-0 flex-1">
              <h2 className="text-[16px] font-semibold text-ink">Collection recorded successfully</h2>
              <p className="mt-1 text-small text-body">
                {receipt.quantity} unit(s) of {receipt.product_name} handed over to{' '}
                <strong className="font-semibold text-ink">{receipt.collected_by}</strong> for order{' '}
                {receipt.order_number}. The customer has been notified.
              </p>
              <dl className="mt-3 grid gap-2 text-caption sm:grid-cols-3">
                <div className="rounded-md border border-success/20 bg-white px-3 py-2">
                  <dt className="text-muted">Collection reference</dt>
                  <dd className="mt-0.5 font-mono text-small font-semibold text-ink">{receipt.collection_reference}</dd>
                </div>
                <div className="rounded-md border border-success/20 bg-white px-3 py-2">
                  <dt className="text-muted">Recorded at</dt>
                  <dd className="mt-0.5 font-medium text-ink tnum">{formatDateTime(receipt.collected_at)}</dd>
                </div>
                <div className="rounded-md border border-success/20 bg-white px-3 py-2">
                  <dt className="text-muted">Batch</dt>
                  <dd className="mt-0.5 font-medium text-ink">{receipt.batch_number}</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => {
                  setReceipt(null)
                  setInput('')
                  setQuery('')
                }}
                className="mt-3 inline-flex items-center gap-1 text-caption font-semibold text-brand-dark hover:underline"
              >
                Start a new lookup <ArrowRight size={13} weight="bold" />
              </button>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={submitSearch} className="mb-5 rounded-card border border-line bg-white p-4">
        <label htmlFor="collectionQuery" className="field-label">
          Find a customer, order or product
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="collectionQuery"
              type="search"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Order number, customer name, phone number or product"
              className="field pl-9"
              autoComplete="off"
            />
          </div>
          <Button type="submit" icon={ShieldCheck} disabled={input.trim().length < 2}>
            Look up units
          </Button>
        </div>
        <p className="mt-2 text-caption text-muted">
          Only uncollected units on batches that have arrived or are ready for pickup are shown. Type at least two
          characters of an order number, customer name, phone number or product name.
        </p>
      </form>

      {query.trim().length >= 2 && loading && <LoadingBlock label="Searching for units to collect…" />}
      {error && <ErrorState title="Lookup failed" message={error.message} onRetry={reload} />}

      {query.trim().length < 2 && (
        <EmptyState
          icon={IdentificationCard}
          title="Search to begin"
          description="Ask the customer for their order number or the phone number used on the order. You can also search by their name or the product they are collecting."
        />
      )}

      {query.trim().length >= 2 && !error && !loading && rows.length === 0 && (
        <EmptyState
          icon={Package}
          title="No collectable units found"
          description={`Nothing matches “${query}”. Check the spelling, or make sure the customer's batch has been marked arrived or ready for pickup. Only units that have not yet been fully collected appear here.`}
        />
      )}

      {query.trim().length >= 2 && !error && rows.length > 0 && (
        <div>
          <p className="mb-3 text-caption text-muted tnum">
            {rows.length} product line(s) found for “{query}”
          </p>
          <div className={cn('space-y-3', loading && 'opacity-60 transition-opacity')}>
            {rows.map((item) => {
              const isReady = item.batch_status === 'ready_for_pickup'
              return (
                <article key={item.id} className="rounded-card border border-line bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <BatchStatusBadge status={item.batch_status} />
                      <span className="text-caption text-body">
                        {item.batch_number} · {item.collection_location}
                      </span>
                    </div>
                    {isReady ? (
                      <span className="inline-flex items-center gap-1 text-caption font-semibold text-success">
                        <CheckCircle size={14} weight="fill" /> Ready for handover
                      </span>
                    ) : (
                      <span className="text-caption font-medium text-warning">
                        Arrived — batch not yet marked ready for pickup
                      </span>
                    )}
                  </div>
                  <div className="grid gap-4 p-4 lg:grid-cols-[1.5fr_1fr_auto] lg:items-center">
                    <div className="flex gap-3">
                      <ProductImage
                        src={item.product_image}
                        alt={item.product_name}
                        className="h-20 w-20 shrink-0 rounded-md border border-line"
                      />
                      <div className="min-w-0">
                        <p className="text-small font-semibold text-ink">{item.product_name}</p>
                        <p className="mt-0.5 text-caption text-body">
                          Order <strong className="font-semibold text-ink">{item.order_number}</strong> ·{' '}
                          {formatNaira(item.unit_price)} each
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-caption">
                          <span className="rounded-badge bg-surface px-2 py-0.5 font-medium text-body tnum">
                            In batch: {item.quantity}
                          </span>
                          <span className="rounded-badge bg-surface px-2 py-0.5 font-medium text-body tnum">
                            Collected: {item.collected_quantity ?? 0}
                          </span>
                          <span className="rounded-badge bg-soft px-2 py-0.5 font-semibold text-brand-dark tnum">
                            Remaining: {item.remaining_quantity}
                          </span>
                        </div>
                      </div>
                    </div>

                    <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-caption">
                      <div className="col-span-2 flex items-start gap-2">
                        <UserCircle size={15} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                        <div>
                          <dt className="text-muted">Customer</dt>
                          <dd className="font-medium text-ink">{item.customer_name}</dd>
                          <dd className="text-body tnum">{item.customer_phone}</dd>
                        </div>
                      </div>
                      <div className="col-span-2 flex items-start gap-2">
                        <MapPin size={15} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                        <div>
                          <dt className="text-muted">Collection point</dt>
                          <dd className="font-medium text-ink">{item.collection_location}</dd>
                        </div>
                      </div>
                      {item.ready_for_pickup_at && (
                        <div className="col-span-2 flex items-start gap-2">
                          <Clock size={15} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                          <div>
                            <dt className="text-muted">Ready for pickup since</dt>
                            <dd className="font-medium text-ink">{formatDateTime(item.ready_for_pickup_at)}</dd>
                          </div>
                        </div>
                      )}
                    </dl>

                    <div className="flex flex-col gap-2 lg:items-end">
                      <Button onClick={() => openRecord(item)} disabled={item.remaining_quantity <= 0}>
                        Record collection
                      </Button>
                      {!isReady && (
                        <p className="max-w-[200px] text-[11px] leading-snug text-muted lg:text-right">
                          You can still record handover now, but the customer may not have received a pickup
                          notification yet.
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      )}

      <Modal
        open={Boolean(target)}
        onClose={() => (recording ? null : setTarget(null))}
        title="Record collection"
        description={
          target
            ? `${target.product_name} · Order ${target.order_number} · ${target.remaining_quantity} unit(s) remaining`
            : ''
        }
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTarget(null)} disabled={recording}>
              Cancel
            </Button>
            <Button type="submit" form="record-collection-form" loading={recording} icon={CheckCircle}>
              Record handover
            </Button>
          </div>
        }
      >
        {target && (
          <form id="record-collection-form" onSubmit={submitRecord} noValidate className="space-y-4">
            {formError && <InlineNotice tone="danger">{formError}</InlineNotice>}

            <div className="grid gap-3 rounded-card border border-line bg-surface p-3 text-caption sm:grid-cols-3">
              <div>
                <p className="text-muted">Customer</p>
                <p className="mt-0.5 font-semibold text-ink">{target.customer_name}</p>
                <p className="text-body tnum">{target.customer_phone}</p>
              </div>
              <div>
                <p className="text-muted">Batch</p>
                <p className="mt-0.5 font-semibold text-ink">{target.batch_number}</p>
                <p className="text-body">{target.collection_location}</p>
              </div>
              <div>
                <p className="text-muted">In this batch</p>
                <p className="mt-0.5 font-semibold text-ink tnum">
                  {target.collected_quantity ?? 0} collected · {target.remaining_quantity} remaining
                </p>
                <p className="text-body tnum">of {target.quantity} unit(s)</p>
              </div>
            </div>

            <Input
              label="Quantity being collected now"
              type="number"
              min="1"
              max={target.remaining_quantity}
              step="1"
              required
              value={form.quantity}
              onChange={update('quantity')}
              error={errors.quantity}
              hint={`Partial collection is allowed. Maximum ${target.remaining_quantity} unit(s) on this line.`}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Collected by (full name)"
                required
                value={form.collectedBy}
                onChange={update('collectedBy')}
                error={errors.collectedBy}
                hint="The person physically receiving the units. They may be collecting on the customer's behalf."
                autoComplete="off"
              />
              <Input
                label="Authorised by"
                required
                value={form.authorisedBy}
                onChange={update('authorisedBy')}
                error={errors.authorisedBy}
                hint="The account holder or person who authorised this collection."
                autoComplete="off"
              />
              <Select label="ID type" value={form.idType} onChange={update('idType')} error={errors.idType}>
                {ID_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </Select>
              <Input
                label="ID number"
                optional
                value={form.idNumber}
                onChange={update('idNumber')}
                error={errors.idNumber}
                placeholder="Enter the ID document number"
                autoComplete="off"
              />
            </div>

            <Textarea
              label="Notes"
              optional
              rows={2}
              value={form.notes}
              onChange={update('notes')}
              error={errors.notes}
              placeholder="e.g. Collected by customer's brother with written authorisation."
              maxLength={400}
            />

            <p className="text-caption text-muted">
              This handover is recorded against your staff account and the customer is notified with the collection
              reference. Records cannot be edited after saving.
            </p>
          </form>
        )}
      </Modal>
    </div>
  )
}
