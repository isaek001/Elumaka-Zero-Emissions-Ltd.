import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bank,
  CheckCircle,
  Clock,
  CreditCard,
  MapPin,
  Package,
  Phone,
  Receipt,
  ShieldCheck,
  Storefront,
  Truck,
  XCircle,
} from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { PAYMENT_PROVIDERS } from '../../lib/constants'
import { cn, formatDate, formatDateTime, formatNaira } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/Modal'
import { InlineNotice, LoadingBlock, ErrorState, EmptyState } from '../../components/ui/States'
import { ApprovalBadge, OrderStatusBadge, PaymentBadge } from '../../components/order/OrderPieces'
import { ProductImage } from '../../components/commerce/Primitives'

export default function OrderDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { data: order, loading, error, reload } = useAsync(() => api.orders.getMine(id), [id])
  const [provider, setProvider] = useState('paystack')
  const [paying, setPaying] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [actionError, setActionError] = useState('')

  const pay = async () => {
    setPaying(true)
    setActionError('')
    try {
      const payment = await api.payments.initialize(order.id, provider)
      const target = payment?.authorization_url
      if (target && /^https?:\/\//i.test(target)) {
        window.location.assign(target)
        return
      }
      if (target) {
        navigate(target)
        return
      }
      throw new Error('The payment page could not be opened.')
    } catch (payError) {
      setActionError(payError.message || 'We could not start the payment. Please try again.')
      setPaying(false)
    }
  }

  const cancelOrder = async () => {
    setCancelling(true)
    try {
      await api.orders.cancel(order.id)
      toast.success('Your order has been cancelled and reserved stock released.')
      setConfirmCancel(false)
      reload()
    } catch (cancelError) {
      toast.error(cancelError.message || 'We could not cancel this order.')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return <LoadingBlock label="Loading order…" />
  if (error) return <ErrorState title="Could not load this order" message={error.message} onRetry={reload} />
  if (!order) {
    return (
      <EmptyState
        icon={Receipt}
        title="Order not found"
        description="This order does not exist or does not belong to your account."
        action={
          <Button to="/account/orders" icon={ArrowLeft}>
            Back to my orders
          </Button>
        }
      />
    )
  }

  const needsPayment = order.payment_status !== 'paid' && order.order_status !== 'cancelled'
  const canCancel = ['pending_payment', 'placed'].includes(order.order_status) && order.payment_status !== 'paid'
  const awaitingApproval = order.payment_status === 'paid' && ['pending', 'partially_approved'].includes(order.approval_status)

  return (
    <div>
      <Link
        to="/account/orders"
        className="mb-3 inline-flex items-center gap-1.5 text-small font-medium text-body hover:text-brand-dark"
      >
        <ArrowLeft size={15} /> Back to my orders
      </Link>

      <PageHeader
        title={order.order_number}
        description={`Placed on ${formatDateTime(order.placed_at ?? order.created_at)}`}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <PaymentBadge status={order.payment_status} />
            <ApprovalBadge status={order.approval_status} />
            <OrderStatusBadge status={order.order_status} />
          </div>
        }
      />

      {needsPayment && (
        <div className="mb-5 rounded-card border border-warning/30 bg-warning-soft/50 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
                <Clock size={17} weight="fill" className="text-warning" />
                {order.payment_status === 'failed' ? 'Your payment did not go through' : 'This order is awaiting payment'}
              </h2>
              <p className="mt-1 max-w-2xl text-small text-body">
                {order.payment_status === 'failed'
                  ? 'No money was confirmed for this order. Start a new payment attempt below to have it reviewed. Items are still reserved for you.'
                  : 'Complete payment to have our team review and approve this order. Items are reserved while payment is pending.'}
              </p>
            </div>
          </div>
          {actionError && (
            <p className="mt-3 rounded-md border border-danger/20 bg-white px-3 py-2 text-small text-danger">{actionError}</p>
          )}
          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Payment provider">
              {PAYMENT_PROVIDERS.map((option) => {
                const active = provider === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setProvider(option.id)}
                    className={cn(
                      'flex min-w-[180px] flex-1 items-start gap-2 rounded-card border p-3 text-left transition-colors',
                      active ? 'border-brand bg-white' : 'border-line bg-white/70 hover:border-brand/40',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2',
                        active ? 'border-brand' : 'border-line-strong',
                      )}
                      aria-hidden="true"
                    >
                      {active && <span className="h-2 w-2 rounded-full bg-brand" />}
                    </span>
                    <span>
                      <span className="flex items-center gap-1.5 text-small font-semibold text-ink">
                        {option.id === 'paystack' ? <CreditCard size={15} /> : <Bank size={15} />}
                        {option.name}
                      </span>
                      <span className="mt-0.5 block text-caption text-body">{option.description}</span>
                    </span>
                  </button>
                )
              })}
            </div>
            <Button onClick={pay} loading={paying} size="lg" icon={ShieldCheck} className="shrink-0">
              Pay {formatNaira(order.total)}
            </Button>
          </div>
          <p className="mt-2 text-caption text-muted">
            Payments are verified on our backend before this order is marked as paid. We never see or store your card
            details.
          </p>
        </div>
      )}

      {awaitingApproval && (
        <InlineNotice tone="info" title="Payment confirmed — awaiting approval" className="mb-5">
          Our team is reviewing your order. You will receive a notification as soon as it is approved and assigned to a
          shipping batch.
        </InlineNotice>
      )}

      {order.approval_status === 'rejected' && (
        <InlineNotice tone="danger" title={order.order_status === 'cancelled' ? 'Order cancelled' : 'Order rejected'} className="mb-5">
          {order.rejection_reason || 'This order was not approved. Please contact support if you need more information.'}
        </InlineNotice>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-5">
          <section className="overflow-hidden rounded-card border border-line bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
              <h2 className="text-[16px] font-semibold text-ink">Items ({order.items.length})</h2>
              <Link to="/account/purchases" className="inline-flex items-center gap-1 text-caption font-semibold text-brand-dark hover:underline">
                <Package size={14} /> Track individual units
              </Link>
            </div>
            <ul className="divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.id} className="flex gap-3 px-4 py-3">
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
                          {item.collected_quantity >= item.quantity
                            ? 'All units collected'
                            : `${item.batch_quantity} in shipping batches · ${item.collected_quantity} collected`}
                        </span>
                      )}
                    </div>
                    {item.rejection_reason && item.approval_status === 'rejected' && (
                      <p className="mt-1 text-caption text-danger">{item.rejection_reason}</p>
                    )}
                  </div>
                  <p className="shrink-0 text-small font-semibold text-ink tnum">{formatNaira(item.line_total)}</p>
                </li>
              ))}
            </ul>
          </section>

          {order.payments?.length > 0 && (
            <section className="rounded-card border border-line bg-white">
              <div className="border-b border-line px-4 py-3">
                <h2 className="text-[16px] font-semibold text-ink">Payment attempts</h2>
              </div>
              <ul className="divide-y divide-line">
                {order.payments.map((payment) => (
                  <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-small font-medium text-ink">
                        {payment.provider === 'paystack' ? 'Paystack' : payment.provider} ·{' '}
                        <span className="font-mono text-caption">{payment.reference}</span>
                      </p>
                      <p className="text-caption text-muted">
                        Initiated {formatDateTime(payment.created_at)}
                        {payment.paid_at ? ` · Paid ${formatDateTime(payment.paid_at)}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-small font-semibold text-ink tnum">{formatNaira(payment.amount)}</span>
                      <PaymentBadge status={payment.status} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-5">
          <section className="rounded-card border border-line bg-white p-4">
            <h2 className="text-[16px] font-semibold text-ink">Order summary</h2>
            <dl className="mt-3 space-y-2 border-b border-line pb-3 text-small">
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
            <h2 className="text-[16px] font-semibold text-ink">Fulfilment details</h2>
            <dl className="mt-3 space-y-3 text-small">
              <div className="flex items-start gap-2.5">
                {order.fulfilment_method === 'pickup' ? (
                  <Storefront size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                ) : (
                  <Truck size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                )}
                <div>
                  <dt className="font-medium text-ink">
                    {order.fulfilment_method === 'pickup' ? 'Collect from a collection location' : 'Deliver to my address'}
                  </dt>
                  <dd className="text-body">
                    {order.fulfilment_method === 'pickup' ? (
                      <>{order.collection_location || 'Collection location to be confirmed'}</>
                    ) : (
                      [order.delivery_address, order.city, order.state].filter(Boolean).join(', ')
                    )}
                  </dd>
                </div>
              </div>
              {order.fulfilment_method === 'pickup' && (
                <div className="flex items-start gap-2.5">
                  <MapPin size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                  <div>
                    <dt className="font-medium text-ink">Collection point</dt>
                    <dd className="text-body">
                      {order.collection_location}, {order.city}, {order.state}
                    </dd>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-2.5">
                <Phone size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-ink">Contact</dt>
                  <dd className="text-body">
                    {order.customer_name} · <span className="tnum">{order.customer_phone}</span>
                  </dd>
                  <dd className="break-all text-body">{order.customer_email}</dd>
                </div>
              </div>
            </dl>
            {order.delivery_notes && (
              <div className="mt-3 rounded-md bg-surface p-3">
                <p className="text-caption font-semibold uppercase tracking-wide text-muted">Order notes</p>
                <p className="mt-1 text-small text-body">{order.delivery_notes}</p>
              </div>
            )}
          </section>

          <section className="rounded-card border border-line bg-white p-4">
            <h2 className="text-[16px] font-semibold text-ink">Need to change something?</h2>
            <p className="mt-1 text-small text-body">
              {canCancel
                ? 'Unpaid orders can be cancelled below. Reserved stock is released immediately.'
                : 'For changes to a paid order, please contact our support team with your order number.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {canCancel && (
                <Button variant="danger-outline" size="sm" icon={XCircle} onClick={() => setConfirmCancel(true)}>
                  Cancel order
                </Button>
              )}
              <Button to="/account/support" variant="secondary" size="sm">
                Contact support
              </Button>
            </div>
            <p className="mt-3 text-caption text-muted">Order date: {formatDate(order.created_at)}</p>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={cancelOrder}
        title="Cancel this order?"
        description={`Order ${order.order_number} will be cancelled and the reserved stock returned to inventory. This cannot be undone.`}
        confirmLabel="Yes, cancel order"
        cancelLabel="Keep order"
        tone="danger"
        loading={cancelling}
      />
    </div>
  )
}
