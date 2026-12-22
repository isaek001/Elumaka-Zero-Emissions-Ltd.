import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle, Clock, EnvelopeSimple, MapPin, Phone, WhatsappLogo } from '@phosphor-icons/react'
import { api } from '../../data'
import { useSettings } from '../../context/SettingsContext'
import { contactSchema, validate } from '../../lib/schemas'
import { Input, Textarea } from '../../components/ui/Form'
import { Button } from '../../components/ui/Button'
import { InlineNotice } from '../../components/ui/States'
import { SectionHeader } from '../../components/ui/Card'

const EMPTY = { name: '', email: '', phone: '', subject: '', message: '' }

export default function Contact() {
  const { settings } = useSettings()
  const [params] = useSearchParams()
  const prefill = params.get('service')
  const [values, setValues] = useState({ ...EMPTY, subject: prefill ? `Service enquiry: ${prefill}` : '' })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState('')

  const update = (key) => (event) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')
    const result = validate(contactSchema, values)
    if (!result.success) {
      setErrors(result.errors)
      return
    }
    setSubmitting(true)
    try {
      await api.catalog.submitContact(result.data)
      setSubmitted(true)
      setValues({ ...EMPTY })
    } catch (error) {
      setFormError(error.message || 'Your message could not be sent. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const rawWhatsAppNumber = String(settings.whatsapp ?? '').replace(/[^\d]/g, '')
  const whatsappNumber = rawWhatsAppNumber.startsWith('0')
    ? `234${rawWhatsAppNumber.slice(1)}`
    : rawWhatsAppNumber

  return (
    <div>
      <section className="border-b border-line bg-paper">
        <div className="page-container py-10 md:py-16">
          <p className="eyebrow mb-4 inline-flex items-center gap-2.5">
            <span className="h-px w-6 bg-brand-dark" aria-hidden="true" />
            Customer support
          </p>
          <h1 className="font-display text-[36px] font-semibold leading-[0.98] tracking-[-0.045em] text-ink sm:text-[48px] lg:text-[60px]">
            How can we help?
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-body">
            Questions about a product, an order, a payment or a service request? Send us a message and our team
            will respond during support hours.
          </p>
        </div>
      </section>

      <div className="page-container grid gap-5 py-10 lg:grid-cols-[1.2fr_1fr] lg:gap-7">
        <section className="rounded-card border border-line bg-paper p-5 md:p-7">
          <SectionHeader
            eyebrow="Send a message"
            title="Contact form"
            description="Fields marked with * are required. We will reply using the contact details you provide."
            className="mb-5"
          />

          {submitted ? (
            <div className="space-y-4">
              <InlineNotice tone="success" title="Message received">
                Thank you for contacting {settings.company_name}. Our team will get back to you during support
                hours ({settings.support_hours}).
              </InlineNotice>
              <Button variant="secondary" onClick={() => setSubmitted(false)}>
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-4">
              {formError && <InlineNotice tone="danger">{formError}</InlineNotice>}
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full name"
                  required
                  value={values.name}
                  onChange={update('name')}
                  error={errors.name}
                  autoComplete="name"
                  placeholder="e.g. Ada Okafor"
                />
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
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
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
                <Input
                  label="Subject"
                  required
                  value={values.subject}
                  onChange={update('subject')}
                  error={errors.subject}
                  placeholder="What is your message about?"
                />
              </div>
              <Textarea
                label="Message"
                required
                rows={6}
                value={values.message}
                onChange={update('message')}
                error={errors.message}
                placeholder="Tell us about your system, your order or the service you need."
                hint={`${values.message.length}/2000 characters`}
                maxLength={2000}
              />
              <Button type="submit" loading={submitting} icon={EnvelopeSimple}>
                Send message
              </Button>
            </form>
          )}
        </section>

        <aside className="space-y-4">
          <section className="rounded-card border border-line bg-paper p-5 md:p-6">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.025em] text-ink">
              Reach us directly
            </h2>
            <ul className="mt-4 space-y-4 text-small">
              <li className="flex items-start gap-2.5">
                <Phone size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p className="font-medium text-ink">Call us</p>
                  <a href={`tel:${settings.phone}`} className="text-body tnum hover:text-brand-dark">
                    {settings.phone}
                  </a>
                </div>
              </li>
              {whatsappNumber && (
                <li className="flex items-start gap-2.5">
                  <WhatsappLogo size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-ink">WhatsApp</p>
                    <a
                      href={`https://wa.me/${whatsappNumber}`}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-body tnum hover:text-brand-dark"
                    >
                      {settings.whatsapp}
                    </a>
                  </div>
                </li>
              )}
              <li className="flex items-start gap-2.5">
                <EnvelopeSimple size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p className="font-medium text-ink">Email</p>
                  <a href={`mailto:${settings.email}`} className="break-all text-body hover:text-brand-dark">
                    {settings.email}
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p className="font-medium text-ink">Support hours</p>
                  <p className="text-body">{settings.support_hours}</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p className="font-medium text-ink">Office</p>
                  <p className="text-body">{settings.address}</p>
                </div>
              </li>
            </ul>
          </section>

          <section className="rounded-card border border-line bg-paper p-5 md:p-6">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.025em] text-ink">
              Collection locations
            </h2>
            <p className="mt-1 text-caption text-muted">
              Exact collection addresses are confirmed in your pickup notification before you travel.
            </p>
            <ul className="mt-3 space-y-2.5">
              {(settings.collection_locations ?? []).map((location) => (
                <li key={location.id ?? location.name} className="rounded-md border border-line bg-surface p-3">
                  <p className="text-small font-semibold text-ink">{location.name}</p>
                  <p className="text-caption text-body">{location.address}</p>
                  <p className="text-caption text-muted">
                    {location.city}, {location.state} · {location.hours}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-card border border-success/20 bg-success-soft/50 p-4">
            <p className="flex items-center gap-1.5 text-small font-semibold text-brand-deep">
              <CheckCircle size={17} weight="fill" /> Before you write to us
            </p>
            <p className="mt-1 text-caption leading-relaxed text-body">
              Many questions about delivery, approvals, partial shipments and collection are answered in the
              frequently asked questions on our home page. For order-specific issues, include your order number in
              your message.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
