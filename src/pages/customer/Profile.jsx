import { useEffect, useState } from 'react'
import { EnvelopeSimple, FloppyDisk, LockKey, UserCircle } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { profileSchema, resetPasswordSchema, validate } from '../../lib/schemas'
import { NIGERIAN_STATES, ROLE_LABELS } from '../../lib/constants'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/Form'
import { InlineNotice } from '../../components/ui/States'
import { formatDate } from '../../lib/utils'

export default function Profile() {
  const { profile, roles, updateProfile } = useAuth()
  const toast = useToast()

  const [values, setValues] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: '',
    state: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const [pw, setPw] = useState({ password: '', confirmPassword: '' })
  const [pwErrors, setPwErrors] = useState({})
  const [pwSaving, setPwSaving] = useState(false)
  const [pwError, setPwError] = useState('')

  useEffect(() => {
    if (!profile) return
    setValues({
      fullName: profile.full_name ?? '',
      phone: profile.phone ?? '',
      address: profile.address ?? '',
      city: profile.city ?? '',
      state: profile.state ?? '',
    })
  }, [profile])

  const update = (key) => (event) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    setFormError('')
  }

  const submitProfile = async (event) => {
    event.preventDefault()
    setFormError('')
    const result = validate(profileSchema, values)
    if (!result.success) {
      setErrors(result.errors)
      return
    }
    setSaving(true)
    try {
      await updateProfile(result.data)
      toast.success('Your profile has been updated.')
    } catch (error) {
      setFormError(error.message || 'We could not save your profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const submitPassword = async (event) => {
    event.preventDefault()
    setPwError('')
    const result = validate(resetPasswordSchema, pw)
    if (!result.success) {
      setPwErrors(result.errors)
      return
    }
    setPwSaving(true)
    try {
      await api.auth.updatePassword(result.data.password)
      setPw({ password: '', confirmPassword: '' })
      setPwErrors({})
      toast.success('Your password has been changed.')
    } catch (error) {
      setPwError(error.message || 'We could not change your password. Please try again.')
    } finally {
      setPwSaving(false)
    }
  }

  return (
    <div>
      <PageHeader title="My profile" description="Keep your contact details up to date so orders and collections go smoothly." />

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <form onSubmit={submitProfile} noValidate className="rounded-card border border-line bg-white p-4 md:p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mint text-brand-dark">
              <UserCircle size={20} weight="fill" />
            </span>
            <div>
              <h2 className="text-[16px] font-semibold text-ink">Personal information</h2>
              <p className="text-caption text-muted">Used to pre-fill checkout and contact you about orders.</p>
            </div>
          </div>

          {formError && (
            <InlineNotice tone="danger" className="mb-4">
              {formError}
            </InlineNotice>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              required
              value={values.fullName}
              onChange={update('fullName')}
              error={errors.fullName}
              autoComplete="name"
            />
            <Input
              label="Phone number"
              type="tel"
              required
              value={values.phone}
              onChange={update('phone')}
              error={errors.phone}
              autoComplete="tel"
              hint="Nigerian mobile number, e.g. 0803 000 0000"
            />
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="profileEmail">
                Email address
              </label>
              <div className="relative">
                <EnvelopeSimple
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input id="profileEmail" value={profile?.email ?? ''} disabled className="field pl-9" />
              </div>
              <p className="field-hint">
                Your sign-in email is managed by your account and cannot be edited here. Contact support if it needs
                to change.
              </p>
            </div>
            <Select label="State" value={values.state} onChange={update('state')} error={errors.state}>
              <option value="">Select your state</option>
              {NIGERIAN_STATES.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </Select>
            <Input
              label="City / town"
              value={values.city}
              onChange={update('city')}
              error={errors.city}
              autoComplete="address-level2"
              placeholder="e.g. Ikeja"
            />
            <Textarea
              label="Delivery address"
              optional
              rows={3}
              containerClassName="sm:col-span-2"
              value={values.address}
              onChange={update('address')}
              error={errors.address}
              autoComplete="street-address"
              placeholder="House number, street, area, landmark"
            />
          </div>

          <div className="mt-5 flex justify-end">
            <Button type="submit" loading={saving} icon={FloppyDisk}>
              Save changes
            </Button>
          </div>
        </form>

        <div className="space-y-5">
          <section className="rounded-card border border-line bg-white p-4 md:p-5">
            <h2 className="text-[16px] font-semibold text-ink">Account details</h2>
            <dl className="mt-3 divide-y divide-line text-small">
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-body">Account role</dt>
                <dd className="text-right font-medium text-ink">
                  {(roles?.length ? roles : ['customer']).map((role) => ROLE_LABELS[role] ?? role).join(', ')}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-body">Member since</dt>
                <dd className="font-medium text-ink">{formatDate(profile?.created_at)}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-body">Email status</dt>
                <dd className="font-medium text-success">Verified</dd>
              </div>
            </dl>
          </section>

          <form onSubmit={submitPassword} noValidate className="rounded-card border border-line bg-white p-4 md:p-5">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-brand-dark">
                <LockKey size={19} weight="fill" />
              </span>
              <div>
                <h2 className="text-[16px] font-semibold text-ink">Change password</h2>
                <p className="text-caption text-muted">Use at least 8 characters with letters and numbers.</p>
              </div>
            </div>

            {pwError && (
              <InlineNotice tone="danger" className="mb-4">
                {pwError}
              </InlineNotice>
            )}

            <div className="space-y-4">
              <Input
                label="New password"
                type="password"
                required
                value={pw.password}
                onChange={(event) => {
                  setPw((current) => ({ ...current, password: event.target.value }))
                  setPwErrors((current) => ({ ...current, password: undefined }))
                }}
                error={pwErrors.password}
                autoComplete="new-password"
              />
              <Input
                label="Confirm new password"
                type="password"
                required
                value={pw.confirmPassword}
                onChange={(event) => {
                  setPw((current) => ({ ...current, confirmPassword: event.target.value }))
                  setPwErrors((current) => ({ ...current, confirmPassword: undefined }))
                }}
                error={pwErrors.confirmPassword}
                autoComplete="new-password"
              />
            </div>

            <div className="mt-5">
              <Button type="submit" variant="secondary" loading={pwSaving} fullWidth icon={LockKey}>
                Update password
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
