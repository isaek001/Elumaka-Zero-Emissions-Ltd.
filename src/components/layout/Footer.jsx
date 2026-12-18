import { Link } from 'react-router-dom'
import {
  EnvelopeSimple,
  FacebookLogo,
  InstagramLogo,
  LinkedinLogo,
  MapPin,
  Phone,
  ShieldCheck,
  XLogo,
  Sun,
  ArrowRight,
} from '@phosphor-icons/react'
import { useSettings } from '../../context/SettingsContext'
import { useAuth } from '../../context/AuthContext'
import { Logo } from './Header'

export function Footer() {
  const { settings } = useSettings()
  const { isAdmin } = useAuth()
  const socials = [
    { key: 'facebook', icon: FacebookLogo, label: 'Facebook', href: settings.socials?.facebook },
    { key: 'instagram', icon: InstagramLogo, label: 'Instagram', href: settings.socials?.instagram },
    { key: 'x', icon: XLogo, label: 'X', href: settings.socials?.x },
    { key: 'linkedin', icon: LinkedinLogo, label: 'LinkedIn', href: settings.socials?.linkedin },
  ].filter((item) => item.href)

  return (
    <footer className="mt-12 border-t border-line bg-gradient-to-b from-surface to-white">
      {/* CTA banner */}
      <div className="page-container -mt-8 mb-8">
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-gradient-to-r from-brand-dark via-brand to-brand-dark bg-[length:200%_200%] px-6 py-8 text-center text-white shadow-[0_8px_32px_rgba(22,163,74,0.25)] md:flex-row md:justify-between md:text-left animate-gradientShift">
          <div>
            <h3 className="text-[20px] font-bold leading-tight md:text-[24px]">
              Ready to build your solar system?
            </h3>
            <p className="mt-1.5 text-[14px] text-white/85">
              Browse verified components with real stock levels and transparent pricing.
            </p>
          </div>
          <Link
            to="/shop"
            className="group inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-3 text-[14px] font-bold text-brand-dark transition-all hover:shadow-lg active:scale-[0.97]"
          >
            Start shopping
            <ArrowRight size={16} weight="bold" className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      <div className="page-container grid gap-8 pb-10 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.3fr]">
        <div>
          <Logo />
          <p className="mt-3.5 max-w-xs text-[14px] leading-relaxed text-body">{settings.about_short}</p>

          <div className="mt-4 flex items-center gap-2 text-[12px] font-medium text-success">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-soft">
              <ShieldCheck size={13} weight="fill" />
            </span>
            Verified Paystack &amp; Monnify payments
          </div>

          {socials.length > 0 && (
            <div className="mt-5 flex items-center gap-2.5">
              {socials.map(({ key, icon: Icon, label, href }) => (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-white text-body transition-all duration-200 hover:-translate-y-0.5 hover:border-brand hover:text-white hover:bg-brand hover:shadow-[0_4px_12px_rgba(22,163,74,0.25)]"
                >
                  <Icon size={17} />
                </a>
              ))}
            </div>
          )}
        </div>

        <FooterColumn title="Shop">
          <FooterLink to="/shop">All products</FooterLink>
          <FooterLink to="/category/solar-panels">Solar panels</FooterLink>
          <FooterLink to="/category/solar-inverters">Solar inverters</FooterLink>
          <FooterLink to="/category/solar-batteries">Solar batteries</FooterLink>
          <FooterLink to="/shop?offer=true">Special offers</FooterLink>
        </FooterColumn>

        <FooterColumn title="Company">
          <FooterLink to="/about">About us</FooterLink>
          <FooterLink to="/services">Services</FooterLink>
          <FooterLink to="/contact">Contact us</FooterLink>
          <FooterLink to="/account/orders">Track an order</FooterLink>
          {isAdmin && <FooterLink to="/admin">Admin dashboard</FooterLink>}
        </FooterColumn>

        <FooterColumn title="Support">
          <li className="flex items-start gap-2.5 text-[13px] text-body">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-mint text-brand">
              <MapPin size={13} weight="fill" />
            </span>
            <span>{settings.address}</span>
          </li>
          <li>
            <a
              href={`tel:${settings.phone}`}
              className="flex items-start gap-2.5 text-[13px] text-body transition-colors hover:text-brand-dark"
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-mint text-brand">
                <Phone size={13} weight="fill" />
              </span>
              <span className="tnum">{settings.phone}</span>
            </a>
          </li>
          <li>
            <a
              href={`mailto:${settings.email}`}
              className="flex items-start gap-2.5 text-[13px] text-body transition-colors hover:text-brand-dark"
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-mint text-brand">
                <EnvelopeSimple size={13} weight="fill" />
              </span>
              <span className="break-all">{settings.email}</span>
            </a>
          </li>
          <li className="mt-1 flex items-center gap-2 text-[12px] text-muted">
            <Sun size={13} className="text-brand" />
            {settings.support_hours}
          </li>
        </FooterColumn>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-line">
        <div className="page-container flex flex-col items-start justify-between gap-3 py-4 text-[12px] text-muted md:flex-row md:items-center">
          <p>
            © {new Date().getFullYear()} {settings.company_name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="font-medium">Prices in Nigerian Naira (₦)</span>
            <Link to="/about" className="transition-colors hover:text-brand-dark">
              Company information
            </Link>
            <Link to="/contact" className="transition-colors hover:text-brand-dark">
              Delivery &amp; collection
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({ title, children }) {
  return (
    <div>
      <h3 className="mb-4 text-[13px] font-bold uppercase tracking-[0.08em] text-ink">{title}</h3>
      <ul className="space-y-2.5">{children}</ul>
    </div>
  )
}

function FooterLink({ to, children }) {
  return (
    <li>
      <Link
        to={to}
        className="group inline-flex items-center gap-1 text-[13px] text-body transition-all duration-150 hover:text-brand-dark"
      >
        <span className="inline-block transition-transform duration-150 group-hover:translate-x-0.5">
          {children}
        </span>
      </Link>
    </li>
  )
}