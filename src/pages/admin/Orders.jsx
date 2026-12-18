import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ClipboardText, MagnifyingGlass } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { cn, formatDateTime, formatNaira } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Form'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { Pagination } from '../../components/ui/Navigation'
import { ApprovalBadge, OrderStatusBadge, PaymentBadge } from '../../components/order/OrderPieces'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

const TABS = [
  { id: 'all', label: 'All orders' },
  { id: 'pending', label: 'Awaiting approval' },
  { id: 'partially_approved', label: 'Partially approved' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
]

const PAGE_SIZE = 15

export default function Orders() {
  const [params] = useSearchParams()
  const initialStatus = TABS.some((tab) => tab.id === params.get('status')) ? params.get('status') : 'all'
  const [status, setStatus] = useState(initialStatus)
  const [paymentStatus, setPaymentStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const { data, loading, error, reload } = useAsync(
    () => api.orders.listAdmin({ status, paymentStatus, search, page, pageSize: PAGE_SIZE }),
    [status, paymentStatus, search, page],
  )

  const counts = data?.counts ?? {}
  const rows = data?.items ?? []

  const topCounts = useMemo(
    () => ({
      all: counts.all ?? 0,
      pending: counts.pending ?? 0,
      partially_approved: null,
      approved: counts.approved ?? 0,
      rejected: counts.rejected ?? 0,
    }),
    [counts],
  )

  const resetPage = (fn) => () => {
    fn()
    setPage(1)
  }

  return (
    <div>
      <PageHeader
        title="Orders"
        description="Review paid orders, approve or reject items, and follow every order through fulfilment."
        actions={
          <Button to="/admin/batches" variant="secondary" icon={ClipboardText}>
            Shipping batches
          </Button>
        }
      />

      <div className="mb-4 space-y-3">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={resetPage(() => setStatus(tab.id))}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-caption font-medium transition-colors',
                status === tab.id
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-body hover:border-brand/40 hover:text-ink',
              )}
            >
              {tab.label}
              {topCounts[tab.id] !== null && (
                <span
                  className={cn(
                    'tnum rounded-full px-1.5 text-[11px] font-semibold',
                    status === tab.id ? 'bg-white/20 text-white' : 'bg-surface text-body',
                  )}
                >
                  {topCounts[tab.id] ?? 0}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="relative w-full max-w-md flex-1">
            <span className="mb-1 block text-[11px] font-medium text-muted">Search orders</span>
            <MagnifyingGlass
              size={17}
              className="pointer-events-none absolute left-3 top-[30px] text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              placeholder="Order number, customer name, email or phone"
              aria-label="Search orders"
              className="field pl-9"
            />
          </div>
          <div className="w-full sm:w-[210px]">
            <Select
              label="Payment status"
              value={paymentStatus}
              onChange={(event) => {
                setPaymentStatus(event.target.value)
                setPage(1)
              }}
            >
              <option value="all">All payment statuses</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </Select>
          </div>
          {(status !== 'all' || paymentStatus !== 'all' || search) && (
            <Button
              variant="ghost"
              size="sm"
              className="sm:mb-1"
              onClick={() => {
                setStatus('all')
                setPaymentStatus('all')
                setSearch('')
                setPage(1)
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {loading && !data && <LoadingBlock label="Loading orders…" />}
      {error && <ErrorState title="Could not load orders" message={error.message} onRetry={reload} />}

      {!error && data && rows.length === 0 && !loading ? (
        <EmptyState
          icon={ClipboardText}
          title={search || status !== 'all' || paymentStatus !== 'all' ? 'No orders match these filters' : 'No orders yet'}
          description={
            search || status !== 'all' || paymentStatus !== 'all'
              ? 'Try a different status, payment filter or search term.'
              : 'Orders placed by customers will appear here for review.'
          }
        />
      ) : (
        !error &&
        data && (
          <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
            <TableShell minWidth="min-w-[1040px]">
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th align="right">Items</Th>
                  <Th align="right">Total</Th>
                  <Th>Payment</Th>
                  <Th>Approval</Th>
                  <Th>Order status</Th>
                  <Th>Placed</Th>
                  <Th align="right">Action</Th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <TableEmpty colSpan={9}>No orders match these filters.</TableEmpty>
                ) : (
                  rows.map((order) => (
                    <TableRow key={order.id}>
                      <Td>
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="font-semibold text-brand-dark hover:underline"
                        >
                          {order.order_number}
                        </Link>
                        <p className="mt-0.5 text-caption capitalize text-muted">
                          {order.fulfilment_method === 'pickup' ? 'Pickup' : 'Delivery'}
                        </p>
                      </Td>
                      <Td>
                        <p className="font-medium text-ink">{order.customer_name}</p>
                        <p className="text-caption text-muted">{order.customer_email}</p>
                        <p className="text-caption text-muted tnum">{order.customer_phone}</p>
                      </Td>
                      <Td align="right" className="tnum">
                        {(order.items ?? []).reduce((sum, item) => sum + Number(item.quantity), 0)}
                        <span className="block text-caption text-muted">{order.items?.length ?? 0} line(s)</span>
                      </Td>
                      <Td align="right" className="tnum font-semibold">
                        {formatNaira(order.total)}
                      </Td>
                      <Td>
                        <PaymentBadge status={order.payment_status} />
                      </Td>
                      <Td>
                        <ApprovalBadge status={order.approval_status} />
                      </Td>
                      <Td>
                        <OrderStatusBadge status={order.order_status} />
                      </Td>
                      <Td className="whitespace-nowrap text-caption text-body">{formatDateTime(order.created_at)}</Td>
                      <Td align="right">
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="inline-flex h-8 items-center rounded-btn border border-line px-2.5 text-caption font-semibold text-brand-dark hover:border-brand hover:bg-mint"
                        >
                          {order.payment_status === 'paid' && order.approval_status === 'pending'
                            ? 'Review'
                            : 'View'}
                        </Link>
                      </Td>
                    </TableRow>
                  ))
                )}
              </tbody>
            </TableShell>
            <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPageChange={setPage} />
          </div>
        )
      )}
    </div>
  )
}
