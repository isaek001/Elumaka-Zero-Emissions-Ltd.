import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  CaretDown,
  Heart,
  MagnifyingGlass,
  ShoppingCart,
  SignOut,
  SquaresFour,
  Storefront,
  Truck,
  UserCircle,
  X,
} from '@phosphor-icons/react'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import { api } from '../../data'
import { cn, initials } from '../../lib/utils'
import { SearchBar } from '../commerce/SearchBar'

const PRIMARY_NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/shop', label: 'Shop' },
  { to: '/services', label: 'Services' },
  { to: '/contact', label: 'Contact' },
]

const ACCOUNT_NAV = [
  { to: '/account', label: 'Dashboard', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/account/orders', label: 'Orders' },
  { to: '/account/wishlist', label: 'Wishlist' },
  { to: '/account/support', label: 'Support' },
]

export function LogoMark({ size = 38, className }) {
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-night ring-1 ring-brand-deep/10',
        'shadow-[0_6px_18px_rgba(15,40,31,0.18)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 group-hover:-rotate-2',
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img
        src="/logo.png"
        alt=""
        width={size}
        height={size}
        loading="eager"
        decoding="async"
        className="h-full w-full scale-[1.02] object-cover object-center"
      />
    </span>
  )
}

export function Logo({ size = 'md', className, showTagline = false, tone = 'dark', to = '/', ariaLabel }) {
  const sizes = {
    sm: { mark: 30, word: 'text-[16px]', tag: 'text-[7px]', gap: 'gap-2' },
    md: { mark: 38, word: 'text-[21px]', tag: 'text-[7.5px]', gap: 'gap-2.5' },
    lg: { mark: 48, word: 'text-[27px]', tag: 'text-[8.5px]', gap: 'gap-3' },
  }
  const chosen = sizes[size] ?? sizes.md
  const light = tone === 'light'
  return (
    <Link
      to={to}
      className={cn('group inline-flex items-center', chosen.gap, className)}
      aria-label={ariaLabel ?? 'Elumaka Zero Emissions Ltd. home'}
    >
      <LogoMark size={chosen.mark} />
      <span className="min-w-0">
        <span
          className={cn(
            'block font-display font-bold leading-none tracking-[-0.045em]',
            chosen.word,
            light ? 'text-cream' : 'text-ink',
          )}
        >
          Elumaka
        </span>
        <span
          className={cn(
            'mt-1 block whitespace-nowrap font-semibold uppercase leading-none tracking-[0.22em]',
            chosen.tag,
            light ? 'text-cream/60' : 'text-muted',
          )}
        >
          Zero Emissions Ltd.
        </span>
        {showTagline && (
          <span className={cn('mt-1.5 block text-[11px]', light ? 'text-cream/70' : 'text-body')}>
            Solar energy you can plan around
          </span>
        )}
      </span>
    </Link>
  )
}

