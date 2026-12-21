import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { ArrowLeft, CheckCircle, ShieldCheck, Truck } from '@phosphor-icons/react'
import { useAuth } from '../../context/AuthContext'
import { Logo } from './Header'
import { Spinner } from '../ui/States'

const HIGHLIGHTS = [
  { icon: ShieldCheck, text: 'Payments verified on our backend before orders are confirmed.' },
  { icon: Truck, text: 'Batch-level shipping with partial shipment tracking.' },
  { icon: CheckCircle, text: 'Collection records for every unit you collect.' },
]

/**
 * Split-screen authentication shell.
 * Left: editorial brand panel over dusk photography. Right: one focused task.
 * On smaller screens the brand panel collapses into a compact top bar.
 */
export function AuthLayout({ title, description, children, footer }) {
  return (
    <div className="min-h-screen bg-paper">
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        {/* Brand panel */}
        <aside className="relative hidden overflow-hidden bg-night p-10 text-cream lg:flex lg:flex-col xl:p-14">
          <img
            src="/hero-dusk.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[#0b1f17]/72" aria-hidden="true" />
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#0b1f17]/70 via-[#0b1f17]/35 to-[#0b1f17]/95"
            aria-hidden="true"
          />

          <div className="relative z-10">
            <Logo size="lg" tone="light" />
          </div>

          <div className="relative z-10 my-auto max-w-[500px] py-10">
            <p className="eyebrow-light mb-4">Elumaka Zero Emissions Ltd.</p>
            <h2 className="font-display text-[38px] font-semibold leading-[0.98] tracking-[-0.045em] text-cream xl:text-[52px]">
              Solar power you
              <br />
              can plan around.
            </h2>
            <p className="mt-5 max-w-md text-[14.5px] leading-relaxed text-cream/75">
              Browse verified panels, inverters and batteries, pay securely, and follow every unit from approval to
              collection.
            </p>

            <ul className="mt-8 space-y-3 border-t border-cream/15 pt-7">
              {HIGHLIGHTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3 text-small text-cream/85">
                  <Icon size={18} weight="fill" className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative z-10 text-caption text-cream/50">
            Reliable solar equipment and installation services across Nigeria.
          </p>
        </aside>

        {/* Form panel */}
        <div className="flex min-h-screen flex-col">
          <div className="flex items-center justify-between border-b border-line bg-paper px-5 py-3.5 lg:hidden">
            <Logo />
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-btn px-2.5 text-small font-medium text-body hover:bg-mint hover:text-ink"
            >
              <ArrowLeft size={16} /> Store
            </Link>
          </div>

          <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
            <div className="w-full max-w-[430px]">
              <div className="mb-7">
                <p className="eyebrow mb-3 inline-flex items-center gap-2.5">
                  <span className="h-px w-6 bg-brand-dark" aria-hidden="true" />
                  Account access
                </p>
                <h1 className="font-display text-[30px] font-semibold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[36px]">
                  {title}
                </h1>
                {description && <p className="mt-2.5 text-small leading-relaxed text-body">{description}</p>}
              </div>
              {children}
              {footer && <div className="mt-6 text-small text-body">{footer}</div>}
            </div>
          </main>

          <div className="border-t border-line px-5 py-4 text-center text-caption text-muted">
            <Link to="/" className="hover:text-ink">
              Return to storefront
            </Link>
            <span className="mx-2 text-line-strong">|</span>
            <Link to="/contact" className="hover:text-ink">
              Need help?
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export function RequireAuth({ children }) {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size={28} />
      </div>
    )
  }
  if (!isAuthenticated) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }
  return children ?? <Outlet />
}

export function RequireAdmin({ children }) {
  const { isAuthenticated, isAdmin, isStaff, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size={28} />
      </div>
    )
  }
  if (!isAuthenticated) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }
  if (!isAdmin) {
    if (isStaff) {
      return (
        <div className="page-container py-16 text-center">
          <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em] text-ink">
            Administrator access required
          </h1>
          <p className="mx-auto mt-2 max-w-md text-small text-body">
            This section is limited to administrators. As a collection officer you can work from the pickup and
            collection desk.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Link
              to="/admin/pickup"
              className="inline-flex h-11 items-center rounded-btn bg-brand px-5 text-small font-semibold text-cream hover:bg-brand-dark"
            >
              Open the pickup desk
            </Link>
            <Link
              to="/account"
              className="inline-flex h-11 items-center rounded-btn border border-line bg-white px-5 text-small font-semibold text-ink hover:border-ink"
            >
              Return to my account
            </Link>
          </div>
        </div>
      )
    }
    return (
      <div className="page-container py-16 text-center">
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em] text-ink">
          Administrator access required
        </h1>
        <p className="mx-auto mt-2 max-w-md text-small text-body">
          Your account does not have permission to view the administration area. If you believe this is an error,
          contact the platform administrator.
        </p>
        <Link
          to="/account"
          className="mt-5 inline-flex h-11 items-center rounded-btn bg-brand px-5 text-small font-semibold text-cream hover:bg-brand-dark"
        >
          Return to my account
        </Link>
      </div>
    )
  }
  return children ?? <Outlet />
}

export function RequireStaff({ children }) {
  const { isAuthenticated, isStaff, loading } = useAuth()
  const location = useLocation()
  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size={28} />
      </div>
    )
  }
  if (!isAuthenticated) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }
  if (!isStaff) {
    return (
      <div className="page-container py-16 text-center">
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em] text-ink">
          Authorised staff access required
        </h1>
        <p className="mx-auto mt-2 max-w-md text-small text-body">
          Collection operations are limited to administrators and collection officers.
        </p>
        <Link
          to="/account"
          className="mt-5 inline-flex h-11 items-center rounded-btn bg-brand px-5 text-small font-semibold text-cream hover:bg-brand-dark"
        >
          Return to my account
        </Link>
      </div>
    )
  }
  return children ?? <Outlet />
}
