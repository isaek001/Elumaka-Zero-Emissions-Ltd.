import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  Buildings,
  House,
  Info,
  Phone,
  ShoppingCart,
  Storefront,
  UserCircle,
  Wrench,
  X,
} from '@phosphor-icons/react'
import { Header } from './Header'
import { Footer, FooterBottomBar } from './Footer'
import { IS_LOCAL } from '../../data'
import { useCart } from '../../context/CartContext'
import { useAuth } from '../../context/AuthContext'
import { cn } from '../../lib/utils'

export function MobileTabBar() {
  const location = useLocation()
  const { count } = useCart()
  const { isAuthenticated } = useAuth()
  const path = location.pathname
  const tabs = [
    { to: '/', label: 'Home', icon: House, active: path === '/' },
    { to: '/about', label: 'About', icon: Buildings, active: path.startsWith('/about') },
    {
      to: '/shop',
      label: 'Products',
      icon: Storefront,
      active: path.startsWith('/shop') || path.startsWith('/category') || path.startsWith('/product'),
    },
    { to: '/services', label: 'Services', icon: Wrench, active: path.startsWith('/services') },
    { to: '/contact', label: 'Contact', icon: Phone, active: path.startsWith('/contact') },
    {
      to: '/cart',
      label: 'Cart',
      icon: ShoppingCart,
      active: path.startsWith('/cart') || path.startsWith('/checkout'),
      badge: count,
    },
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
        {tabs.map(({ to, label, icon: Icon, active, badge }) => (
          <Link
            key={label}
            to={to}
            className={cn('app-tab', active && 'is-active')}
            aria-current={active ? 'page' : undefined}
          >
            <span className="relative">
              <Icon size={21} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
              {badge > 0 && (
                <span
                  key={badge}
                  className="badge-pop absolute -right-2.5 -top-1.5 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-brand px-1 text-[9.5px] font-bold leading-none text-cream tnum"
                >
                  {badge > 99 ? '99+' : badge}
                </span>
              )}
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
  const [showNotice, setShowNotice] = useState(() => {
    try {
      return sessionStorage.getItem('elumaka.devNoticeDismissed') !== '1'
    } catch {
      return true
    }
  })

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  const dismissNotice = () => {
    setShowNotice(false)
    try {
      sessionStorage.setItem('elumaka.devNoticeDismissed', '1')
    } catch {
      /* sessionStorage unavailable: the notice simply returns on reload */
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      {IS_LOCAL && showNotice && (
        <div className="border-b border-night-line bg-night text-cream/85" role="status">
          <div className="page-container flex items-center justify-center gap-2 py-2 text-center text-[11.5px] leading-snug">
            <Info size={14} weight="fill" className="hidden shrink-0 text-gold sm:block" aria-hidden="true" />
            <span>
              Demo mode: data is saved in this browser only.
              <span className="hidden md:inline"> Connect Supabase to go live.</span>
            </span>
            <button
              type="button"
              onClick={dismissNotice}
              aria-label="Dismiss demo notice"
              className="ml-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-btn text-cream/70 transition-colors hover:bg-cream/10 hover:text-cream"
            >
              <X size={13} weight="bold" />
            </button>
          </div>
        </div>
      )}
      <Header />
      <main className="flex-1 page-enter" key={location.pathname}>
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