export function Header({ variant = 'store' }) {
  const { count } = useCart()
  const { ids } = useWishlist()
  const { isAuthenticated, profile, isAdmin, signOut } = useAuth()
  const [searchOpen, setSearchOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const accountRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()

  const isHome = variant === 'store' && location.pathname === '/'
  const navItems = variant === 'account' ? ACCOUNT_NAV : PRIMARY_NAV
  const accountMode = variant === 'account'

  useEffect(() => {
    setAccountOpen(false)
    setSearchOpen(false)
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

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const overlay = isHome && !scrolled && !searchOpen
  const clear = overlay

  const searchValue = new URLSearchParams(location.search).get('search') ?? ''

  const navLinkClass = ({ isActive }) =>
    cn(
      'relative inline-flex h-10 items-center px-1 text-[13px] font-medium tracking-[0.01em] transition-colors duration-300',
      'after:absolute after:bottom-1 after:left-0 after:h-[1.5px] after:w-full after:origin-right after:scale-x-0 after:rounded-full after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.16,1,0.3,1)] hover:after:origin-left hover:after:scale-x-100',
      clear
        ? isActive
          ? 'text-cream after:origin-left after:scale-x-100 after:bg-gold'
          : 'text-cream/75 after:bg-cream hover:text-cream'
        : isActive
          ? 'text-ink after:origin-left after:scale-x-100 after:bg-ink'
          : 'text-body after:bg-ink hover:text-ink',
    )

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-[background-color,border-color,color,box-shadow] duration-500',
        overlay
          ? 'border-b border-transparent bg-transparent'
          : 'border-b border-line bg-cream/95 shadow-[0_10px_30px_-24px_rgba(15,40,31,0.5)] backdrop-blur-md supports-[backdrop-filter]:bg-cream/85',
      )}
    >
      <div className="page-container">
        {/* Top bar */}
        <div className="flex h-14 items-center gap-3 lg:h-[76px] lg:gap-6">
          <Logo
            to={accountMode ? '/account' : '/'}
            ariaLabel={accountMode ? 'Elumaka account dashboard' : 'Elumaka Zero Emissions Ltd. home'}
            tone={clear ? 'light' : 'dark'}
            className="shrink-0"
          />

          {/* Desktop primary nav */}
          <nav
            className="ml-6 hidden flex-1 items-center gap-7 lg:flex xl:ml-10 xl:gap-9"
            aria-label={accountMode ? 'Account' : 'Primary'}
          >
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Desktop search */}
          <div className="ml-auto hidden w-56 shrink-0 xl:block 2xl:w-64">
            <SearchBar initialValue={searchValue} tone={clear ? 'light' : 'dark'} compact />
          </div>

          {/* Right cluster */}
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5 xl:ml-2">
            {/* Mobile search toggle */}
            <button
              type="button"
              onClick={() => setSearchOpen((open) => !open)}
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-btn transition-[color,background-color,transform] duration-200 active:scale-90 xl:hidden',
                clear ? 'text-cream hover:bg-cream/10' : 'text-ink hover:bg-mint',
              )}
              aria-label={searchOpen ? 'Close search' : 'Open search'}
              aria-expanded={searchOpen}
            >
              {searchOpen ? (
                <X key="close" size={20} className="animate-icon-pop" />
              ) : (
                <MagnifyingGlass key="open" size={20} className="animate-icon-pop" />
              )}
            </button>

            {isAuthenticated && (
              <Link
                to="/account/wishlist"
                className={cn(
                  'relative hidden h-10 w-10 items-center justify-center rounded-btn transition-[color,background-color,transform] duration-200 active:scale-90 sm:flex',
                  clear ? 'text-cream hover:bg-cream/10' : 'text-ink hover:bg-mint',
                )}
                aria-label={`Wishlist${ids.length ? `, ${ids.length} items` : ''}`}
              >
                <Heart size={20} />
                {ids.length > 0 && (
                  <span
                    key={ids.length}
                    className="badge-pop absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-none text-brand-deep tnum"
                  >
                    {ids.length}
                  </span>
                )}
              </Link>
            )}

            {isAuthenticated && (
              <Link
                to="/account/notifications"
                className={cn(
                  'relative hidden h-10 w-10 items-center justify-center rounded-btn transition-[color,background-color,transform] duration-200 active:scale-90 sm:flex',
                  clear ? 'text-cream hover:bg-cream/10' : 'text-ink hover:bg-mint',
                )}
                aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
              >
                <Bell size={20} />
                {unread > 0 && (
                  <span
                    key={unread}
                    className="badge-pop absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white tnum"
                  >
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>
            )}

            {/* Cart */}
            <Link
              to="/cart"
              className={cn(
                'relative hidden h-10 items-center gap-2 rounded-btn px-2.5 text-[13px] font-semibold transition-[color,background-color,transform] duration-200 active:scale-95 sm:flex',
                clear ? 'text-cream hover:bg-cream/10' : 'text-ink hover:bg-mint',
              )}
              aria-label={`Shopping cart${count ? `, ${count} items` : ''}`}
            >
              <span className="relative">
                <ShoppingCart size={20} />
                {count > 0 && (
                  <span
                    key={count}
                    className="badge-pop absolute -right-2 -top-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-none text-brand-deep tnum"
                  >
                    {count > 99 ? '99+' : count}
                  </span>
                )}
              </span>
              <span className="hidden lg:inline">Cart</span>
            </Link>

            {/* Desktop account / auth */}
            <div ref={accountRef} className="relative hidden lg:block">
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => setAccountOpen((open) => !open)}
                    aria-expanded={accountOpen}
                    aria-haspopup="menu"
                    className={cn(
                      'flex h-10 items-center gap-2 rounded-btn border py-1 pl-1 pr-2.5 text-left transition-[border-color,background-color,color,transform] duration-200 active:scale-[0.98]',
                      clear
                        ? 'border-cream/40 text-cream hover:border-cream hover:bg-cream/10'
                        : 'border-line bg-white text-ink hover:border-ink/50',
                    )}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-[11px] font-bold text-brand-deep">
                      {initials(profile?.full_name) || <UserCircle size={18} />}
                    </span>
                    <span className="max-w-[92px] truncate text-[12px] font-semibold">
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
                      className="absolute right-0 top-[calc(100%+10px)] w-64 overflow-hidden rounded-card border border-line bg-paper py-1.5 text-ink shadow-dropdown animate-scale-in"
                    >
                      <div className="border-b border-line px-4 py-3">
                        <p className="truncate text-small font-semibold text-ink">{profile?.full_name}</p>
                        <p className="truncate text-caption text-muted">{profile?.email}</p>
                      </div>
                      <div className="py-1">
                        <MenuLink to="/account" icon={UserCircle} label="Dashboard" />
                        <MenuLink to="/account/orders" icon={Truck} label="My orders" />
                        <MenuLink to="/account/wishlist" icon={Heart} label="Wishlist" />
                        <MenuLink to="/account/notifications" icon={Bell} label="Notifications" />
                        {isAdmin && <MenuLink to="/admin" icon={SquaresFour} label="Admin dashboard" />}
                      </div>
                      <div className="border-t border-line py-1">
                        <MenuLink to="/" icon={Storefront} label="View storefront" />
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
                  <Link
                    to="/contact"
                    className={cn(
                      'inline-flex h-10 items-center rounded-full px-5 text-[13px] font-semibold transition-colors',
                      clear
                        ? 'bg-cream text-ink hover:bg-gold'
                        : 'bg-brand text-cream hover:bg-brand-dark',
                    )}
                  >
                    Contact us
                  </Link>
                  <Link
                    to="/login"
                    className={cn(
                      'inline-flex h-10 items-center rounded-full border px-5 text-[13px] font-semibold transition-colors',
                      clear
                        ? 'border-cream/45 text-cream hover:border-cream hover:bg-cream hover:text-ink'
                        : 'border-ink/35 text-ink hover:border-ink hover:bg-ink hover:text-cream',
                    )}
                  >
                    Sign in
                  </Link>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* Mobile search panel */}
      {searchOpen && (
        <div className="border-t border-line bg-cream px-4 py-3 animate-slide-down xl:hidden">
          <SearchBar initialValue={searchValue} autoFocus />
        </div>
      )}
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

export function BackToTop({ className }) {
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className={cn(
        'flex h-9 w-9 items-center justify-center rounded-full border border-cream/30 text-cream transition-colors hover:border-gold hover:bg-gold hover:text-brand-deep',
        className,
      )}
    >
      <ArrowRight size={16} weight="bold" className="-rotate-90" />
    </button>
  )
}
