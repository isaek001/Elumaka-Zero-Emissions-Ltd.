import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Archive, ArrowCounterClockwise, MagnifyingGlass, Package, PencilSimple, Plus, Trash } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { cn, formatNaira, formatNumber } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { ConfirmDialog } from '../../components/ui/Modal'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { Pagination } from '../../components/ui/Navigation'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'
import { ProductImage } from '../../components/commerce/Primitives'

const STATUS_TABS = [
  { id: 'all', label: 'All products' },
  { id: 'active', label: 'Active' },
  { id: 'inactive', label: 'Archived' },
  { id: 'low', label: 'Low stock' },
  { id: 'out', label: 'Out of stock' },
]

export default function Products() {
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [confirm, setConfirm] = useState(null)
  const [working, setWorking] = useState(false)
  const pageSize = 10

  const { data, loading, error, reload } = useAsync(
    () => api.admin.products({ search, status, page, pageSize }),
    [search, status, page],
  )

  const runAction = async () => {
    if (!confirm) return
    setWorking(true)
    try {
      if (confirm.type === 'archive') {
        const result = await api.admin.archiveProduct(confirm.product.id)
        toast.success(result.is_active ? 'Product restored and visible in the store.' : 'Product archived and hidden from the store.')
      } else {
        await api.admin.deleteProduct(confirm.product.id)
        toast.success('Product deleted permanently.')
      }
      setConfirm(null)
      reload()
    } catch (actionError) {
      toast.error(actionError.message || 'The action could not be completed.')
    } finally {
      setWorking(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Products"
        description="Manage the catalogue: pricing, stock, descriptions, specifications and visibility."
        actions={
          <Button to="/admin/products/new" icon={Plus}>
            Add product
          </Button>
        }
      />

      <div className="mb-4 space-y-3">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatus(tab.id)
                setPage(1)
              }}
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
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder="Search by name, SKU or brand"
            aria-label="Search products"
            className="field pl-9"
          />
        </div>
      </div>

      {loading && !data && <LoadingBlock label="Loading products…" />}
      {error && <ErrorState title="Could not load products" message={error.message} onRetry={reload} />}

      {!error && data && data.items.length === 0 && !loading ? (
        <EmptyState
          icon={Package}
          title={search || status !== 'all' ? 'No products match these filters' : 'No products in the catalogue'}
          description={
            search || status !== 'all'
              ? 'Try a different search term or status filter.'
              : 'Add your first product to start selling.'
          }
          action={
            search || status !== 'all' ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setStatus('all')
                  setPage(1)
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button to="/admin/products/new" icon={Plus}>
                Add product
              </Button>
            )
          }
        />
      ) : (
        !error &&
        data && (
          <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
            <TableShell minWidth="min-w-[980px]">
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th>Category</Th>
                  <Th>SKU</Th>
                  <Th align="right">Price</Th>
                  <Th align="right">Stock</Th>
                  <Th>Status</Th>
                  <Th align="right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {data.items.length === 0 ? (
                  <TableEmpty colSpan={7}>No products match these filters.</TableEmpty>
                ) : (
                  data.items.map((product) => {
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
                                className="block max-w-[260px] truncate text-small font-medium text-ink hover:text-brand-dark"
                              >
                                {product.name}
                              </Link>
                              <p className="text-caption text-muted">
                                {product.brand}
                                {product.model ? ` · ${product.model}` : ''}
                              </p>
                            </div>
                          </div>
                        </Td>
                        <Td className="text-caption text-body">{product.category_name ?? '—'}</Td>
                        <Td className="font-mono text-caption">{product.sku}</Td>
                        <Td align="right" className="tnum">
                          <span className="font-semibold">{formatNaira(product.price)}</span>
                          {product.compare_at_price > product.price && (
                            <span className="block text-caption text-muted line-through">
                              {formatNaira(product.compare_at_price)}
                            </span>
                          )}
                        </Td>
                        <Td align="right">
                          <span
                            className={cn(
                              'tnum font-semibold',
                              out ? 'text-danger' : low ? 'text-warning' : 'text-ink',
                            )}
                          >
                            {formatNumber(product.stock_quantity)}
                          </span>
                          {low && <span className="block text-[11px] text-warning">Low stock</span>}
                          {out && <span className="block text-[11px] text-danger">Out of stock</span>}
                        </Td>
                        <Td>
                          <div className="flex flex-col items-start gap-1">
                            {product.is_active ? (
                              <Badge tone="success">Active</Badge>
                            ) : (
                              <Badge tone="neutral">Archived</Badge>
                            )}
                            {product.is_featured && <Badge tone="brand">Featured</Badge>}
                          </div>
                        </Td>
                        <Td align="right">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              to={`/admin/products/${product.id}`}
                              className="inline-flex h-8 items-center gap-1 rounded-btn border border-line px-2.5 text-caption font-semibold text-brand-dark hover:border-brand hover:bg-mint"
                              title="Edit product"
                            >
                              <PencilSimple size={14} /> Edit
                            </Link>
                            <button
                              type="button"
                              onClick={() => setConfirm({ type: 'archive', product })}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-btn border border-line text-body hover:border-brand hover:text-brand-dark"
                              title={product.is_active ? 'Archive product' : 'Restore product'}
                              aria-label={product.is_active ? `Archive ${product.name}` : `Restore ${product.name}`}
                            >
                              {product.is_active ? <Archive size={15} /> : <ArrowCounterClockwise size={15} />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirm({ type: 'delete', product })}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-btn border border-line text-body hover:border-danger/40 hover:text-danger"
                              title="Delete product"
                              aria-label={`Delete ${product.name}`}
                            >
                              <Trash size={15} />
                            </button>
                          </div>
                        </Td>
                      </TableRow>
                    )
                  })
                )}
              </tbody>
            </TableShell>
            <Pagination page={page} pageSize={pageSize} total={data.total} onPageChange={setPage} />
          </div>
        )
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => (working ? null : setConfirm(null))}
        onConfirm={runAction}
        title={
          confirm?.type === 'archive'
            ? confirm.product.is_active
              ? 'Archive this product?'
              : 'Restore this product?'
            : 'Delete this product permanently?'
        }
        description={
          confirm?.type === 'archive'
            ? confirm.product.is_active
              ? `${confirm.product.name} will be hidden from the store and cannot be added to new carts. Existing orders keep their record.`
              : `${confirm.product.name} will be visible in the store again.`
            : `${confirm?.product?.name} will be removed from the catalogue. Products that appear in existing orders cannot be deleted — archive them instead.`
        }
        confirmLabel={
          confirm?.type === 'archive'
            ? confirm.product.is_active
              ? 'Archive product'
              : 'Restore product'
            : 'Delete permanently'
        }
        tone={confirm?.type === 'delete' || confirm?.product?.is_active ? 'danger' : 'primary'}
        loading={working}
      />
    </div>
  )
}
