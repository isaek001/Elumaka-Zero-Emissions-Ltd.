import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle, EnvelopeSimple, PaperPlaneTilt } from '@phosphor-icons/react'
import { api, IS_LOCAL } from '../../data'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Form'
import { InlineNotice } from '../../components/ui/States'

export default function VerifyEmail() {
  const { isAuthenticated, session } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [email, setEmail] = useState(session?.profile?.email ?? '')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isAuthenticated) {
      const timer = setTimeout(() => navigate('/account', { replace: true }), 2200)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [isAuthenticated, navigate])

  const resend = async (event) => {
    event.preventDefault()
    if (!email.trim()) {
      setError('Enter the email address you registered with.')
      return
    }
    setError('')
    setSending(true)
    try {
      await api.auth.resendVerification(email.trim())
      setSent(true)
      toast.success('Verification email sent.')
    } catch (sendError) {
      setError(sendError.message || 'We could not resend the verification email.')
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthLayout
      title={isAuthenticated ? 'Email verified' : 'Verify your email address'}
      description={
        isAuthenticated
          ? 'Your email address is confirmed. Taking you to your account…'
          : 'We sent you a verification link when you registered.'
      }
      footer={
        <p className="text-center">
          Already verified?{' '}
          <Link to="/login" className="font-semibold text-brand-dark hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      {isAuthenticated ? (
        <div className="rounded-card border border-success/25 bg-success-soft/60 p-5 text-center">
          <CheckCircle size={38} weight="fill" className="mx-auto text-success" />
          <p className="mt-2 text-small text-body">You are all set. Redirecting…</p>
          <Button to="/account" className="mt-4" fullWidth>
            Go to my account
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-card border border-line bg-white p-4">
            <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-mint text-brand">
              <EnvelopeSimple size={20} weight="fill" />
            </span>
            <p className="text-small leading-relaxed text-body">
              Click the link in the verification email to activate your account. If you cannot find it, check your
              spam or promotions folder, or request a new link below.
            </p>
          </div>

          {IS_LOCAL && (
            <InlineNotice tone="info">
              Development mode signs new accounts in immediately, so verification emails are simulated. On the live
              Supabase backend, new customers confirm their email before their first sign-in.
            </InlineNotice>
          )}

          {sent ? (
            <InlineNotice tone="success" title="Email sent">
              A new verification link is on its way to {email}.
            </InlineNotice>
          ) : (
            <form onSubmit={resend} noValidate className="space-y-3">
              {error && <InlineNotice tone="danger">{error}</InlineNotice>}
              <Input
                label="Email address"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                error={error ? ' ' : undefined}
              />
              <Button type="submit" fullWidth loading={sending} icon={PaperPlaneTilt}>
                Resend verification email
              </Button>
            </form>
          )}
        </div>
      )}
    </AuthLayout>
  )
}
