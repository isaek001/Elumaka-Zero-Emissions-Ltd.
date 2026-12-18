import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bank,
  CheckCircle,
  CreditCard,
  Info,
  LockKey,
  ShieldCheck,
  XCircle,
} from '@phosphor-icons/react'
import { api, IS_LOCAL } from '../../data'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { formatNaira } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, Spinner } from '../../components/ui/States'

/**
 * Development-only payment gateway simulator.
 * In production, Paystack / Monnify host their own checkout page and return to
 * /payment/callback for server-side verification.
 */
export default function PaymentSimulate() {
  const [params] = useSearchParams()
  const reference = params.get('reference') ?? ''
  const navigate = useNavigate()
  const { isAuthenticated, loading: authLoading } = useAuth()
  const { refresh: refreshCart } = useCart()
  const toast = useToast()
  const [processing, setProcessing] = useState('')
  const [outcome, setOutcome] = useState(null)
  const [actionError, setActionError] = useState('')

  const { data, loading, error, reload } = useAsync(async () => {
    if (!reference) return null
    return api.payments.getByReference(reference)
  }, [reference])

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate(`/login?next=${encodeURIComponent(`/payment/simulate?reference=${reference}`)}`, { replace: true })
    }
  }, [authLoading, isAuthenticated, navigate, reference])

  // Reset any previous outcome when this page moves to a different payment
  // attempt (e.g. after "Retry payment" opens a fresh reference).
  useEffect(() => {
    setOutcome(null)
    setActionError('')
    setProcessing('')
  }, [reference])

  const run = useCallback(
    async (kind) => {
      setProcessing(kind)
      setActionError('')
      try {
        const result = await api.payments.simulateOutcome(reference, kind)
        await refreshCart().catch(() => {})
        setOutcome({ kind, result })
        if (kind === 'success') {
          toast.success('Payment verified. Your order is now awaiting approval.')
          setTimeout(() => navigate(`/account/orders/${result.orderId}`, { replace: true }), 1500)
        } else {
          toast.error('Payment failed. You can retry from your order page.')
        }
      } catch (submitError) {
        setActionError(submitError.message || 'The simulated payment could not be processed.')
      } finally {
        setProcessing('')
      }
    },
    [reference, navigate, refreshCart, toast],
  )

  // A failed reference cannot be resurrected — retrying starts a brand-new
  // payment attempt for the same order (and provider), exactly like the live
  // "Pay" action on the order page does after a failed provider checkout.
  const retry = useCallback(async () => {
    const orderId = data?.order?.id
    if (!orderId) return
    setProcessing('retry')
    setActionError('')
    try {
      const payment = await api.payments.initialize(orderId, data.provider)
      const target = payment?.authorization_url
      if (target && /^https?:\/\//i.test(target)) {
        window.location.assign(target)
        return
      }
      if (target) {
        navigate(target, { replace: true })
        return
      }
      throw new Error('The payment page could not be opened.')
    } catch (retryError) {
      setActionError(retryError.message || 'We could not start a new payment attempt. Please try again.')
    } finally {
      setProcessing('')
    }
  }, [data, navigate])

  if (!IS_LOCAL) {
    return (
      <div className="page-container py-12">
        <EmptyState
          icon={LockKey}
          title="Simulation is only available in development mode"
          description="Live payments are completed on the Paystack or Monnify checkout page and verified by the payment callback."
          action={
            <Button to="/account/orders" icon={ArrowLeft}>
              Back to my orders
            </Button>
          }
        />
      </div>
    )
  }

  if (loading) {
    return (
      <div className="page-container flex min-h-[50vh] items-center justify-center py-12">
        <Spinner size={28} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="page-container py-12">
        <ErrorState title="Could not load this payment" message={error.message} onRetry={reload} />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="page-container py-12">
        <EmptyState
          icon={CreditCard}
          title="Payment reference not found"
          description="This payment link is invalid or belongs to another account."
          action={
            <Button to="/account/orders" icon={ArrowLeft}>
              Back to my orders
            </Button>
          }
        />
      </div>
    )
  }

  const providerName = data.provider === 'monnify' ? 'Monnify' : 'Paystack'
  const paid = outcome?.kind === 'success' || data.status === 'paid'
  const failed = outcome?.kind === 'failed' || data.status === 'failed'
  const orderId = outcome?.result?.orderId ?? data.order?.id

  return (
    <div className="page-container py-6 md:py-10">
      <div className="mx-auto max-w-lg">
        <div className="mb-3 rounded-card border border-warning/30 bg-warning-soft/70 px-4 py-2.5 text-center text-caption text-[#78350f]">
          <strong className="font-semibold">Development gateway simulator.</strong> No real money moves here. In
          production you would be on the secure {providerName} checkout page.
        </div>

        <div className="overflow-hidden rounded-panel border border-line bg-white shadow-card">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white">
                <Bank size={19} weight="fill" />
              </span>
              <div>
                <p className="text-small font-semibold text-ink">{providerName} Checkout</p>
                <p className="text-[11px] text-muted">Simulated payment page</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
              <LockKey size={13} weight="fill" /> Secure
            </span>
          </div>

          <div className="p-5">
            <p className="text-caption uppercase tracking-wide text-muted">Amount due</p>
            <p className="mt-1 text-[32px] font-bold leading-none text-ink tnum">{formatNaira(data.amount)}</p>

            <dl className="mt-4 space-y-2 rounded-card border border-line bg-surface p-3.5 text-small">
              <div className="flex justify-between gap-3">
                <dt className="text-body">Order</dt>
                <dd className="font-medium text-ink">{data.order?.order_number ?? '—'}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Customer</dt>
                <dd className="max-w-[240px] truncate font-medium text-ink">{data.order?.customer_name ?? '—'}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Email</dt>
                <dd className="max-w-[240px] truncate font-medium text-ink">{data.order?.customer_email ?? '—'}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Reference</dt>
                <dd className="max-w-[240px] truncate font-mono text-[12px] font-medium text-ink">{data.reference}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Status</dt>
                <dd className="font-semibold capitalize text-ink">{paid ? 'Paid' : failed ? 'Failed' : data.status}</dd>
              </div>
            </dl>

            {actionError && (
              <p className="mt-3 rounded-md border border-danger/20 bg-danger-soft/60 px-3 py-2 text-small text-danger">
                {actionError}
              </p>
            )}

            {paid ? (
              <div className="mt-5 text-center">
                <CheckCircle size={40} weight="fill" className="mx-auto text-success" />
                <p className="mt-2 text-[16px] font-semibold text-ink">Payment verified</p>
                <p className="mt-1 text-small text-body">
                  Your order is now awaiting approval by our team. Redirecting to your order…
                </p>
                <Button to={`/account/orders/${orderId}`} className="mt-4" fullWidth>
                  Go to my order now
                </Button>
              </div>
            ) : (
              <>
                <div className="mt-5 space-y-2.5">
                  {failed ? (
                    <>
                      <Button
                        fullWidth
                        size="lg"
                        onClick={retry}
                        loading={processing === 'retry'}
                        disabled={Boolean(processing)}
                      >
                        Retry payment
                      </Button>
                      <p className="text-center text-caption text-muted">
                        This starts a new payment attempt for the same order. The failed attempt stays on record.
                      </p>
                    </>
                  ) : (
                    <>
                      <Button
                        fullWidth
                        size="lg"
                        onClick={() => run('success')}
                        loading={processing === 'success'}
                        disabled={Boolean(processing)}
                        icon={CreditCard}
                      >
                        Pay {formatNaira(data.amount)} successfully
                      </Button>
                      <Button
                        fullWidth
                        variant="danger-outline"
                        onClick={() => run('failed')}
                        loading={processing === 'failed'}
                        disabled={Boolean(processing)}
                        icon={XCircle}
                      >
                        Simulate a failed payment
                      </Button>
                    </>
                  )}
                </div>
                <p className="mt-3 flex items-start gap-1.5 text-caption text-muted">
                  <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                  Choosing success marks this payment as verified on the backend, exactly like a confirmed provider
                  callback. Choosing failure lets you test the failed-payment flow.
                </p>
              </>
            )}
          </div>

          <div className="flex items-center justify-center gap-1.5 border-t border-line bg-surface px-4 py-2.5 text-[11px] text-muted">
            <ShieldCheck size={13} weight="fill" className="text-success" /> Secured by {providerName} · Naira (NGN)
          </div>
        </div>

        <p className="mt-4 text-center text-caption text-muted">
          <Link to={`/account/orders/${data.order?.id}`} className="hover:text-brand-dark">
            Return to order without paying
          </Link>
        </p>
      </div>
    </div>
  )
}
