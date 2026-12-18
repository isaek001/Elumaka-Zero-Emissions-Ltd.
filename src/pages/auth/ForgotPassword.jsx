import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, EnvelopeSimple, PaperPlaneTilt } from '@phosphor-icons/react'
import { api, IS_LOCAL } from '../../data'
import { forgotPasswordSchema, validate } from '../../lib/schemas'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Form'
import { InlineNotice } from '../../components/ui/States'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')
    const result = validate(forgotPasswordSchema, { email })
    if (!result.success) {
      setErrors(result.errors)
      return
    }
    setSubmitting(true)
    try {
      await api.auth.resetPassword(result.data.email)
      setSent(true)
    } catch (error) {
      setFormError(error.message || 'We could not send the reset email. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      description="Enter your account email and we will send you a link to choose a new password."
      footer={
        <p className="text-center">
          <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-brand-dark hover:underline">
            <ArrowLeft size={14} /> Back to sign in
          </Link>
        </p>
      }
    >
      {sent ? (
        <div className="space-y-4">
          <InlineNotice tone="success" title="Check your inbox">
            If an account exists for <span className="font-semibold">{email}</span>, a password reset link is on its
            way. The link expires after a short time for your security.
          </InlineNotice>
          {IS_LOCAL && (
            <p className="rounded-card border border-dashed border-line-strong bg-surface p-3 text-caption text-body">
              You are using the development backend, where emails are not actually delivered. Sign in with a demo
              account and change the password from <strong>My Profile</strong>.
            </p>
          )}
          <Button to="/login" fullWidth variant="secondary">
            Return to sign in
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {formError && <InlineNotice tone="danger">{formError}</InlineNotice>}
          <Input
            label="Email address"
            type="email"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setErrors({})
            }}
            error={errors.email}
            autoComplete="email"
            placeholder="you@example.com"
            autoFocus
          />
          <Button type="submit" fullWidth size="lg" loading={submitting} icon={PaperPlaneTilt}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
