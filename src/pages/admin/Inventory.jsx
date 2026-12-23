import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowCounterClockwise, MagnifyingGlass, SlidersHorizontal, Warehouse } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { cn, formatDateTime, formatNaira, formatNumber } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Input, Select, Textarea } from '../../components/ui/Form'
import { Modal } from '../../components/ui/Modal'
import { EmptyState, ErrorState, InlineNotice, LoadingBlock } from '../../components/ui/States'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'
import { ProductImage } from '../../components/commerce/Primitives'

const FILTERS = [
  { id: 'all', label: 'All products' },
  { id: 'low', label: 'Low stock' },
  { id: 'out', label: 'Out of stock' },
  { id: 'in', label: 'Healthy stock' },
]

const MOVEMENT_LABELS = {
  initial_stock: 'Initial stock',
  order_placed: 'Order placed (reserved)',
  order_cancelled: 'Order cancelled (released)',
  order_rejected: 'Order rejected (released)',
  manual_adjustment: 'Manual adjustment',
  restock: 'Restock',
  damage: 'Damage / loss',
  stock_count: 'Stock count correction',
  return: 'Customer return',
}

const ADJUST_REASONS = [
  { id: 'restock', label: 'Restock — new stock received' },
  { id: 'stock_count', label: 'Stock count correction' },
  { id: 'damage', label: 'Damage / loss' },
  { id: 'return', label: 'Customer return' },
  { id: 'manual_adjustment', label: 'Other adjustment' },
]

