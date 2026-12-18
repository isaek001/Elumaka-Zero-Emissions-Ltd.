import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChatCircleText, Clock, EnvelopeSimple, Phone, Question, ShieldCheck, Truck, Wallet } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAuth } from '../../context/AuthContext'
import { useSettings } from '../../context/SettingsContext'
import { contactSchema, validate } from '../../lib/schemas'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input, Textarea } from '../../components/ui/Form'
import { InlineNotice } from '../../components/ui/States'

const TOPICS = [
  {
    icon: Wallet,
    title: 'Payment not showing as paid',
    text: 'Payments are confirmed on our backend. If you were debited, open the order and wait a moment, then refresh. Still pending? Send us the payment reference.',
    to: '/account/payments',
    link: 'View payments',
  },
  {
    icon: Truck,
    title: 'Where is my order?',
    text: 'Paid orders are reviewed, approved, then assigned to shipping batches. Track each unit and each batch from your account.',
    to: '/account/shipping',
    link: 'Track shipments',
  },
  {
    icon: ShieldCheck,
    title: 'Order rejected or partially approved',
    text: 'If an item is rejected, the reason is shown on the order page. Contact us with your order number to review the decision or arrange a refund.',
    to: '/account/orders',
    link: 'View orders',
  },
  {
    icon: Question,
    title: 'Collecting on someone’s behalf',
    text: 'Another person can collect for you if they present your order number and a valid ID. Our team records who authorised every collection.',
    to: '/account/pickup',
    link: 'Pickup details',
  },
]

export default function Support() {
  const { profile } = useAuth()
  const { settings } = useSettings()
  const [values, setValues] = useState({ name: '', email: '', phone: '', subject: '', message: '' })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState('')
  const [prefilled, setPrefilled] = useState(false)

  useEffect(() => {
    if (prefilled || !profile) return
    setValues((current) => ({
      ...current,
      name: profile.full_name ?? '',
      email: profile.email ?? '',
      phone: profile.phone ?? '',
    }))
    setPrefilled(true)
  }, [profile, prefilled])

  const update = (key) => (event) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    setFormError('')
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
      setValues((current) => ({ ...current, subject: '', message: '' }))
    } catch (error) {
      setFormError(error.message || 'Your message could not be sent. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Customer support"
        description="Quick answers for common questions, and a direct line to our team when you need us."
      />

      <div className="grid items-start gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          <section>
            <h2 className="mb-3 text-[17px] font-semibold text-ink">Common questions</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {TOPICS.map(({ icon: IconComponent, title, text, to, link }) => (
                <article key={title} className="flex flex-col rounded-card border border-line bg-white p-4">
                  <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-md bg-mint text-brand-dark">
                    <IconComponent size={19} weight="fill" aria-hidden="true" />
                  </span>
                  <h3 className="text-small font-semibold text-ink">{title}</h3>
                  <p className="mt-1 flex-1 text-caption leading-relaxed text-body">{text}</p>
                  <Link to={to} className="mt-3 text-caption font-semibold text-brand-dark hover:underline">
                    {link} →
                  </Link>
                </article>
              ))}
            </div>
          </section>

          <form onSubmit={submit} noValidate className="rounded-card border border-line bg-white p-4 md:p-5">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mint text-brand-dark">
                <ChatCircleText size={19} weight="fill" />
              </span>
              <div>
                <h2 className="text-[16px] font-semibold text-ink">Send us a message</h2>
                <p className="text-caption text-muted">
                  Include your order number where relevant so we can help faster.
                </p>
              </div>
            </div>

            {submitted ? (
              <div className="space-y-4">
                <InlineNotice tone="success" title="Message received">
                  Thank you for contacting {settings.company_name}. Our team will reply during support hours (
                  {settings.support_hours}).
                </InlineNotice>
                <Button variant="secondary" onClick={() => setSubmitted(false)}>
                  Send another message
                </Button>
              </div>
            ) : (
              <>
                {formError && (
                  <InlineNotice tone="danger" className="mb-4">
                    {formError}
                  </InlineNotice>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Full name"
                    required
                    value={values.name}
                    onChange={update('name')}
                    error={errors.name}
                    autoComplete="name"
                  />
                  <Input
                    label="Email address"
                    type="email"
                    required
                    value={values.email}
                    onChange={update('email')}
                    error={errors.email}
                    autoComplete="email"
                  />
                  <Input
                    label="Phone number"
                    type="tel"
                    required
                    value={values.phone}
                    onChange={update('phone')}
                    error={errors.phone}
                    autoComplete="tel"
                  />
                  <Input
                    label="Subject"
                    required
                    value={values.subject}
                    onChange={update('subject')}
                    error={errors.subject}
                    placeholder="e.g. Collection for order ELM-2026-0001"
                  />
                </div>
                <div className="mt-4">
                  <Textarea
                    label="Message"
                    required
                    rows={5}
                    value={values.message}
                    onChange={update('message')}
                    error={errors.message}
                    maxLength={2000}
                    placeholder="Describe how we can help."
                  />
                </div>
                <div className="mt-4">
                  <Button type="submit" loading={submitting} icon={EnvelopeSimple}>
                    Send message
                  </Button>
                </div>
              </>
            )}
          </form>
        </div>

        <aside className="space-y-4">
          <section className="rounded-card border border-line bg-white p-4">
            <h2 className="text-[16px] font-semibold text-ink">Reach us directly</h2>
            <ul className="mt-3 space-y-3 text-small">
              <li className="flex items-start gap-2.5">
                <Phone size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p className="font-medium text-ink">Call us</p>
                  <a href={`tel:${settings.phone}`} className="text-body tnum hover:text-brand-dark">
                    {settings.phone}
                  </a>
                </div>
              </li>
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
            </ul>
            <p className="mt-3 text-caption text-muted">
              Contact details shown are placeholder values until updated in the administration settings. You can also
              use the public{' '}
              <Link to="/contact" className="font-semibold text-brand-dark hover:underline">
                contact page
              </Link>
              .
            </p>
          </section>

          <section className="rounded-card border border-line bg-white p-4">
            <h2 className="text-[16px] font-semibold text-ink">While you wait</h2>
            <ul className="mt-3 space-y-2 text-small">
              {[
                { to: '/account/orders', label: 'Check your order status' },
                { to: '/account/pickup', label: 'See what is ready for pickup' },
                { to: '/account/payments', label: 'Verify a payment reference' },
                { to: '/services', label: 'Request an installation or audit' },
              ].map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="font-medium text-brand-dark hover:underline">
                    {item.label} →
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}
