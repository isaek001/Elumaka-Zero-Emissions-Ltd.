import { useEffect, useState } from 'react'
import {
  ArrowCounterClockwise,
  Buildings,
  FloppyDisk,
  Gear,
  MapPin,
  Megaphone,
  Plus,
  Trash,
  Truck,
  WarningCircle,
} from '@phosphor-icons/react'
import { api, IS_LOCAL } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useSettings } from '../../context/SettingsContext'
import { useToast } from '../../context/ToastContext'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input, Textarea } from '../../components/ui/Form'
import { ConfirmDialog } from '../../components/ui/Modal'
import { ErrorState, InlineNotice, LoadingBlock } from '../../components/ui/States'

function Section({ icon: IconComponent, title, description, children }) {
  return (
    <section className="rounded-card border border-line bg-white p-4 md:p-5">
      <div className="mb-4 flex items-start gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-mint text-brand-dark">
          <IconComponent size={18} weight="fill" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-[16px] font-semibold text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-caption leading-relaxed text-muted">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  )
}

export default function Settings() {
  const toast = useToast()
  const { refresh: refreshPublicSettings } = useSettings()
  const { data, loading, error, reload } = useAsync(() => api.admin.settings(), [])

  const [values, setValues] = useState(null)
  const [hydrated, setHydrated] = useState(false)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetting, setResetting] = useState(false)

  useEffect(() => {
    if (!data || hydrated) return
    setValues({
      ...data,
      socials: { facebook: '', instagram: '', x: '', linkedin: '', ...(data.socials ?? {}) },
      hero: { title: '', subtitle: '', cta_label: '', cta_link: '', ...(data.hero ?? {}) },
      promo: { title: '', body: '', cta_label: '', cta_link: '', ...(data.promo ?? {}) },
      collection_locations: (data.collection_locations ?? []).map((location) => ({ ...location })),
    })
    setHydrated(true)
  }, [data, hydrated])

  const set = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }))
    setFormError('')
  }

  const setGroup = (group, key, value) => {
    setValues((current) => ({ ...current, [group]: { ...current[group], [key]: value } }))
    setFormError('')
  }

  const updateLocation = (index, key, value) => {
    setValues((current) => ({
      ...current,
      collection_locations: current.collection_locations.map((location, locationIndex) =>
        locationIndex === index ? { ...location, [key]: value } : location,
      ),
    }))
    setFormError('')
  }

  const addLocation = () => {
    setValues((current) => ({
      ...current,
      collection_locations: [
        ...current.collection_locations,
        {
          id: `location-${Date.now().toString(36)}`,
          name: '',
          address: '',
          city: '',
          state: '',
          hours: '',
        },
      ],
    }))
  }

  const removeLocation = (index) => {
    setValues((current) => ({
      ...current,
      collection_locations: current.collection_locations.filter((_, locationIndex) => locationIndex !== index),
    }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')
    if (!values.company_name.trim()) {
      setFormError('Company name is required.')
      return
    }
    if (!values.email.trim() || !values.phone.trim()) {
      setFormError('Support email and phone number are required so customers can reach you.')
      return
    }
    if ((values.collection_locations ?? []).some((location) => !location.name.trim() || !location.address.trim())) {
      setFormError('Every collection location needs a name and an address before saving.')
      return
    }
    setSaving(true)
    try {
      await api.admin.saveSettings({
        ...values,
        company_name: values.company_name.trim(),
        delivery_fee: Number(values.delivery_fee) || 0,
        free_delivery_threshold: Number(values.free_delivery_threshold) || 0,
        collection_locations: (values.collection_locations ?? []).map((location) => ({
          ...location,
          name: location.name.trim(),
          address: location.address.trim(),
        })),
      })
      await refreshPublicSettings()
      toast.success('Settings saved and published to the storefront.')
    } catch (saveError) {
      setFormError(saveError.message || 'Settings could not be saved. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const resetDemo = async () => {
    setResetting(true)
    try {
      await api.admin.resetDemoData()
      window.location.assign('/login')
    } catch (resetError) {
      toast.error(resetError.message || 'Demo data could not be reset.')
      setResetting(false)
      setResetOpen(false)
    }
  }

  if (loading && !data) return <LoadingBlock label="Loading settings…" />
  if (error && !data) return <ErrorState title="Could not load settings" message={error.message} onRetry={reload} />
  if (!values) return <LoadingBlock label="Preparing settings…" />

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Company details, storefront content, commerce rules, collection points and social links. Changes go live as soon as you save."
        actions={
          <Button type="submit" form="settings-form" loading={saving} icon={FloppyDisk}>
            Save changes
          </Button>
        }
      />

      <form id="settings-form" onSubmit={submit} noValidate className="grid items-start gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          {formError && <InlineNotice tone="danger">{formError}</InlineNotice>}

          <Section
            icon={Buildings}
            title="Company details"
            description="Contact information shown in the storefront footer, contact page and customer notifications."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Company name"
                required
                containerClassName="sm:col-span-2"
                value={values.company_name}
                onChange={(event) => set('company_name', event.target.value)}
              />
              <Input
                label="Tagline"
                containerClassName="sm:col-span-2"
                value={values.tagline}
                onChange={(event) => set('tagline', event.target.value)}
                hint="Short line shown near the logo and in page metadata."
              />
              <Input
                label="Support email"
                type="email"
                required
                value={values.email}
                onChange={(event) => set('email', event.target.value)}
              />
              <Input
                label="Support phone"
                type="tel"
                required
                value={values.phone}
                onChange={(event) => set('phone', event.target.value)}
                hint="Use the real business line before launching."
              />
              <Input
                label="WhatsApp number"
                value={values.whatsapp}
                onChange={(event) => set('whatsapp', event.target.value)}
              />
              <Input
                label="Support hours"
                value={values.support_hours}
                onChange={(event) => set('support_hours', event.target.value)}
                placeholder="e.g. Monday to Saturday, 8:00am - 6:00pm"
              />
              <Input
                label="Street address"
                containerClassName="sm:col-span-2"
                value={values.address}
                onChange={(event) => set('address', event.target.value)}
              />
              <Input label="City" value={values.city} onChange={(event) => set('city', event.target.value)} />
              <Input label="State" value={values.state} onChange={(event) => set('state', event.target.value)} />
              <Textarea
                label="Short company description"
                rows={3}
                containerClassName="sm:col-span-2"
                value={values.about_short}
                onChange={(event) => set('about_short', event.target.value)}
                hint="Used on the About page and in footer descriptions. Keep factual claims accurate."
              />
            </div>
          </Section>

          <Section
            icon={Megaphone}
            title="Storefront content"
            description="Announcement bar, homepage hero and promotional blocks. Leave a field blank to rely on defaults."
          >
            <div className="space-y-4">
              <Input
                label="Announcement bar"
                value={values.announcement}
                onChange={(event) => set('announcement', event.target.value)}
                hint="Short message shown at the top of the store. Leave blank to hide."
              />
              <div className="rounded-card border border-line bg-surface p-3.5">
                <h3 className="mb-3 text-small font-semibold text-ink">Homepage hero</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Hero title"
                    containerClassName="sm:col-span-2"
                    value={values.hero.title}
                    onChange={(event) => setGroup('hero', 'title', event.target.value)}
                  />
                  <Textarea
                    label="Hero subtitle"
                    rows={2}
                    containerClassName="sm:col-span-2"
                    value={values.hero.subtitle}
                    onChange={(event) => setGroup('hero', 'subtitle', event.target.value)}
                  />
                  <Input
                    label="Button label"
                    value={values.hero.cta_label}
                    onChange={(event) => setGroup('hero', 'cta_label', event.target.value)}
                  />
                  <Input
                    label="Button link"
                    value={values.hero.cta_link}
                    onChange={(event) => setGroup('hero', 'cta_link', event.target.value)}
                  />
                </div>
              </div>
              <div className="rounded-card border border-line bg-surface p-3.5">
                <h3 className="mb-3 text-small font-semibold text-ink">Promo block</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Promo title"
                    containerClassName="sm:col-span-2"
                    value={values.promo.title}
                    onChange={(event) => setGroup('promo', 'title', event.target.value)}
                  />
                  <Textarea
                    label="Promo body"
                    rows={2}
                    containerClassName="sm:col-span-2"
                    value={values.promo.body}
                    onChange={(event) => setGroup('promo', 'body', event.target.value)}
                  />
                  <Input
                    label="Button label"
                    value={values.promo.cta_label}
                    onChange={(event) => setGroup('promo', 'cta_label', event.target.value)}
                  />
                  <Input
                    label="Button link"
                    value={values.promo.cta_link}
                    onChange={(event) => setGroup('promo', 'cta_link', event.target.value)}
                  />
                </div>
              </div>
              <Textarea
                label="Terms note"
                rows={3}
                value={values.terms_note}
                onChange={(event) => set('terms_note', event.target.value)}
                hint="Shown on product pages near specifications. Only state terms that match your actual sales policy."
              />
            </div>
          </Section>

          <Section
            icon={MapPin}
            title="Collection locations"
            description="Physical points where customers collect orders. Only publish addresses and opening hours that are confirmed."
          >
            <div className="space-y-3">
              {values.collection_locations.length === 0 && (
                <p className="rounded-card border border-dashed border-line px-3 py-5 text-center text-small text-muted">
                  No collection locations configured. Add at least one so customers can choose pickup at checkout.
                </p>
              )}
              {values.collection_locations.map((location, index) => (
                <div key={location.id ?? index} className="rounded-card border border-line bg-surface p-3.5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-caption font-semibold uppercase tracking-wide text-muted">
                      Location {index + 1}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeLocation(index)}
                      className="inline-flex h-8 items-center gap-1 rounded-btn border border-line bg-white px-2.5 text-caption font-semibold text-danger hover:border-danger/40 hover:bg-danger-soft"
                    >
                      <Trash size={14} /> Remove
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Location name"
                      required
                      value={location.name}
                      onChange={(event) => updateLocation(index, 'name', event.target.value)}
                      placeholder="e.g. Lagos collection hub"
                    />
                    <Input
                      label="Opening hours"
                      value={location.hours ?? ''}
                      onChange={(event) => updateLocation(index, 'hours', event.target.value)}
                      placeholder="e.g. Monday to Saturday, 9:00am - 5:00pm"
                    />
                    <Input
                      label="Address"
                      required
                      containerClassName="sm:col-span-2"
                      value={location.address}
                      onChange={(event) => updateLocation(index, 'address', event.target.value)}
                      placeholder="Confirmed street address customers should visit"
                    />
                    <Input
                      label="City"
                      value={location.city ?? ''}
                      onChange={(event) => updateLocation(index, 'city', event.target.value)}
                    />
                    <Input
                      label="State"
                      value={location.state ?? ''}
                      onChange={(event) => updateLocation(index, 'state', event.target.value)}
                    />
                  </div>
                </div>
              ))}
              <Button type="button" variant="secondary" icon={Plus} onClick={addLocation}>
                Add collection location
              </Button>
              <p className="text-caption text-muted">
                Collection location names are used on shipping batches. Renaming a location does not change existing
                batches, which keep the name they were created with.
              </p>
            </div>
          </Section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-20">
          <Section
            icon={Truck}
            title="Commerce rules"
            description="Delivery pricing applied at checkout. All amounts are in Nigerian Naira."
          >
            <div className="space-y-4">
              <Input
                label="Standard delivery fee (₦)"
                type="number"
                min="0"
                step="50"
                value={values.delivery_fee}
                onChange={(event) => set('delivery_fee', event.target.value)}
                hint="Applied to delivery orders that do not qualify for free delivery."
              />
              <Input
                label="Free delivery from (₦)"
                type="number"
                min="0"
                step="1000"
                value={values.free_delivery_threshold}
                onChange={(event) => set('free_delivery_threshold', event.target.value)}
                hint="Orders at or above this subtotal after discounts ship free. Set 0 to disable free delivery."
              />
            </div>
          </Section>

          <Section icon={Gear} title="Social links" description="Leave blank to hide an icon from the footer.">
            <div className="space-y-4">
              <Input
                label="Facebook URL"
                value={values.socials.facebook}
                onChange={(event) => setGroup('socials', 'facebook', event.target.value)}
                placeholder="https://facebook.com/…"
              />
              <Input
                label="Instagram URL"
                value={values.socials.instagram}
                onChange={(event) => setGroup('socials', 'instagram', event.target.value)}
                placeholder="https://instagram.com/…"
              />
              <Input
                label="X (Twitter) URL"
                value={values.socials.x}
                onChange={(event) => setGroup('socials', 'x', event.target.value)}
                placeholder="https://x.com/…"
              />
              <Input
                label="LinkedIn URL"
                value={values.socials.linkedin}
                onChange={(event) => setGroup('socials', 'linkedin', event.target.value)}
                placeholder="https://linkedin.com/company/…"
              />
            </div>
          </Section>

          <div className="rounded-card border border-line bg-white p-4">
            <Button type="submit" size="lg" fullWidth loading={saving} icon={FloppyDisk}>
              Save changes
            </Button>
            <p className="mt-2 text-caption text-muted">
              Saved values are stored in the platform settings and reflected across the storefront immediately.
            </p>
          </div>

          {IS_LOCAL && (
            <section className="rounded-card border border-danger/25 bg-white p-4">
              <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-danger">
                <WarningCircle size={17} weight="fill" /> Demo data
              </h2>
              <p className="mt-1 text-caption leading-relaxed text-body">
                This preview runs on the local demo backend stored in your browser. Resetting clears all orders,
                payments, batches, collections, reviews, stock movements and settings edits, restores the seeded
                catalogue, and signs you out.
              </p>
              <Button
                variant="danger-outline"
                size="sm"
                className="mt-3"
                icon={ArrowCounterClockwise}
                onClick={() => setResetOpen(true)}
              >
                Reset demo data
              </Button>
            </section>
          )}
        </aside>
      </form>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => (resetting ? null : setResetOpen(false))}
        onConfirm={resetDemo}
        title="Reset all demo data?"
        description="Every order, payment, batch, collection, review, stock movement and settings change in this browser will be erased and the seeded catalogue restored. You will be signed out."
        confirmLabel="Reset demo data"
        tone="danger"
        loading={resetting}
      />
    </div>
  )
}