export default function Inventory() {
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const { data: products, loading, error, reload } = useAsync(
    () => api.admin.inventory({ search, filter }),
    [search, filter],
  )
  const [adjusting, setAdjusting] = useState(null)
  const [form, setForm] = useState({ quantity: '', reasonType: 'restock', note: '' })
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [historyProduct, setHistoryProduct] = useState(null)

  const { data: movements, loading: movementsLoading, error: movementsError } = useAsync(
    () => (historyProduct ? api.admin.stockMovements(historyProduct.id) : Promise.resolve([])),
    [historyProduct?.id],
  )

  const summary = useMemo(() => {
    const rows = products ?? []
    return {
      products: rows.length,
      units: rows.reduce((sum, product) => sum + Number(product.stock_quantity), 0),
      stockValue: rows.reduce((sum, product) => sum + Number(product.price) * Number(product.stock_quantity), 0),
      low: rows.filter((product) => product.stock_quantity > 0 && product.stock_quantity <= (product.low_stock_threshold ?? 5)).length,
      out: rows.filter((product) => product.stock_quantity <= 0).length,
    }
  }, [products])

  const openAdjust = (product) => {
    setAdjusting(product)
    setForm({ quantity: '', reasonType: 'restock', note: '' })
    setFormError('')
  }

  const submitAdjust = async (event) => {
    event.preventDefault()
    setFormError('')
    const change = Number(form.quantity)
    if (!Number.isInteger(change) || change === 0) {
      setFormError('Enter a non-zero whole number. Use a minus sign to reduce stock (e.g. -2).')
      return
    }
    const nextStock = Number(adjusting.stock_quantity) + change
    if (nextStock < 0) {
      setFormError(`Stock cannot go below zero. Current stock is ${adjusting.stock_quantity}.`)
      return
    }
    const reasonLabel = ADJUST_REASONS.find((item) => item.id === form.reasonType)?.label ?? form.reasonType
    const reason = form.note.trim() ? `${form.reasonType}: ${form.note.trim()}` : form.reasonType
    setSaving(true)
    try {
      await api.admin.adjustStock({ productId: adjusting.id, quantity: change, reason, reasonLabel })
      toast.success(
        `${adjusting.name}: stock ${change > 0 ? 'increased' : 'reduced'} by ${Math.abs(change)} to ${nextStock}.`,
      )
      setAdjusting(null)
      reload()
    } catch (adjustError) {
      setFormError(adjustError.message || 'Stock could not be adjusted.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Inventory"
        description="Monitor stock across the catalogue, record restocks and corrections, and review every stock movement."
        actions={
          <Button to="/admin/products" variant="secondary" icon={Warehouse}>
            Manage products
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-caption font-medium text-body">Products shown</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNumber(summary.products)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-caption font-medium text-body">Units in stock</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNumber(summary.units)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-caption font-medium text-body">Stock value</p>
          <p className="mt-1.5 text-[20px] font-bold leading-none text-ink tnum">{formatNaira(summary.stockValue)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-caption font-medium text-body">Alerts</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">
            {summary.low + summary.out}
            <span className="ml-1.5 text-caption font-medium text-muted">
              ({summary.low} low · {summary.out} out)
            </span>
          </p>
        </div>
      </div>

      <div className="mb-4 space-y-3">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1.5 text-caption font-medium transition-colors',
                filter === item.id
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
            placeholder="Search by product, SKU or brand"
            aria-label="Search inventory"
            className="field pl-9"
          />
        </div>
      </div>

      {loading && !products && <LoadingBlock label="Loading inventory…" />}
      {error && <ErrorState title="Could not load inventory" message={error.message} onRetry={reload} />}

      {!error && products && products.length === 0 && !loading ? (
        <EmptyState
          icon={Warehouse}
          title={search || filter !== 'all' ? 'No products match these filters' : 'No products in the catalogue'}
          description={
            search || filter !== 'all'
              ? 'Try a different search term or stock filter.'
              : 'Add products to start tracking stock levels here.'
          }
          action={
            search || filter !== 'all' ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setFilter('all')
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button to="/admin/products/new" icon={Warehouse}>
                Add product
              </Button>
            )
          }
        />
      ) : (
        !error &&
        products && (
          <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
            <TableShell minWidth="min-w-[980px]">
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th>SKU</Th>
                  <Th align="right">Stock</Th>
                  <Th align="right">Threshold</Th>
                  <Th align="right">Unit price</Th>
                  <Th align="right">Stock value</Th>
                  <Th>Status</Th>
                  <Th align="right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <TableEmpty colSpan={8}>No products match these filters.</TableEmpty>
                ) : (
                  products.map((product) => {
                    const out = product.stock_quantity <= 0
                    const low = !out && product.stock_quantity <= (product.low_stock_threshold ?? 5)
                    return (
                      <TableRow key={product.id}>
                        <Td>
                          <div className="flex items-center gap-2.5">
                            <ProductImage
                              src={product.images?.[0]?.url}
                              alt={product.name}
                              className="h-11 w-11 shrink-0 rounded-md border border-line"
                            />
                            <div className="min-w-0">
                              <Link
                                to={`/admin/products/${product.id}`}
                                className="block max-w-[240px] truncate text-small font-medium text-ink hover:text-brand-dark"
                              >
                                {product.name}
                              </Link>
                              <p className="text-caption text-muted">{product.brand}</p>
                            </div>
                          </div>
                        </Td>
                        <Td className="font-mono text-caption">{product.sku}</Td>
                        <Td align="right" className={cn('tnum font-semibold', out ? 'text-danger' : low ? 'text-warning' : 'text-ink')}>
                          {formatNumber(product.stock_quantity)}
                        </Td>
                        <Td align="right" className="tnum text-body">
                          {product.low_stock_threshold ?? 5}
                        </Td>
                        <Td align="right" className="tnum">
                          {formatNaira(product.price)}
                        </Td>
                        <Td align="right" className="tnum">
                          {formatNaira(Number(product.price) * Number(product.stock_quantity))}
                        </Td>
                        <Td>
                          {out ? (
                            <Badge tone="danger">Out of stock</Badge>
                          ) : low ? (
                            <Badge tone="warning">Low stock</Badge>
                          ) : (
                            <Badge tone="success">In stock</Badge>
                          )}
                          {!product.is_active && (
                            <Badge tone="neutral" className="ml-1">
                              Archived
                            </Badge>
                          )}
                        </Td>
                        <Td align="right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openAdjust(product)}
                              className="inline-flex h-8 items-center gap-1 rounded-btn border border-line px-2.5 text-caption font-semibold text-brand-dark hover:border-brand hover:bg-mint"
                            >
                              <SlidersHorizontal size={14} /> Adjust
                            </button>
                            <button
                              type="button"
                              onClick={() => setHistoryProduct(product)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-btn border border-line text-body hover:border-brand hover:text-brand-dark"
                              aria-label={`Stock history for ${product.name}`}
                              title="Stock movement history"
                            >
                              <ArrowCounterClockwise size={15} />
                            </button>
                          </div>
                        </Td>
                      </TableRow>
                    )
                  })
                )}
              </tbody>
            </TableShell>
          </div>
        )
      )}

      <Modal
        open={Boolean(adjusting)}
        onClose={() => (saving ? null : setAdjusting(null))}
        title="Adjust stock"
        description={adjusting ? `${adjusting.name} · ${adjusting.sku}` : ''}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAdjusting(null)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="stock-adjust-form" loading={saving}>
              Apply adjustment
            </Button>
          </div>
        }
      >
        {adjusting && (
          <form id="stock-adjust-form" onSubmit={submitAdjust} noValidate className="space-y-4">
            {formError && <InlineNotice tone="danger">{formError}</InlineNotice>}
            <div className="flex items-center justify-between rounded-card border border-line bg-surface px-3.5 py-3">
              <div>
                <p className="text-caption text-muted">Current stock</p>
                <p className="text-[22px] font-bold text-ink tnum">{formatNumber(adjusting.stock_quantity)}</p>
              </div>
              <div className="text-right">
                <p className="text-caption text-muted">After adjustment</p>
                <p
                  className={cn(
                    'text-[22px] font-bold tnum',
                    adjusting.stock_quantity + Number(form.quantity || 0) < 0 ? 'text-danger' : 'text-brand-dark',
                  )}
                >
                  {formatNumber(adjusting.stock_quantity + Math.trunc(Number(form.quantity) || 0))}
                </p>
              </div>
            </div>
            <Input
              label="Quantity change"
              type="number"
              step="1"
              required
              value={form.quantity}
              onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}
              placeholder="e.g. 20 to add, -3 to remove"
              hint="Positive numbers add stock. Negative numbers reduce stock."
            />
            <Select
              label="Reason"
              value={form.reasonType}
              onChange={(event) => setForm((current) => ({ ...current, reasonType: event.target.value }))}
            >
              {ADJUST_REASONS.map((reason) => (
                <option key={reason.id} value={reason.id}>
                  {reason.label}
                </option>
              ))}
            </Select>
            <Textarea
              label="Note"
              optional
              rows={2}
              value={form.note}
              onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
              placeholder="e.g. Supplier delivery PO-2041"
              maxLength={160}
            />
            <p className="text-caption text-muted">
              Every adjustment is written to the stock movement history against your administrator account.
            </p>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(historyProduct)}
        onClose={() => setHistoryProduct(null)}
        title="Stock movement history"
        description={historyProduct ? `${historyProduct.name} · current stock ${historyProduct.stock_quantity}` : ''}
        size="lg"
      >
        {movementsLoading && <LoadingBlock label="Loading stock movements…" rows={2} />}
        {movementsError && <InlineNotice tone="danger">{movementsError.message}</InlineNotice>}
        {!movementsLoading && !movementsError && (movements ?? []).length === 0 && (
          <p className="rounded-card border border-line bg-surface px-3.5 py-6 text-center text-small text-muted">
            No stock movements recorded for this product yet.
          </p>
        )}
        {!movementsLoading && (movements ?? []).length > 0 && (
          <div className="max-h-[50vh] overflow-y-auto rounded-card border border-line scrollbar-thin">
            <ul className="divide-y divide-line">
              {movements.map((movement) => (
                <li key={movement.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="text-small font-medium text-ink">
                      {MOVEMENT_LABELS[movement.reason] ?? MOVEMENT_LABELS[String(movement.reason).split(':')[0]] ?? movement.reason}
                    </p>
                    <p className="text-caption text-muted">
                      {formatDateTime(movement.created_at)}
                      {movement.reference ? ` · ${movement.reference}` : ''}
                      {String(movement.reason).includes(':') ? ` · ${String(movement.reason).split(':').slice(1).join(':').trim()}` : ''}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'tnum shrink-0 text-small font-semibold',
                      movement.change > 0 ? 'text-success' : 'text-danger',
                    )}
                  >
                    {movement.change > 0 ? '+' : ''}
                    {formatNumber(movement.change)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>
    </div>
  )
}
