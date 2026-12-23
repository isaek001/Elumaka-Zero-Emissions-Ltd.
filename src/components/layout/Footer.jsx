import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle,
  Clock,
  EnvelopeSimple,
  FacebookLogo,
  InstagramLogo,
  LinkedinLogo,
  MapPin,
  Phone,
  XLogo,
} from '@phosphor-icons/react'
import { useSettings } from '../../context/SettingsContext'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../data'
import { ACCREDITED_INSTALLER } from '../../lib/constants'
import { contactSchema, validate } from '../../lib/schemas'
import { Button } from '../ui/Button'
import { Input, Textarea } from '../ui/Form'
import { InlineNotice } from '../ui/States'
import { LogoMark } from './Header'

const QUICK_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/services', label: 'Services' },
  { to: '/technical-guidance', label: 'Technical Guidance' },
  { to: '/contact', label: 'Contact' },
]

const EMPTY = { name: '', email: '', phone: '', message: '', dailyUsage: '' }
const LINK = 'inline-block py-1 text-white/80 underline-offset-4 transition-colors hover:text-white hover:underline'

export function Footer() {
  const { settings } = useSettings()
  const { isAdmin } = useAuth()

  const socials = [
    { key: 'facebook', icon: FacebookLogo, label: 'Facebook', href: settings.socials?.facebook },
    { key: 'instagram', icon: InstagramLogo, label: 'Instagram', href: settings.socials?.instagram },
    { key: 'x', icon: XLogo, label: 'X', href: settings.socials?.x },
    { key: 'linkedin', icon: LinkedinLogo, label: 'LinkedIn', href: settings.socials?.linkedin },
  ].filter((item) => item.href)

  const contacts = [
    { icon: Phone, text: settings.phone, href: `tel:${settings.phone}` },
    { icon: EnvelopeSimple, text: settings.email, href: `mailto:${settings.email}` },
    { icon: Clock, text: settings.support_hours },
    { icon: MapPin, text: settings.address },
  ].filter((item) => item.text)

  return (
    <footer className="bg-night text-white">
      <div className="page-container grid gap-12 py-16 md:py-24 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
        <div data-reveal>
          <h2 className="font-display text-[36px] font-extrabold leading-[1.08] tracking-[-0.025em] text-white md:text-[52px]">
            Let&apos;s build a brighter future together
          </h2>
          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-white/80">
            Ask about sizing a system, a quotation or a service booking. Our team replies during support hours.
          </p>
          <ul className="mt-9 space-y-4 text-md">
            {contacts.map(({ icon: Icon, text, href }) => (
              <li key={text} className="flex items-start gap-3.5">
                <Icon size={22} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
                {href ? (
                  <a href={href} className="break-words text-white underline-offset-4 tnum hover:underline">
                    {text}
                  </a>
                ) : (
                  <span className="text-white/90">{text}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div data-reveal style={{ '--i': 1 }} className="rounded-panel bg-white p-5 text-ink sm:p-8">
          <EnquiryForm />
        </div>
      </div>

      <div className="border-t border-night-line">
        <div className="page-container grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div className="flex items-start gap-5 sm:col-span-2 lg:col-span-1">
            <LogoMark size={112} className="rounded-card" />
            <div>
              <p className="font-display text-[19px] font-bold leading-snug text-white">{settings.company_name}</p>
              <p className="mt-1.5 max-w-xs text-[15px] text-white/80">{settings.tagline}</p>
              {socials.length > 0 && (
                <div className="mt-3 flex gap-2">
                  {socials.map(({ key, icon: Icon, label, href }) => (
                    <a
                      key={key}
                      href={href}
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label={label}
                      className="flex h-10 w-10 items-center justify-center rounded-btn bg-night-soft text-white transition-colors hover:bg-gold hover:text-brand-deep"
                    >
                      <Icon size={20} />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
          <nav aria-label="Footer">
            <h3 className="text-[16px] text-white">Pages</h3>
            <ul className="mt-2 text-[15px]">
              {QUICK_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className={LINK}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h3 className="text-[16px] text-white">Your account</h3>
            <ul className="mt-2 text-[15px]">
              <li>
                <Link to="/account/orders" className={LINK}>
                  Track an order
                </Link>
              </li>
              {isAdmin && (
                <li>
                  <Link to="/admin" className={LINK}>
                    Admin dashboard
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      <FooterBottomBar />
    </footer>
  )
}

function EnquiryForm() {
  const { settings } = useSettings()
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [formError, setFormError] = useState('')

  const field = (key) => ({
    value: values[key],
    error: errors[key],
    onChange: (event) => {
      setValues((current) => ({ ...current, [key]: event.target.value }))
      setErrors((current) => ({ ...current, [key]: undefined }))
    },
  })

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')
    const result = validate(contactSchema, { ...values, subject: 'Website enquiry' })
    if (!result.success) {
      setErrors(result.errors)
      return
    }
    setSubmitting(true)
    try {
      await api.catalog.submitContact(result.data)
      setSent(true)
      setValues(EMPTY)
    } catch (error) {
      setFormError(error.message || 'Your message could not be sent. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (sent) {
    return (
      <div className="flex h-full min-h-[320px] flex-col items-start justify-center" role="status">
        <CheckCircle size={56} weight="fill" className="tile-in text-success" aria-hidden="true" />
        <h3 className="mt-4 text-[26px]">Message received</h3>
        <p className="mt-2 max-w-sm text-md text-body">
          Our team will reply during support hours ({settings.support_hours}).
        </p>
        <Button variant="secondary" className="mt-6" onClick={() => setSent(false)}>
          Send another message
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <h3 className="text-[24px]">Send us a message</h3>
      {formError && <InlineNotice tone="danger">{formError}</InlineNotice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Full name" required autoComplete="name" {...field('name')} />
        <Input label="Phone number" required type="tel" autoComplete="tel" placeholder="0803 000 0000" {...field('phone')} />
      </div>
      <Input label="Email address" required type="email" autoComplete="email" {...field('email')} />
      <Textarea
        label="How can we help you?"
        required
        rows={4}
        placeholder="Tell us what you want to power, or the service you need."
        {...field('message')}
      />
      <Input label="Daily power usage in kWh" optional inputMode="decimal" placeholder="e.g. 12.5" {...field('dailyUsage')} />
      <Button type="submit" size="lg" loading={submitting}>
        Send message
      </Button>
    </form>
  )
}

/** Legal bar, also shown on its own where the full footer is hidden. */
export function FooterBottomBar() {
  const { settings } = useSettings()
  const rcNumber = String(settings.rc_number ?? '').trim()
  return (
    <div className="border-t border-night-line bg-night text-white">
      <div className="page-container flex flex-col justify-between gap-4 py-6 pb-[calc(84px+env(safe-area-inset-bottom,0px))] text-small text-white/75 md:flex-row md:items-end lg:pb-6">
        <div className="space-y-1">
          <p>
            © {new Date().getFullYear()} {settings.company_name}
            {rcNumber && <span className="tnum"> (RC {rcNumber})</span>}. All rights reserved.
          </p>
          <p>
            {ACCREDITED_INSTALLER.role}:{' '}
            <span className="font-medium text-white">
              {ACCREDITED_INSTALLER.name} (RC {ACCREDITED_INSTALLER.rc})
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6">
          <Link to="/about" className={LINK}>
            Terms &amp; conditions
          </Link>
          <Link to="/about" className={LINK}>
            Privacy policy
          </Link>
        </div>
      </div>
    </div>
  )
}
