import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeSlash, LockKey } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { resetPasswordSchema, validate } from '../../lib/schemas'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Form'
import { InlineNotice } from '../../components/ui/States'

export default function ResetPassword() {
  const { isAuthenticated, loading, signOut } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [values, setValues] = useState({ password: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    document.title = 'Choose a new password · Elumaka'
  }, [])

  const update = (key) => (event) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')
    const result = validate(resetPasswordSchema, values)
    if (!result.success) {
      setErrors(result.errors)
      return
    }
    setSubmitting(true)
    try {
      await api.auth.updatePassword(result.data.password)
      toast.success('Your password has been updated. Sign in with your new password.')
      await signOut().catch(() => {})
      navigate('/login', { replace: true })
    } catch (error) {
      setFormError(error.message || 'We could not update your password. The reset link may have expired.')
    } finally {
      setSubmitting(false)
    }
  }

  const ready = !loading && isAuthenticated

  return (
    <AuthLayout
      title="Choose a new password"
      description="Your new password must be at least 8 characters and include letters and numbers."
      footer={
        <p className="text-center">
          <Link to="/login" className="font-semibold text-brand-dark hover:underline">
            Back to sign in
          </Link>
        </p>
      }
    >
      {!loading && !ready ? (
        <InlineNotice tone="warning" title="Reset link required">
          Open the password reset link from your email to continue. If it has expired,{' '}
          <Link to="/forgot-password" className="font-semibold underline">
            request a new one
          </Link>
          . In development mode, sign in and update your password from your profile instead.
        </InlineNotice>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {formError && <InlineNotice tone="danger">{formError}</InlineNotice>}
          <div className="relative">
            <Input
              label="New password"
              type={showPassword ? 'text' : 'password'}
              required
              value={values.password}
              onChange={update('password')}
              error={errors.password}
              autoComplete="new-password"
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
          <Input
            label="Confirm new password"
            type={showPassword ? 'text' : 'password'}
            required
            value={values.confirmPassword}
            onChange={update('confirmPassword')}
            error={errors.confirmPassword}
            autoComplete="new-password"
          />
          <Button type="submit" fullWidth size="lg" loading={submitting} icon={LockKey}>
            Update password
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
