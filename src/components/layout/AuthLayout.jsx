import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { ArrowLeft } from '@phosphor-icons/react'
import { useAuth } from '../../context/AuthContext'
import { Logo } from './Header'
import { Spinner } from '../ui/States'

/**
 * Split-screen authentication shell.
 * Left: the company logo picture. Right: one focused task.
 * On smaller screens the brand panel collapses into a compact top bar.
 */
export function AuthLayout({ title, description, children, footer }) {
  return (
    <div className="min-h-screen bg-paper">
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        {/* Brand panel */}
        <aside className="sticky top-0 hidden h-screen flex-col overflow-hidden bg-night text-white lg:flex">
          <Link to="/" aria-label="Elumaka Zero Emissions Ltd. home" className="block min-h-0 flex-1 overflow-hidden">
            <img src="/logo.jpeg" alt="" className="auth-picture h-full w-full object-cover object-[45%_50%]" />
          </Link>
          <div className="stagger px-10 py-9 xl:px-14">
            <h2 className="font-display text-[32px] font-extrabold leading-[1.1] tracking-[-0.02em] text-white xl:text-[40px]">
              Solar power systems you can rely on
            </h2>
            <p className="mt-3 max-w-md text-md leading-relaxed text-white/85">
              Sign in to follow your orders, payments and deliveries.
            </p>
          </div>
        </aside>

        {/* Form panel */}
        <div className="flex min-h-screen flex-col">
          <div className="flex items-center justify-between border-b border-line bg-white px-5 py-3 lg:hidden">
            <Logo />
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-btn px-2.5 text-small font-medium text-body hover:bg-mint hover:text-ink"
            >
              <ArrowLeft size={16} /> Website
            </Link>
          </div>

          <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
            <div className="stagger w-full max-w-[430px]">
              <div className="mb-7">
                <h1 className="font-display text-[32px] font-extrabold leading-[1.1] tracking-[-0.02em] text-ink sm:text-[40px]">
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
              Back to website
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
  const { isAuthenticated, isAdmin, loading } = useAuth()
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
    return (
      <div className="page-container py-16 text-center">
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.02em] text-ink">
          Administrator access required
        </h1>
        <p className="mx-auto mt-2 max-w-md text-small text-body">
          Your account does not have permission to view the administration area. If you believe this is an error,
          contact the platform administrator.
        </p>
        <Link
          to="/account"
          className="mt-5 inline-flex h-11 items-center rounded-btn bg-brand px-5 text-small font-semibold text-white hover:bg-brand-dark"
        >
          Return to my account
        </Link>
      </div>
    )
  }
  return children ?? <Outlet />
}
