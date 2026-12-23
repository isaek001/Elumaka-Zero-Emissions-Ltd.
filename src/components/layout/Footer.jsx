import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUp,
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
import { contactSchema, validate } from '../../lib/schemas'
import { cn } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Logo } from './Header'

const QUICK_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/shop', label: 'Products' },
  { to: '/services', label: 'Services' },
  { to: '/contact', label: 'Contact' },
]

export function Footer() {
  const { settings } = useSettings()
  const { isAdmin } = useAuth()
  const [values, setValues] = useState({ name: '', email: '', phone: '', message: '' })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [formError, setFormError] = useState('')

  const socials = [
    { key: 'facebook', icon: FacebookLogo, label: 'Facebook', href: settings.socials?.facebook },
    { key: 'instagram', icon: InstagramLogo, label: 'Instagram', href: settings.socials?.instagram },
    { key: 'x', icon: XLogo, label: 'X', href: settings.socials?.x },
    { key: 'linkedin', icon: LinkedinLogo, label: 'LinkedIn', href: settings.socials?.linkedin },
  ].filter((item) => item.href)

  const update = (key) => (event) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')
    const payload = { ...values, subject: 'Website enquiry' }
    const result = validate(contactSchema, payload)
    if (!result.success) {
      setErrors(result.errors)
      return
    }
    setSubmitting(true)
    try {
      await api.catalog.submitContact(result.data)
      setSent(true)
      setValues({ name: '', email: '', phone: '', message: '' })
    } catch (error) {
      setFormError(error.message || 'Your message could not be sent. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const darkInput =
    'h-11 w-full rounded-input border border-line bg-cream/60 px-3 text-small text-ink placeholder:text-muted/70 transition-colors focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/10'

  return (
    <footer className="bg-night text-cream">
      <div className="page-container grid gap-12 pb-12 pt-14 md:pt-20 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:pb-16 lg:pt-24">
        {/* Left: contact + quick links */}
        <div>
          <p className="eyebrow-light">Contact us</p>
          <h2 className="mt-4 max-w-xl font-display text-[34px] font-semibold leading-[1.02] tracking-[-0.04em] text-cream sm:text-[44px] lg:text-[56px]">
            Let&apos;s Build a Brighter Future Together
          </h2>
          <p className="mt-5 max-w-md text-[14px] leading-relaxed text-cream/65">
            Questions about sizing a system, an existing order or a service booking? Send a message and our team
            will reply during support hours.
          </p>

          <div className="mt-10 grid gap-8 sm:grid-cols-2">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">Contact information</h3>
              <ul className="mt-4 space-y-3.5 text-[13.5px] leading-relaxed text-cream/75">
                <li className="flex items-start gap-3">
                  <MapPin size={17} weight="bold" className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
                  <span>{settings.address}</span>
                </li>
                <li>
                  <a href={`tel:${settings.phone}`} className="flex items-start gap-3 transition-colors hover:text-cream">
                    <Phone size={17} weight="bold" className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
                    <span className="tnum">{settings.phone}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${settings.email}`}
                    className="flex items-start gap-3 transition-colors hover:text-cream"
                  >
                    <EnvelopeSimple size={17} weight="bold" className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
                    <span className="break-all">{settings.email}</span>
                  </a>
                </li>
                <li className="flex items-start gap-3">
                  <Clock size={17} weight="bold" className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
                  <span>{settings.support_hours}</span>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">Quick links</h3>
              <ul className="mt-4 space-y-2.5 text-[13.5px] text-cream/75">
                {QUICK_LINKS.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="transition-colors hover:text-cream">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>

              <h3 className="mt-8 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">Products</h3>
              <ul className="mt-4 space-y-2.5 text-[13.5px] text-cream/75">
                <li>
                  <Link to="/shop" className="transition-colors hover:text-cream">
                    All products
                  </Link>
                </li>
                <li>
                  <Link to="/shop?offer=true" className="transition-colors hover:text-cream">
                    Special offers
                  </Link>
                </li>
                <li>
                  <Link to="/account/orders" className="transition-colors hover:text-cream">
                    Track an order
                  </Link>
                </li>
                {isAdmin && (
                  <li>
                    <Link to="/admin" className="transition-colors hover:text-cream">
                      Admin dashboard
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-night-line pt-6">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-cream/50">Follow</span>
            {socials.length > 0 ? (
              socials.map(({ key, icon: Icon, label, href }) => (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/20 text-cream/75 transition-colors hover:border-gold hover:bg-gold hover:text-brand-deep"
                >
                  <Icon size={16} />
                </a>
              ))
            ) : (
              <span className="text-[12px] text-cream/45">Social channels are added from the admin settings.</span>
            )}
          </div>
        </div>

        {/* Right: contact form card */}
        <div className="bg-paper p-5 text-ink sm:p-7 lg:p-8">
          {sent ? (
            <div className="flex h-full min-h-[320px] flex-col items-start justify-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-success-soft text-success">
                <CheckCircle size={26} weight="fill" />
              </span>
              <h3 className="mt-5 font-display text-[26px] font-semibold tracking-[-0.03em] text-ink">
                Message received
              </h3>
              <p className="mt-2 max-w-sm text-small leading-relaxed text-body">
                Thank you for reaching out. Our team will respond during support hours ({settings.support_hours}).
              </p>
              <Button variant="secondary" className="mt-6" onClick={() => setSent(false)}>
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-[22px] font-semibold tracking-[-0.03em] text-ink">
                  Send us a message
                </h3>
                <span className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-muted sm:block">
                  Reply within support hours
                </span>
              </div>

              {formError && (
                <p className="border border-danger/30 bg-danger-soft px-3 py-2 text-caption font-medium text-danger">
                  {formError}
                </p>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="footer-name" className="field-label">
                    Full name <span className="text-danger">*</span>
                  </label>
                  <input
                    id="footer-name"
                    value={values.name}
                    onChange={update('name')}
                    autoComplete="name"
                    placeholder="e.g. Ada Okafor"
                    className={cn(darkInput, errors.name && 'border-danger')}
                    aria-invalid={Boolean(errors.name)}
                  />
                  {errors.name && <p className="field-message">{errors.name}</p>}
                </div>
                <div>
                  <label htmlFor="footer-phone" className="field-label">
                    Phone number <span className="text-danger">*</span>
                  </label>
                  <input
                    id="footer-phone"
                    type="tel"
                    value={values.phone}
                    onChange={update('phone')}
                    autoComplete="tel"
                    placeholder="0803 000 0000"
                    className={cn(darkInput, errors.phone && 'border-danger')}
                    aria-invalid={Boolean(errors.phone)}
                  />
                  {errors.phone && <p className="field-message">{errors.phone}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="footer-email" className="field-label">
                  Email address <span className="text-danger">*</span>
                </label>
                <input
                  id="footer-email"
                  type="email"
                  value={values.email}
                  onChange={update('email')}
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={cn(darkInput, errors.email && 'border-danger')}
                  aria-invalid={Boolean(errors.email)}
                />
                {errors.email && <p className="field-message">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="footer-message" className="field-label">
                  How can we help you? <span className="text-danger">*</span>
                </label>
                <textarea
                  id="footer-message"
                  rows={5}
                  value={values.message}
                  onChange={update('message')}
                  placeholder="Tell us what you need — system size, product availability or an order question."
                  className={cn(darkInput, 'h-auto resize-y py-2.5', errors.message && 'border-danger')}
                  aria-invalid={Boolean(errors.message)}
                />
                {errors.message && <p className="field-message">{errors.message}</p>}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-btn bg-brand px-7 text-small font-semibold text-cream transition-colors hover:bg-brand-dark disabled:opacity-60"
              >
                {submitting ? 'Sending…' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Bottom bar */}
      <FooterBottomBar />
    </footer>
  )
}

/** Legal / utility bottom bar, also shown on its own where the full footer is hidden. */
export function FooterBottomBar() {
  const { settings } = useSettings()
  return (
    <div className="border-t border-night-line bg-night text-cream">
      <div className="page-container flex flex-col items-start justify-between gap-4 py-5 pb-[calc(80px+env(safe-area-inset-bottom,0px))] text-[12px] text-cream/55 md:flex-row md:items-center lg:pb-5">
        <p>
          © {new Date().getFullYear()} {settings.company_name}. All rights reserved.
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span>Prices in Nigerian Naira (₦)</span>
          <Link to="/about" className="transition-colors hover:text-cream">
            Terms &amp; conditions
          </Link>
          <Link to="/about" className="transition-colors hover:text-cream">
            Privacy policy
          </Link>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-2 text-cream/75 transition-colors hover:text-cream"
          >
            Let&apos;s go top
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-cream/25">
              <ArrowUp size={14} weight="bold" />
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
