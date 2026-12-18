import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle, MagnifyingGlass, Star, XCircle } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { cn, formatDateTime, truncate } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { ProductImage } from '../../components/commerce/Primitives'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

const STATUS_TABS = [
  { id: 'all', label: 'All reviews' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'pending', label: 'Pending' },
]

export default function Reviews() {
  const toast = useToast()
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const { data: reviews, loading, error, reload } = useAsync(
    () => api.reviews.listAll({ status, search }),
    [status, search],
  )
  const [workingId, setWorkingId] = useState(null)

  const rows = reviews ?? []
  const summary = useMemo(
    () => ({
      total: rows.length,
      approved: rows.filter((review) => review.status === 'approved').length,
      rejected: rows.filter((review) => review.status === 'rejected').length,
      pending: rows.filter((review) => review.status === 'pending').length,
    }),
    [rows],
  )

  const moderate = async (review, nextStatus) => {
    setWorkingId(review.id)
    try {
      await api.reviews.moderate(review.id, nextStatus)
      toast.success(nextStatus === 'approved' ? 'Review approved and published.' : 'Review rejected and hidden.')
      reload()
    } catch (moderateError) {
      toast.error(moderateError.message || 'The review could not be updated.')
    } finally {
      setWorkingId(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="Reviews"
        description="Product reviews are only accepted from verified purchasers. Approve genuine feedback or reject content that breaks the review guidelines."
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Reviews in view</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{summary.total}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Approved</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-success tnum">{summary.approved}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Pending</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-warning tnum">{summary.pending}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Rejected</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-danger tnum">{summary.rejected}</p>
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
            placeholder="Search reviewer or review text"
            aria-label="Search reviews"
            className="field pl-9"
          />
        </div>
      </div>

      {loading && !reviews && <LoadingBlock label="Loading reviews…" />}
      {error && <ErrorState title="Could not load reviews" message={error.message} onRetry={reload} />}

      {!error && reviews && rows.length === 0 && !loading ? (
        <EmptyState
          icon={Star}
          title={search || status !== 'all' ? 'No reviews match these filters' : 'No reviews yet'}
          description={
            search || status !== 'all'
              ? 'Try a different status tab or search term.'
              : 'Only customers who bought a product can review it. Verified purchaser reviews will appear here for moderation.'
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
            ) : null
          }
        />
      ) : (
        !error &&
        reviews && (
          <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
            <TableShell minWidth="min-w-[1000px]">
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th>Reviewer</Th>
                  <Th>Rating</Th>
                  <Th>Review</Th>
                  <Th>Status</Th>
                  <Th>Submitted</Th>
                  <Th align="right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <TableEmpty colSpan={7}>No reviews match these filters.</TableEmpty>
                ) : (
                  rows.map((review) => (
                    <TableRow key={review.id}>
                      <Td>
                        <div className="flex items-center gap-2.5">
                          <ProductImage
                            src={review.product?.images?.[0]?.url}
                            alt={review.product?.name ?? 'Product'}
                            className="h-11 w-11 shrink-0 rounded-md border border-line"
                          />
                          <div className="min-w-0">
                            {review.product?.slug ? (
                              <Link
                                to={`/product/${review.product.slug}`}
                                className="block max-w-[190px] truncate text-small font-medium text-ink hover:text-brand-dark"
                              >
                                {review.product.name}
                              </Link>
                            ) : (
                              <span className="text-caption text-muted">Product removed</span>
                            )}
                            {review.product?.sku && (
                              <p className="font-mono text-caption text-muted">{review.product.sku}</p>
                            )}
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <p className="font-medium text-ink">{review.user_name}</p>
                        {review.is_verified_purchase && (
                          <Badge tone="success" size="sm" className="mt-1">
                            Verified purchase
                          </Badge>
                        )}
                      </Td>
                      <Td>
                        <div className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                          {Array.from({ length: 5 }).map((_, index) => (
                            <Star
                              key={index}
                              size={14}
                              weight={index < review.rating ? 'fill' : 'regular'}
                              className={index < review.rating ? 'text-warning' : 'text-line-strong'}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <p className="mt-0.5 text-caption text-muted tnum">{review.rating}/5</p>
                      </Td>
                      <Td>
                        {review.title && <p className="text-small font-medium text-ink">{review.title}</p>}
                        <p className="max-w-[280px] text-caption leading-relaxed text-body">
                          {truncate(review.body, 140)}
                        </p>
                      </Td>
                      <Td>
                        {review.status === 'approved' ? (
                          <Badge tone="success">Approved</Badge>
                        ) : review.status === 'rejected' ? (
                          <Badge tone="danger">Rejected</Badge>
                        ) : (
                          <Badge tone="warning">Pending</Badge>
                        )}
                      </Td>
                      <Td className="whitespace-nowrap text-caption text-body">{formatDateTime(review.created_at)}</Td>
                      <Td align="right">
                        <div className="flex items-center justify-end gap-1">
                          {review.status !== 'approved' && (
                            <button
                              type="button"
                              disabled={workingId === review.id}
                              onClick={() => moderate(review, 'approved')}
                              className="inline-flex h-8 items-center gap-1 rounded-btn border border-success/30 px-2.5 text-caption font-semibold text-success hover:bg-success-soft disabled:opacity-50"
                            >
                              <CheckCircle size={14} /> Approve
                            </button>
                          )}
                          {review.status !== 'rejected' && (
                            <button
                              type="button"
                              disabled={workingId === review.id}
                              onClick={() => moderate(review, 'rejected')}
                              className="inline-flex h-8 items-center gap-1 rounded-btn border border-line px-2.5 text-caption font-semibold text-danger hover:border-danger/40 hover:bg-danger-soft disabled:opacity-50"
                            >
                              <XCircle size={14} /> Reject
                            </button>
                          )}
                        </div>
                      </Td>
                    </TableRow>
                  ))
                )}
              </tbody>
            </TableShell>
            <p className="mt-3 text-caption text-muted">
              Reviews shown are submitted only by customers with a paid order containing the product. The storefront
              never displays seeded or invented ratings.
            </p>
          </div>
        )
      )}
    </div>
  )
}
