import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  EnvelopeSimple,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Storefront,
  Truck,
  UserCircle,
  XCircle,
} from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { cn, formatDate, formatDateTime, formatNaira } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Textarea } from '../../components/ui/Form'
import { EmptyState, ErrorState, InlineNotice, LoadingBlock } from '../../components/ui/States'
import { ApprovalBadge, OrderStatusBadge, PaymentBadge, PaymentProviderTag } from '../../components/order/OrderPieces'
import { ProductImage } from '../../components/commerce/Primitives'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

export default function OrderDetail() {
  const { id } = useParams()
  const toast = useToast()
  const { data: order, loading, error, reload } = useAsync(() => api.orders.getAdmin(id), [id])

  const [selected, setSelected] = useState([])
  const [approving, setApproving] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [rejectError, setRejectError] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [actionError, setActionError] = useState('')

  const pendingItems = useMemo(
    () => (order?.items ?? []).filter((item) => item.approval_status === 'pending'),
    [order],
  )

  useEffect(() => {
    setSelected(pendingItems.map((item) => item.id))
  }, [order?.id, pendingItems.length])

  if (loading) return <LoadingBlock label="Loading order…" />
  if (error) return <ErrorState title="Could not load this order" message={error.message} onRetry={reload} />
  if (!order) {
    return (
      <EmptyState
        icon={Package}
        title="Order not found"
        description="This order does not exist or may have been removed."
        action={
          <Button to="/admin/orders" icon={ArrowLeft}>
            Back to orders
          </Button>
        }
      />
    )
  }

  const canReview = order.payment_status === 'paid' && !['rejected', 'cancelled'].includes(order.order_status)
  const toggleItem = (itemId) => {
    setSelected((current) => (current.includes(itemId) ? current.filter((value) => value !== itemId) : [...current, itemId]))
    setActionError('')
  }
  const allPendingSelected = pendingItems.length > 0 && selected.length === pendingItems.length

  const approve = async () => {
    if (!selected.length) {
      setActionError('Select at least one item to approve.')
      return
    }
    setApproving(true)
    setActionError('')
    try {
      await api.orders.approve(order.id, { itemIds: selected })
      toast.success(
        selected.length === pendingItems.length
          ? 'Order approved. The customer has been notified and items are ready for batch assignment.'
          : `${selected.length} item line(s) approved. Remaining items are still awaiting review.`,
      )
      reload()
    } catch (approveError) {
      setActionError(approveError.message || 'The order could not be approved.')
    } finally {
      setApproving(false)
    }
  }

  const reject = async (event) => {
    event.preventDefault()
    setRejectError('')
    if (reason.trim().length < 5) {
      setRejectError('Provide a clear reason (at least 5 characters) so the customer understands the decision.')
      return
    }
    setRejecting(true)
    try {
      await api.orders.reject(order.id, reason.trim())
      toast.success('Order rejected. The customer has been notified and reserved stock released.')
      setRejectOpen(false)
      setReason('')
      reload()
    } catch (rejectActionError) {
      setRejectError(rejectActionError.message || 'The order could not be rejected.')
    } finally {
      setRejecting(false)
    }
  }

  const customerId = order.customer?.id ?? order.user_id
  const canReject = order.payment_status === 'paid' && !['shipped', 'completed', 'rejected', 'cancelled'].includes(order.order_status)

  return (
    <div>
      <Link
        to="/admin/orders"
        className="mb-3 inline-flex items-center gap-1.5 text-small font-medium text-body hover:text-brand-dark"
      >
        <ArrowLeft size={15} /> Back to orders
      </Link>

      <PageHeader
        title={order.order_number}
        description={`Placed ${formatDateTime(order.placed_at ?? order.created_at)} · ${order.customer_name}`}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <PaymentBadge status={order.payment_status} />
            <ApprovalBadge status={order.approval_status} />
            <OrderStatusBadge status={order.order_status} />
          </div>
        }
      />

      {order.payment_status !== 'paid' && !['cancelled', 'rejected'].includes(order.order_status) && (
        <InlineNotice tone="warning" title="Payment not confirmed" className="mb-5">
          This order cannot be approved until the customer completes payment and the transaction is verified on the
          backend. Reserved stock stays on hold while payment is pending.
        </InlineNotice>
      )}

      {order.approval_status === 'rejected' && (
        <InlineNotice tone="danger" title="Order rejected" className="mb-5">
          {order.rejection_reason || 'No rejection reason was recorded.'}
          {order.payment_status === 'paid' &&
            ' Payment was received before rejection — review the refund with your finance process.'}
        </InlineNotice>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          {canReview && pendingItems.length > 0 && (
            <section className="rounded-card border border-brand/25 bg-mint/60 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-1.5 text-[16px] font-semibold text-ink">
                    <ShieldCheck size={18} weight="fill" className="text-brand" />
                    Approve items for fulfilment
                  </h2>
                  <p className="mt-1 max-w-2xl text-small text-body">
                    Verified payment received. Select the item lines to approve. Approved items become available for
                    assignment to shipping batches. Unapproved lines stay pending so you can approve them later.
                  </p>
                </div>
                <span className="rounded-full bg-white px-2.5 py-1 text-caption font-semibold text-brand-dark tnum">
                  {selected.length} of {pendingItems.length} selected
                </span>
              </div>
              {actionError && <p className="mt-3 rounded-md border border-danger/20 bg-white px-3 py-2 text-small text-danger">{actionError}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button onClick={approve} loading={approving} icon={CheckCircle} disabled={!selected.length}>
                  {allPendingSelected ? 'Approve order' : `Approve ${selected.length} selected`}
                </Button>
                {canReject && (
                  <Button variant="danger-outline" icon={XCircle} onClick={() => setRejectOpen(true)}>
                    Reject order…
                  </Button>
                )}
              </div>
            </section>
          )}

          {canReview && pendingItems.length === 0 && canReject && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-white p-4">
              <p className="text-small text-body">
                All item lines on this order have been reviewed. You can still reject the order before it ships if
                something is wrong.
              </p>
              <Button variant="danger-outline" size="sm" icon={XCircle} onClick={() => setRejectOpen(true)}>
                Reject order…
              </Button>
            </section>
          )}

          <section className="overflow-hidden rounded-card border border-line bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
              <h2 className="text-[16px] font-semibold text-ink">Items ({order.items.length})</h2>
              <span className="text-caption text-muted">
                {order.items.reduce((sum, item) => sum + Number(item.quantity), 0)} unit(s) total
              </span>
            </div>
            <ul className="divide-y divide-line">
              {order.items.map((item) => {
                const isPending = item.approval_status === 'pending'
                const checked = selected.includes(item.id)
                return (
                  <li key={item.id} className={cn('flex gap-3 px-4 py-3.5', checked && isPending && canReview && 'bg-mint/40')}>
                    {canReview && isPending && (
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleItem(item.id)}
                        className="mt-1 h-[18px] w-[18px] shrink-0 cursor-pointer rounded border-line-strong accent-[#26231f]"
                        aria-label={`Select ${item.product_name} for approval`}
                      />
                    )}
                    <ProductImage
                      src={item.product_image}
                      alt={item.product_name}
                      className="h-16 w-16 shrink-0 rounded-md border border-line"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-small font-medium text-ink">{item.product_name}</p>
                      <p className="text-caption text-muted">{item.product_brand}</p>
                      <p className="mt-1 text-caption text-body tnum">
                        {item.quantity} × {formatNaira(item.unit_price)}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <ApprovalBadge status={item.approval_status} />
                        {item.approval_status === 'approved' && (
                          <span className="text-caption text-muted tnum">
                            In batches: {item.batch_quantity ?? 0} · Collected: {item.collected_quantity ?? 0}
                          </span>
                        )}
                      </div>
                      {item.rejection_reason && (
                        <p className="mt-1 text-caption text-danger">Reason: {item.rejection_reason}</p>
                      )}
                    </div>
                    <p className="shrink-0 text-small font-semibold text-ink tnum">{formatNaira(item.line_total)}</p>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="rounded-card border border-line bg-white">
            <div className="border-b border-line px-4 py-3">
              <h2 className="text-[16px] font-semibold text-ink">Payment attempts</h2>
            </div>
            {(order.payments ?? []).length === 0 ? (
              <p className="px-4 py-6 text-center text-small text-muted">No payment has been initiated for this order.</p>
            ) : (
              <TableShell minWidth="min-w-[640px]" className="rounded-none border-0">
                <thead>
                  <tr>
                    <Th>Reference</Th>
                    <Th>Provider</Th>
                    <Th align="right">Amount</Th>
                    <Th>Status</Th>
                    <Th>Initiated</Th>
                    <Th>Paid</Th>
                  </tr>
                </thead>
                <tbody>
                  {order.payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <Td className="font-mono text-caption">{payment.reference}</Td>
                      <Td>
                        <PaymentProviderTag provider={payment.provider} />
                      </Td>
                      <Td align="right" className="tnum font-semibold">
                        {formatNaira(payment.amount)}
                      </Td>
                      <Td>
                        <PaymentBadge status={payment.status} />
                      </Td>
                      <Td className="whitespace-nowrap text-caption text-body">{formatDateTime(payment.created_at)}</Td>
                      <Td className="whitespace-nowrap text-caption text-body">
                        {payment.paid_at ? formatDateTime(payment.paid_at) : '—'}
                      </Td>
                    </TableRow>
                  ))}
                </tbody>
              </TableShell>
            )}
          </section>

          <section className="rounded-card border border-line bg-white p-4">
            <h2 className="mb-3 text-[16px] font-semibold text-ink">Order history</h2>
            {(order.history ?? []).length === 0 ? (
              <p className="text-small text-muted">No status changes recorded yet.</p>
            ) : (
              <ol className="space-y-3">
                {order.history.map((entry) => (
                  <li key={entry.id} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-body">
                      <Clock size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <OrderStatusBadge status={entry.status} />
                        <span className="text-caption text-muted tnum">{formatDateTime(entry.created_at)}</span>
                      </div>
                      {entry.note && <p className="mt-1 text-small text-body">{entry.note}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-card border border-line bg-white p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-ink">Customer</h2>
              {customerId && (
                <Link
                  to={`/admin/customers/${customerId}`}
                  className="inline-flex items-center gap-1 text-caption font-semibold text-brand-dark hover:underline"
                >
                  <UserCircle size={15} /> View profile
                </Link>
              )}
            </div>
            <ul className="space-y-2.5 text-small">
              <li className="flex items-center gap-2.5">
                <UserCircle size={17} className="shrink-0 text-brand" aria-hidden="true" />
                <span className="font-medium text-ink">{order.customer_name}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <EnvelopeSimple size={17} className="shrink-0 text-brand" aria-hidden="true" />
                <span className="break-all text-body">{order.customer_email}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={17} className="shrink-0 text-brand" aria-hidden="true" />
                <span className="text-body tnum">{order.customer_phone}</span>
              </li>
            </ul>
          </section>

          <section className="rounded-card border border-line bg-white p-4">
            <h2 className="mb-3 text-[16px] font-semibold text-ink">Order summary</h2>
            <dl className="space-y-2 border-b border-line pb-3 text-small">
              <div className="flex justify-between gap-2">
                <dt className="text-body">Subtotal</dt>
                <dd className="font-medium text-ink tnum">{formatNaira(order.subtotal)}</dd>
              </div>
              {Number(order.discount_total) > 0 && (
                <div className="flex justify-between gap-2">
                  <dt className="text-body">Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</dt>
                  <dd className="font-medium text-success tnum">−{formatNaira(order.discount_total)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <dt className="text-body">Delivery</dt>
                <dd className="font-medium text-ink tnum">
                  {Number(order.delivery_fee) > 0 ? formatNaira(order.delivery_fee) : 'Free'}
                </dd>
              </div>
            </dl>
            <div className="flex items-baseline justify-between gap-2 pt-3">
              <span className="text-[15px] font-semibold text-ink">Total</span>
              <span className="text-[21px] font-bold text-ink tnum">{formatNaira(order.total)}</span>
            </div>
            <p className="mt-1 text-caption text-muted">All amounts in Nigerian Naira (₦).</p>
          </section>

          <section className="rounded-card border border-line bg-white p-4">
            <h2 className="mb-3 text-[16px] font-semibold text-ink">Fulfilment</h2>
            <dl className="space-y-3 text-small">
              <div className="flex items-start gap-2.5">
                {order.fulfilment_method === 'pickup' ? (
                  <Storefront size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                ) : (
                  <Truck size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                )}
                <div>
                  <dt className="font-medium text-ink">
                    {order.fulfilment_method === 'pickup' ? 'Collection' : 'Delivery'}
                  </dt>
                  <dd className="text-body">
                    {order.fulfilment_method === 'pickup'
                      ? [
                          order.collection_location,
                          order.city,
                          order.state,
                        ]
                          .filter(Boolean)
                          .join(', ') || 'Collection location to be confirmed'
                      : [order.delivery_address, order.city, order.state].filter(Boolean).join(', ')}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-ink">Placed</dt>
                  <dd className="text-body">{formatDate(order.created_at)}</dd>
                </div>
              </div>
            </dl>
            {order.delivery_notes && (
              <div className="mt-3 rounded-md bg-surface p-3">
                <p className="text-caption font-semibold uppercase tracking-wide text-muted">Customer notes</p>
                <p className="mt-1 text-small text-body">{order.delivery_notes}</p>
              </div>
            )}
            {order.coupon_code && (
              <p className="mt-3 text-caption text-muted">
                Coupon applied: <strong className="font-semibold text-ink">{order.coupon_code}</strong>
              </p>
            )}
            {order.approved_at && (
              <p className="mt-1 text-caption text-muted">Approved {formatDateTime(order.approved_at)}</p>
            )}
          </section>
        </aside>
      </div>

      <Modal
        open={rejectOpen}
        onClose={() => (rejecting ? null : setRejectOpen(false))}
        title="Reject this order?"
        description={`Order ${order.order_number} · ${order.customer_name}`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejectOpen(false)} disabled={rejecting}>
              Cancel
            </Button>
            <Button type="submit" form="reject-order-form" variant="danger" loading={rejecting} icon={XCircle}>
              Reject order
            </Button>
          </div>
        }
      >
        <form id="reject-order-form" onSubmit={reject} noValidate className="space-y-4">
          <InlineNotice tone="warning">
            Unapproved items will be rejected and their reserved stock returned to inventory. The customer can see this
            reason on their order page and is notified immediately.
            {order.payment_status === 'paid' &&
              ' Because payment was already verified, arrange a refund through your finance process.'}
          </InlineNotice>
          {rejectError && <InlineNotice tone="danger">{rejectError}</InlineNotice>}
          <Textarea
            label="Rejection reason"
            required
            rows={4}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value)
              setRejectError('')
            }}
            placeholder="Explain why this order cannot be fulfilled. This is shown to the customer."
            maxLength={400}
          />
        </form>
      </Modal>
    </div>
  )
}
