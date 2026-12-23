import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Clock, EnvelopeSimple, MapPin, Phone, WhatsappLogo } from '@phosphor-icons/react'
import { api } from '../../data'
import { useSettings } from '../../context/SettingsContext'
import { contactSchema, MESSAGE_MAX, validate } from '../../lib/schemas'
import { Input, Textarea } from '../../components/ui/Form'
import { Button } from '../../components/ui/Button'
import { InlineNotice } from '../../components/ui/States'

const EMPTY = { name: '', email: '', phone: '', subject: '', message: '', dailyUsage: '' }

export default function Contact() {
  const { settings } = useSettings()
  const [params] = useSearchParams()
  const prefill = params.get('service')
  // Carried over from the estimator on the home page.
  const usage = /^\d{1,3}$/.test(params.get('usage') ?? '') ? params.get('usage') : ''
  const [values, setValues] = useState({
    ...EMPTY,
    subject: prefill ? `Service enquiry: ${prefill}` : usage ? 'System sizing' : '',
    dailyUsage: usage,
  })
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

  const contacts = [
    { icon: Phone, label: 'Call us', value: settings.phone, href: `tel:${settings.phone}` },
    whatsappNumber && {
      icon: WhatsappLogo,
      label: 'WhatsApp',
      value: settings.whatsapp,
      href: `https://wa.me/${whatsappNumber}`,
      external: true,
    },
    { icon: EnvelopeSimple, label: 'Email', value: settings.email, href: `mailto:${settings.email}` },
    { icon: Clock, label: 'Support hours', value: settings.support_hours },
    { icon: MapPin, label: 'Office', value: settings.address },
  ].filter((item) => item && item.value)

  return (
    <div>
      <section className="page-container stagger py-10 md:py-16">
        <h1 className="page-title">How can we help?</h1>
        <p className="lead mt-4 max-w-2xl">
          Ask about a solar system, a quotation or a service. Our team replies during support hours.
        </p>
      </section>

      <div className="page-container grid gap-10 pb-16 md:pb-24 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
        <section aria-labelledby="contact-form-title">
          <h2 id="contact-form-title" className="mb-1 text-[26px]">
            Send a message
          </h2>
          <p className="mb-6 text-[15px] text-body">Fields marked with * are required.</p>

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
                placeholder="Tell us what you want to power, or the service you need."
                hint={`${values.message.length}/${MESSAGE_MAX} characters`}
                maxLength={MESSAGE_MAX}
              />
              <Input
                label="Daily power usage in kWh"
                optional
                inputMode="decimal"
                value={values.dailyUsage}
                onChange={update('dailyUsage')}
                error={errors.dailyUsage}
                placeholder="e.g. 12.5"
                hint="Used to size your panels, inverter and battery. Leave blank if you are not sure."
              />
              <Button type="submit" size="lg" loading={submitting}>
                Send message
              </Button>
            </form>
          )}
        </section>

        <aside data-reveal className="self-start rounded-panel bg-night p-6 text-white md:p-8 lg:sticky lg:top-28">
          <h2 className="text-[24px] text-white">Reach us directly</h2>
          <ul className="mt-6 space-y-5">
            {contacts.map(({ icon: Icon, label, value, href, external }) => (
              <li key={label} className="flex items-start gap-4">
                <Icon size={24} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-small text-white/75">{label}</p>
                  {href ? (
                    <a
                      href={href}
                      className="break-words text-[17px] font-medium underline-offset-4 tnum hover:underline"
                      {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
                    >
                      {value}
                    </a>
                  ) : (
                    <p className="text-[17px] font-medium">{value}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-7 border-t border-night-line pt-6 text-[15px] leading-relaxed text-white/85">
            Not sure of your daily power usage? Our{' '}
            <Link to="/technical-guidance#daily-usage" className="font-semibold text-gold-soft underline underline-offset-4">
              technical guidance
            </Link>{' '}
            shows how to work it out. If you already have an order, include its number in your message.
          </p>
        </aside>
      </div>
    </div>
  )
}
