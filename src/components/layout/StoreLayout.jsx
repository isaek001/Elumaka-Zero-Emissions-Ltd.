import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  BookOpen,
  Buildings,
  House,
  Info,
  Phone,
  UserCircle,
  Wrench,
  X,
} from '@phosphor-icons/react'
import { Header } from './Header'
import { Footer, FooterBottomBar } from './Footer'
import { IS_LOCAL } from '../../data'
import { useScrollReveal } from '../../hooks/useMotion'
import { useAuth } from '../../context/AuthContext'
import { cn } from '../../lib/utils'

export function MobileTabBar() {
  const location = useLocation()
  const { isAuthenticated } = useAuth()
  const path = location.pathname
  const tabs = [
    { to: '/', label: 'Home', icon: House, active: path === '/' },
    { to: '/about', label: 'About', icon: Buildings, active: path.startsWith('/about') },
    { to: '/services', label: 'Services', icon: Wrench, active: path.startsWith('/services') },
    {
      to: '/technical-guidance',
      label: 'Guidance',
      icon: BookOpen,
      active: path.startsWith('/technical-guidance'),
    },
    { to: '/contact', label: 'Contact', icon: Phone, active: path.startsWith('/contact') },
    {
      to: isAuthenticated ? '/account' : '/login',
      label: isAuthenticated ? 'Account' : 'Sign in',
      icon: UserCircle,
      active:
        path.startsWith('/account') ||
        path.startsWith('/admin') ||
        path.startsWith('/login') ||
        path.startsWith('/register'),
    },
  ]

  return (
    <nav className="app-tabbar lg:hidden" aria-label="Mobile app navigation">
      <div className="mx-auto flex max-w-lg items-stretch px-0.5">
        {tabs.map(({ to, label, icon: Icon, active }) => (
          <Link
            key={label}
            to={to}
            className={cn('app-tab', active && 'is-active')}
            aria-current={active ? 'page' : undefined}
          >
            <span className="relative">
              <Icon size={21} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
            </span>
            <span className="max-w-full truncate">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}

export function StoreLayout() {
  const location = useLocation()
  const pageRef = useRef(null)
  useScrollReveal(pageRef)
  const [showNotice, setShowNotice] = useState(() => {
    try {
      return sessionStorage.getItem('elumaka.devNoticeDismissed') !== '1'
    } catch {
      return true
    }
  })

  useEffect(() => {
    const target = location.hash && document.getElementById(location.hash.slice(1))
    if (target) target.scrollIntoView({ behavior: 'instant' })
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname, location.hash])

  const dismissNotice = () => {
    setShowNotice(false)
    try {
      sessionStorage.setItem('elumaka.devNoticeDismissed', '1')
    } catch {
      /* sessionStorage unavailable: the notice simply returns on reload */
    }
  }

  return (
    <div ref={pageRef} className="flex min-h-screen flex-col bg-white">
      {IS_LOCAL && showNotice && (
        <div className="border-b border-night-line bg-night text-white/85" role="status">
          <div className="page-container flex items-center justify-center gap-2 py-2 text-center text-micro leading-snug">
            <Info size={14} weight="fill" className="hidden shrink-0 text-gold sm:block" aria-hidden="true" />
            <span>
              Demo mode: data is saved in this browser only.
              <span className="hidden md:inline"> Connect Supabase to go live.</span>
            </span>
            <button
              type="button"
              onClick={dismissNotice}
              aria-label="Dismiss demo notice"
              className="ml-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-btn text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X size={13} weight="bold" />
            </button>
          </div>
        </div>
      )}
      <Header />
      <main className="page-enter flex-1" key={location.pathname}>
        <Outlet />
      </main>
      {location.pathname.startsWith('/contact') ? (
        <footer>
          <FooterBottomBar />
        </footer>
      ) : (
        <Footer />
      )}
      <MobileTabBar />
    </div>
  )
}
