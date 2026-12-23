import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  CaretDown,
  SignOut,
  SquaresFour,
  Truck,
  UserCircle,
} from '@phosphor-icons/react'
import { useAuth } from '../../context/AuthContext'
import { useSettings } from '../../context/SettingsContext'
import { api } from '../../data'
import { cn, initials } from '../../lib/utils'
import { Button } from '../ui/Button'

const PRIMARY_NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/services', label: 'Services' },
  { to: '/technical-guidance', label: 'Technical Guidance' },
  { to: '/contact', label: 'Contact' },
]

/** The company logo picture, always shown whole. */
export function LogoMark({ size = 48, className }) {
  return (
    <img
      src="/logo.jpeg"
      alt=""
      width={size}
      height={size}
      decoding="async"
      className={cn('shrink-0 rounded-md object-contain', className)}
      style={{ width: size, height: size }}
    />
  )
}

export function Logo({ size = 'md', className, tone = 'dark', to = '/', ariaLabel }) {
  const sizes = {
    sm: { mark: 48, word: 'text-[18px]', gap: 'gap-2.5' },
    md: { mark: 56, word: 'text-[21px]', gap: 'gap-3' },
    lg: { mark: 88, word: 'text-[28px]', gap: 'gap-4' },
  }
  const chosen = sizes[size] ?? sizes.md
  const light = tone === 'light'
  const { settings } = useSettings()
  const rcNumber = String(settings.rc_number ?? '').trim()
  return (
    <Link
      to={to}
      className={cn('inline-flex items-center rounded-md', chosen.gap, className)}
      aria-label={ariaLabel ?? 'Elumaka Zero Emissions Ltd. home'}
    >
      <LogoMark size={chosen.mark} />
      <span className="min-w-0">
        <span
          className={cn(
            'block font-display font-extrabold tracking-[-0.02em]',
            chosen.word,
            light ? 'text-white' : 'text-brand-dark',
            'leading-none',
          )}
        >
          Elumaka
        </span>
        <span
          className={cn(
            'mt-1 block whitespace-nowrap text-micro font-medium leading-tight',
            light ? 'text-white/80' : 'text-body',
          )}
        >
          Zero Emissions Ltd.
          {rcNumber && <span className="block tnum">RC {rcNumber}</span>}
        </span>
      </span>
    </Link>
  )
}

export function Header({ variant = 'store' }) {
  const { isAuthenticated, profile, isAdmin, signOut } = useAuth()
  const [accountOpen, setAccountOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const accountRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()
  const accountMode = variant === 'account'

  useEffect(() => {
    setAccountOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    if (!isAuthenticated) {
      setUnread(0)
      return undefined
    }
    let active = true
    const load = () => {
      api.notifications
        .unreadCount()
        .then((value) => {
          if (active) setUnread(value)
        })
        .catch(() => {})
    }
    load()
    const unsubscribe = api.realtime.subscribe(profile?.id, load)
    const timer = setInterval(load, 60000)
    return () => {
      active = false
      unsubscribe?.()
      clearInterval(timer)
    }
  }, [isAuthenticated, profile?.id])

  useEffect(() => {
    const onClick = (event) => {
      if (!accountRef.current?.contains(event.target)) setAccountOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const navLinkClass = ({ isActive }) =>
    cn(
      'inline-flex h-10 items-center rounded-btn px-3 text-[15px] font-medium transition-colors',
      isActive ? 'bg-mint font-semibold text-brand-dark' : 'text-body hover:bg-surface hover:text-ink',
    )

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="page-container">
        <div className="flex h-[72px] items-center gap-3 lg:h-20 lg:gap-6">
          <Logo
            to={accountMode ? '/account' : '/'}
            ariaLabel={accountMode ? 'Elumaka account dashboard' : 'Elumaka Zero Emissions Ltd. home'}
            className="shrink-0"
          />

          {/* Desktop primary nav — account pages use the sidebar instead */}
          {!accountMode && (
            <nav
              className="hidden flex-1 items-center justify-center gap-1 lg:flex"
              aria-label="Primary"
            >
              {PRIMARY_NAV.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                  {item.label}
                </NavLink>
              ))}
            </nav>
          )}

          {/* Right cluster */}
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
            {isAuthenticated && (
              <Link
                to="/account/notifications"
                className="relative flex h-11 w-11 items-center justify-center rounded-btn text-ink transition-colors hover:bg-surface"
                aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
              >
                <Bell size={20} />
                {unread > 0 && (
                  <span
                    key={unread}
                    className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white tnum"
                  >
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>
            )}

            {/* Desktop account / auth */}
            <div ref={accountRef} className="relative hidden lg:block">
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => setAccountOpen((open) => !open)}
                    aria-expanded={accountOpen}
                    aria-haspopup="menu"
                    className="flex h-11 items-center gap-2 rounded-btn border border-line-strong bg-white py-1 pl-1.5 pr-3 text-left text-ink hover:border-ink"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint text-micro font-bold text-brand-dark">
                      {initials(profile?.full_name) || <UserCircle size={18} />}
                    </span>
                    <span className="max-w-[92px] truncate text-small font-semibold">
                      {profile?.full_name?.split(' ')[0] || 'Account'}
                    </span>
                    <CaretDown
                      size={12}
                      className={cn('transition-transform duration-200', accountOpen && 'rotate-180')}
                      aria-hidden="true"
                    />
                  </button>

                  {accountOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-[calc(100%+10px)] w-64 overflow-hidden rounded-card border border-line bg-white py-1.5 text-ink shadow-dropdown animate-scale-in"
                    >
                      <div className="border-b border-line px-4 py-3">
                        <p className="truncate text-small font-semibold text-ink">{profile?.full_name}</p>
                        <p className="truncate text-caption text-muted">{profile?.email}</p>
                      </div>
                      <div className="py-1">
                        <MenuLink to="/account" icon={UserCircle} label="Dashboard" />
                        <MenuLink to="/account/orders" icon={Truck} label="My orders" />
                        <MenuLink to="/account/notifications" icon={Bell} label="Notifications" />
                        {isAdmin && <MenuLink to="/admin" icon={SquaresFour} label="Admin dashboard" />}
                      </div>
                      <div className="border-t border-line py-1">
                        <button
                          type="button"
                          onClick={handleSignOut}
                          role="menuitem"
                          className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-small text-danger transition-colors hover:bg-danger-soft/60"
                        >
                          <SignOut size={17} /> Sign out
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <Button to="/login" variant="ghost">
                    Sign in
                  </Button>
                  <Button to="/contact">Request a quote</Button>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </header>
  )
}

function MenuLink({ to, icon: Icon, label }) {
  return (
    <Link
      to={to}
      role="menuitem"
      className="flex items-center gap-2.5 px-4 py-2.5 text-small text-body transition-colors hover:bg-mint hover:text-ink"
    >
      <Icon size={17} /> {label}
    </Link>
  )
}
