import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { EnvelopeSimple, Eye, EyeSlash, UserPlus } from '@phosphor-icons/react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { registerSchema, validate } from '../../lib/schemas'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Checkbox, Input } from '../../components/ui/Form'
import { InlineNotice } from '../../components/ui/States'

const EMPTY = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  acceptTerms: false,
}

export default function Register() {
  const { signUp, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const toast = useToast()
  const next = params.get('next')
  const safeNext = next && next.startsWith('/') && next !== '/' ? next : null
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(null)

  useEffect(() => {
    if (isAuthenticated && !pending) {
      navigate(safeNext ?? '/account', { replace: true })
    }
  }, [isAuthenticated, navigate, safeNext, pending])

  const update = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    setFormError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    const result = validate(registerSchema, values)
    if (!result.success) {
      setErrors(result.errors)
      return
    }
    setSubmitting(true)
    setFormError('')
    try {
      const response = await signUp({
        fullName: result.data.fullName,
        email: result.data.email,
        phone: result.data.phone,
        password: result.data.password,
      })
      if (response?.pendingVerification) {
        setPending(response.email ?? result.data.email)
        return
      }
      toast.success('Your account is ready. Welcome to Elumaka!')
      navigate(safeNext ?? '/account', { replace: true })
    } catch (error) {
      setFormError(error.message || 'We could not create your account. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (pending) {
    return (
      <AuthLayout
        title="Check your email"
        description="One more step to activate your account."
        footer={
          <p className="text-center">
            Already verified?{' '}
            <Link to="/login" className="font-semibold text-brand-dark hover:underline">
              Sign in
            </Link>
          </p>
        }
      >
        <div className="rounded-card border border-line bg-white p-5 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-mint text-brand">
            <EnvelopeSimple size={24} weight="fill" />
          </span>
          <p className="text-small text-body">
            We sent a verification link to <span className="font-semibold text-ink">{pending}</span>. Click the link
            in that email to verify your address, then sign in.
          </p>
          <Button to="/login" className="mt-4" fullWidth>
            Go to sign in
          </Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Create your account"
      description="Browse solar equipment, pay securely and track every order to collection."
      footer={
        <p className="text-center">
          Already have an account?{' '}
          <Link to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-brand-dark hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {formError && <InlineNotice tone="danger">{formError}</InlineNotice>}

        <Input
          label="Full name"
          required
          value={values.fullName}
          onChange={update('fullName')}
          error={errors.fullName}
          autoComplete="name"
          placeholder="e.g. Ada Okafor"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Email address"
            type="email"
            required
            value={values.email}
            onChange={update('email')}
            error={errors.email}
            autoComplete="email"
            placeholder="you@example.com"
          />
          <Input
            label="Phone number"
            type="tel"
            required
            value={values.phone}
            onChange={update('phone')}
            error={errors.phone}
            autoComplete="tel"
            placeholder="0803 000 0000"
            hint="Nigerian mobile number"
          />
        </div>

        <div>
          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              required
              value={values.password}
              onChange={update('password')}
              error={errors.password}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              hint="Use at least 8 characters with letters and numbers."
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-[30px] rounded p-1.5 text-muted hover:text-ink"
            >
              {showPassword ? <EyeSlash size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <Input
          label="Confirm password"
          type={showPassword ? 'text' : 'password'}
          required
          value={values.confirmPassword}
          onChange={update('confirmPassword')}
          error={errors.confirmPassword}
          autoComplete="new-password"
          placeholder="Re-enter your password"
        />

        <Checkbox
          label={
            <>
              I agree to the{' '}
              <Link to="/about" className="font-medium text-brand-dark hover:underline">
                terms of sale
              </Link>{' '}
              and privacy practices of Elumaka Zero Emissions Ltd.
            </>
          }
          checked={values.acceptTerms}
          onChange={update('acceptTerms')}
          error={errors.acceptTerms}
        />

        <Button type="submit" fullWidth size="lg" loading={submitting} icon={UserPlus}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}
