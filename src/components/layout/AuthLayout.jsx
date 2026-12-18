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
 * Left: brand story on a calm mint surface. Right: one focused task.
 * On smaller screens the brand panel collapses into a compact top bar.
 */
export function AuthLayout({ title, description, children, footer }) {
  return (
    <div className="min-h-screen bg-white">
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Brand panel */}
        <aside className="relative hidden overflow-hidden border-r border-brand/10 bg-gradient-to-br from-mint via-mint to-soft/60 p-10 lg:flex lg:flex-col xl:p-12">
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-fresh/20 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative z-10">
            <Logo size="lg" showTagline />
          </div>

          <div className="relative z-10 my-auto max-w-[470px] py-8">
            <p className="eyebrow mb-2">Elumaka Zero Emissions Ltd.</p>
            <h2 className="text-[32px] font-bold leading-[1.12] tracking-[-0.025em] text-brand-deep xl:text-[38px]">
              Solar power you can plan around.
            </h2>
            <p className="mt-3 text-md leading-relaxed text-body">
              Shop verified panels, inverters and batteries, pay securely, and follow every unit from approval to
              collection.
            </p>

            <div className="mt-6 overflow-hidden rounded-panel border border-white bg-white p-1.5 shadow-card">
              <img
                src="/hero-solar.jpg"
                alt="Aerial view of a utility-scale solar power plant"
                className="aspect-[16/9] w-full rounded-[10px] object-cover"
                width="1280"
                height="720"
              />
            </div>

            <ul className="mt-6 space-y-2.5">
              {HIGHLIGHTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-2.5 text-small text-brand-deep">
                  <Icon size={18} weight="fill" className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative z-10 text-caption text-body">
            Reliable solar equipment and installation services across Nigeria.
          </p>
        </aside>

        {/* Form panel */}
        <div className="flex min-h-screen flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5 lg:hidden">
            <Logo />
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-btn px-2.5 text-small font-medium text-body hover:bg-surface hover:text-brand-dark"
            >
              <ArrowLeft size={16} /> Store
            </Link>
          </div>

          <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 lg:px-12">
            <div className="w-full max-w-[430px]">
              <div className="mb-6">
                <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[28px]">
                  {title}
                </h1>
                {description && <p className="mt-1.5 text-small leading-relaxed text-body">{description}</p>}
              </div>
              {children}
              {footer && <div className="mt-6 text-small text-body">{footer}</div>}
            </div>
          </main>

          <div className="border-t border-line px-5 py-4 text-center text-caption text-muted">
            <Link to="/" className="hover:text-brand-dark">
              Return to storefront
            </Link>
            <span className="mx-2 text-line-strong">|</span>
            <Link to="/contact" className="hover:text-brand-dark">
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
          <h1 className="text-[24px] font-bold text-ink">Administrator access required</h1>
          <p className="mx-auto mt-2 max-w-md text-small text-body">
            This section is limited to administrators. As a collection officer you can work from the pickup and
            collection desk.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Link
              to="/admin/pickup"
              className="inline-flex h-11 items-center rounded-btn bg-brand px-4 text-small font-semibold text-white hover:bg-brand-dark"
            >
              Open the pickup desk
            </Link>
            <Link
              to="/account"
              className="inline-flex h-11 items-center rounded-btn border border-line bg-white px-4 text-small font-semibold text-brand-dark hover:border-brand"
            >
              Return to my account
            </Link>
          </div>
        </div>
      )
    }
    return (
      <div className="page-container py-16 text-center">
        <h1 className="text-[24px] font-bold text-ink">Administrator access required</h1>
        <p className="mx-auto mt-2 max-w-md text-small text-body">
          Your account does not have permission to view the administration area. If you believe this is an error,
          contact the platform administrator.
        </p>
        <Link
          to="/account"
          className="mt-5 inline-flex h-11 items-center rounded-btn bg-brand px-4 text-small font-semibold text-white hover:bg-brand-dark"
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
        <h1 className="text-[24px] font-bold text-ink">Authorised staff access required</h1>
        <p className="mx-auto mt-2 max-w-md text-small text-body">
          Collection operations are limited to administrators and collection officers.
        </p>
        <Link
          to="/account"
          className="mt-5 inline-flex h-11 items-center rounded-btn bg-brand px-4 text-small font-semibold text-white hover:bg-brand-dark"
        >
          Return to my account
        </Link>
      </div>
    )
  }
  return children ?? <Outlet />
}
