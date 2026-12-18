import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle, CircleNotch, ShieldCheck, WarningCircle, XCircle } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/States'

export default function PaymentCallback() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { isAuthenticated, loading: authLoading } = useAuth()
  const { refresh: refreshCart } = useCart()
  const reference = params.get('reference') || params.get('trxref') || params.get('paymentReference') || ''
  const [state, setState] = useState({ status: 'verifying', message: '', orderId: null })
  const started = useRef(false)

  useEffect(() => {
    if (authLoading) return undefined
    if (!isAuthenticated) {
      navigate(`/login?next=${encodeURIComponent(`/payment/callback?reference=${reference}`)}`, { replace: true })
      return undefined
    }
    if (started.current) return undefined
    started.current = true

    if (!reference) {
      setState({ status: 'error', message: 'No payment reference was supplied by the payment provider.' })
      return undefined
    }

    let active = true
    ;(async () => {
      try {
        const result = await api.payments.verify(reference)
        if (!active) return
        await refreshCart().catch(() => {})
        if (result.status === 'paid') {
          setState({ status: 'success', message: 'Your payment has been verified.', orderId: result.orderId })
          setTimeout(() => {
            if (active) navigate(`/account/orders/${result.orderId}`, { replace: true })
          }, 1800)
        } else {
          setState({
            status: 'pending',
            message: 'We have not received confirmation of this payment yet. If you were debited, it will be confirmed shortly.',
            orderId: result.orderId ?? null,
          })
        }
      } catch (error) {
        if (!active) return
        setState({
          status: 'error',
          message: error.message || 'We could not verify this payment. Please check your order or contact support.',
        })
      }
    })()

    return () => {
      active = false
    }
  }, [authLoading, isAuthenticated, navigate, reference, refreshCart])

  return (
    <div className="page-container flex min-h-[60vh] items-center justify-center py-12">
      <div className="w-full max-w-md rounded-panel border border-line bg-white p-6 text-center shadow-card">
        {state.status === 'verifying' && (
          <>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-mint text-brand">
              <Spinner size={28} />
            </div>
            <h1 className="text-[22px] font-bold text-ink">Verifying your payment</h1>
            <p className="mt-2 text-small text-body">
              Please wait while we confirm this transaction with the payment provider. Do not close this page.
            </p>
          </>
        )}

        {state.status === 'success' && (
          <>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success">
              <CheckCircle size={34} weight="fill" />
            </div>
            <h1 className="text-[22px] font-bold text-ink">Payment confirmed</h1>
            <p className="mt-2 text-small text-body">{state.message} Redirecting you to your order…</p>
            <div className="mt-4 flex items-center justify-center gap-2 text-caption text-muted">
              <ShieldCheck size={15} weight="fill" className="text-success" /> Verified on our backend
            </div>
          </>
        )}

        {state.status === 'pending' && (
          <>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-warning-soft text-warning">
              <CircleNotch size={32} weight="bold" />
            </div>
            <h1 className="text-[22px] font-bold text-ink">Payment pending</h1>
            <p className="mt-2 text-small text-body">{state.message}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button onClick={() => window.location.reload()}>Check again</Button>
              <Button to="/account/orders" variant="secondary">
                My orders
              </Button>
            </div>
          </>
        )}

        {state.status === 'error' && (
          <>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-danger">
              <XCircle size={34} weight="fill" />
            </div>
            <h1 className="text-[22px] font-bold text-ink">Payment not confirmed</h1>
            <p className="mt-2 text-small text-body">{state.message}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button to="/account/orders" icon={WarningCircle}>
                View my orders
              </Button>
              <Button to="/contact" variant="secondary">
                Contact support
              </Button>
            </div>
            <p className="mt-4 text-caption text-muted">
              Reference: <span className="font-mono">{reference || '—'}</span>
            </p>
          </>
        )}
      </div>
    </div>
  )
}
