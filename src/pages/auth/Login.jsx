import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Eye, EyeSlash, LockKey, SignIn, UserCircle } from '@phosphor-icons/react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { IS_LOCAL } from '../../data'
import { loginSchema, validate } from '../../lib/schemas'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Form'
import { InlineNotice } from '../../components/ui/States'

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@elumaka.ng', icon: UserCircle },
  { label: 'Administrator', email: 'admin@elumaka.ng', icon: LockKey },
  { label: 'Collection officer', email: 'officer@elumaka.ng', icon: UserCircle },
]

export default function Login() {
  const { signIn, isAuthenticated, isAdmin, isStaff } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const toast = useToast()
  const next = params.get('next')
  const defaultLanding = isAdmin ? '/admin' : isStaff ? '/admin/pickup' : '/account'
  const [values, setValues] = useState({ email: params.get('email') ?? '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) return
    if (next) navigate(next.startsWith('/') ? next : `/${next}`, { replace: true })
    else navigate(defaultLanding, { replace: true })
  }, [isAuthenticated, defaultLanding, navigate, next])

  const update = (key) => (event) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    setFormError('')
  }

  const doSignIn = async (credentials, source = 'form') => {
    setSubmitting(source)
    setFormError('')
    try {
      const result = await signIn(credentials)
      toast.success(`Welcome back, ${result?.profile?.full_name?.split(' ')[0] ?? 'there'}!`)
      const target =
        next && next.startsWith('/')
          ? next
          : result?.roles?.includes('admin')
            ? '/admin'
            : result?.roles?.includes('collection_officer')
              ? '/admin/pickup'
              : '/account'
      navigate(target, { replace: true })
    } catch (error) {
      setFormError(error.message || 'We could not sign you in. Check your email and password.')
    } finally {
      setSubmitting('')
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    const result = validate(loginSchema, values)
    if (!result.success) {
      setErrors(result.errors)
      return
    }
    await doSignIn(result.data, 'form')
  }

  const signInDemo = async (email) => {
    setValues({ email, password: 'Password123!' })
    await doSignIn({ email, password: 'Password123!' }, email)
  }

  return (
    <AuthLayout
      title="Sign in to your account"
      description="Access your orders, track purchases and manage deliveries."
      footer={
        <p className="text-center">
          New to Elumaka?{' '}
          <Link to={`/register${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-brand-dark hover:underline">
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {formError && <InlineNotice tone="danger">{formError}</InlineNotice>}

        <Input
          label="Email address"
          type="email"
          required
          value={values.email}
          onChange={update('email')}
          error={errors.email}
          autoComplete="email"
          placeholder="you@example.com"
          autoFocus
        />

        <div>
          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              required
              value={values.password}
              onChange={update('password')}
              error={errors.password}
              autoComplete="current-password"
              placeholder="Enter your password"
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
          <div className="mt-1.5 text-right">
            <Link to="/forgot-password" className="text-caption font-medium text-brand-dark hover:underline">
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" fullWidth size="lg" loading={submitting === 'form'} icon={SignIn}>
          Sign in
        </Button>
      </form>

      {IS_LOCAL && (
        <div className="mt-6 rounded-card border border-dashed border-line-strong bg-surface p-3.5">
          <p className="text-caption font-semibold uppercase tracking-wide text-muted">Demo accounts (development)</p>
          <p className="mt-1 text-caption text-body">
            All demo accounts use the password <code className="rounded bg-white px-1 font-mono text-[11px]">Password123!</code>
          </p>
          <div className="mt-2.5 grid gap-1.5">
            {DEMO_ACCOUNTS.map(({ label, email, icon: Icon }) => (
              <button
                key={email}
                type="button"
                onClick={() => signInDemo(email)}
                disabled={Boolean(submitting)}
                className="flex items-center justify-between gap-2 rounded-md border border-line bg-white px-2.5 py-2 text-left text-caption transition-colors hover:border-brand hover:bg-mint disabled:opacity-60"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Icon size={15} className="shrink-0 text-brand-dark" />
                  <span className="font-semibold text-ink">{label}</span>
                  <span className="truncate text-muted">{email}</span>
                </span>
                {submitting === email ? (
                  <span className="text-muted">Signing in…</span>
                ) : (
                  <ArrowRight size={13} className="shrink-0 text-brand-dark" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </AuthLayout>
  )
}
