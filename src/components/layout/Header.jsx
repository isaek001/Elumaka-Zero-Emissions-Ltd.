import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  CaretDown,
  EnvelopeSimple,
  Heart,
  List,
  MagnifyingGlass,
  Phone,
  ShieldCheck,
  ShoppingCart,
  SignOut,
  SquaresFour,
  Storefront,
  Sun,
  Truck,
  UserCircle,
  Wrench,
  X,
} from '@phosphor-icons/react'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useSettings } from '../../context/SettingsContext'
import { useWishlist } from '../../context/WishlistContext'
import { api } from '../../data'
import { cn, initials } from '../../lib/utils'
import { SearchBar } from '../commerce/SearchBar'
import { Drawer } from '../ui/Modal'

const PRIMARY_NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/shop', label: 'Shop' },
  { to: '/services', label: 'Services' },
  { to: '/contact', label: 'Contact' },
]

export function LogoMark({ size = 34 }) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{
        width: size,
        height: size,
        clipPath: 'polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)',
        background: 'linear-gradient(150deg, #f1d8b2 0%, #d9b98a 55%, #c09a63 100%)',
      }}
      aria-hidden="true"
    >
      <Sun size={Math.round(size * 0.56)} weight="fill" className="text-brand-deep" />
    </span>
  )
}

export function Logo({ size = 'md', className, showTagline = false, tone = 'dark' }) {
  const sizes = {
    sm: { mark: 26, word: 'text-[17px]', tag: 'text-[7px]', gap: 'gap-2' },
    md: { mark: 34, word: 'text-[22px]', tag: 'text-[8px]', gap: 'gap-2.5' },
    lg: { mark: 42, word: 'text-[27px]', tag: 'text-[9px]', gap: 'gap-3' },
  }
  const chosen = sizes[size] ?? sizes.md
  const light = tone === 'light'
  return (
    <Link
      to="/"
      className={cn('group inline-flex items-center', chosen.gap, className)}
      aria-label="Elumaka Zero Emissions Ltd. home"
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

export function Header() {
  const { settings } = useSettings()
  const { count } = useCart()
  const { ids } = useWishlist()
  const { isAuthenticated, profile, isAdmin, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [categories, setCategories] = useState([])
  const [unread, setUnread] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const accountRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()

  const isHome = location.pathname === '/'

  useEffect(() => {
    api.catalog.listCategories().then(setCategories).catch(() => setCategories([]))
  }, [])

  useEffect(() => {
    setMenuOpen(false)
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

  const overlay = isHome && !scrolled && !searchOpen && !menuOpen
  const clear = overlay

  const navCategories = categories.slice(0, 6)
  const searchValue = new URLSearchParams(location.search).get('search') ?? ''

  const navLinkClass = ({ isActive }) =>
    cn(
      'relative inline-flex h-10 items-center px-1 text-[13px] font-medium tracking-[0.01em] transition-colors duration-200',
      'after:absolute after:bottom-1 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:transition-transform after:duration-300 hover:after:scale-x-100',
      clear
        ? isActive
          ? 'text-cream after:scale-x-100 after:bg-gold'
          : 'text-cream/75 after:bg-cream hover:text-cream'
        : isActive
          ? 'text-ink after:scale-x-100 after:bg-ink'
          : 'text-body after:bg-ink hover:text-ink',
    )

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-[background-color,border-color,color] duration-300',
        overlay
          ? 'border-b border-transparent bg-transparent'
          : 'border-b border-line bg-cream/95 backdrop-blur-md supports-[backdrop-filter]:bg-cream/85',
      )}
    >
      <div className="page-container">
        {/* Top bar */}
        <div className="flex h-14 items-center gap-3 lg:h-[76px] lg:gap-6">
          {/* Mobile menu */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className={cn(
              '-ml-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-btn transition-colors lg:hidden',
              clear ? 'text-cream hover:bg-cream/10' : 'text-ink hover:bg-mint',
            )}
            aria-label="Open menu"
          >
            <List size={22} />
          </button>

          <Logo tone={clear ? 'light' : 'dark'} className="shrink-0" />

          {/* Desktop primary nav */}
          <nav className="ml-6 hidden flex-1 items-center gap-7 lg:flex xl:ml-10 xl:gap-9" aria-label="Primary">
            {PRIMARY_NAV.map((item) => (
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
                'flex h-10 w-10 items-center justify-center rounded-btn transition-colors xl:hidden',
                clear ? 'text-cream hover:bg-cream/10' : 'text-ink hover:bg-mint',
              )}
              aria-label={searchOpen ? 'Close search' : 'Open search'}
              aria-expanded={searchOpen}
            >
              {searchOpen ? <X size={20} /> : <MagnifyingGlass size={20} />}
            </button>

            {isAuthenticated && (
              <Link
                to="/account/wishlist"
                className={cn(
                  'relative hidden h-10 w-10 items-center justify-center rounded-btn transition-colors sm:flex',
                  clear ? 'text-cream hover:bg-cream/10' : 'text-ink hover:bg-mint',
                )}
                aria-label={`Wishlist${ids.length ? `, ${ids.length} items` : ''}`}
              >
                <Heart size={20} />
                {ids.length > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-none text-brand-deep tnum">
                    {ids.length}
                  </span>
                )}
              </Link>
            )}

            {isAuthenticated && (
              <Link
                to="/account/notifications"
                className={cn(
                  'relative hidden h-10 w-10 items-center justify-center rounded-btn transition-colors sm:flex',
                  clear ? 'text-cream hover:bg-cream/10' : 'text-ink hover:bg-mint',
                )}
                aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
              >
                <Bell size={20} />
                {unread > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white tnum">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>
            )}

            {/* Cart */}
            <Link
              to="/cart"
              className={cn(
                'relative hidden h-10 items-center gap-2 rounded-btn px-2.5 text-[13px] font-semibold transition-colors sm:flex',
                clear ? 'text-cream hover:bg-cream/10' : 'text-ink hover:bg-mint',
              )}
              aria-label={`Shopping cart${count ? `, ${count} items` : ''}`}
            >
              <span className="relative">
                <ShoppingCart size={20} />
                {count > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-none text-brand-deep tnum">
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
                      'flex h-10 items-center gap-2 rounded-btn border py-1 pl-1 pr-2.5 text-left transition-colors',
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
                        <MenuLink to="/account" icon={UserCircle} label="My account" />
                        <MenuLink to="/account/orders" icon={Truck} label="My orders" />
                        <MenuLink to="/account/wishlist" icon={Heart} label="Wishlist" />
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
                    to={`/login?next=${encodeURIComponent(location.pathname)}`}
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

            {/* Mobile cart quick link */}
            <Link
              to="/cart"
              className={cn(
                'relative flex h-10 w-10 items-center justify-center rounded-btn transition-colors sm:hidden',
                clear ? 'text-cream hover:bg-cream/10' : 'text-ink hover:bg-mint',
              )}
              aria-label={`Shopping cart${count ? `, ${count} items` : ''}`}
            >
              <ShoppingCart size={21} />
              {count > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-none text-brand-deep tnum">
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile search panel */}
      {searchOpen && (
        <div className="border-t border-line bg-cream px-4 py-3 animate-slide-down xl:hidden">
          <SearchBar initialValue={searchValue} autoFocus />
        </div>
      )}

      {/* Mobile navigation drawer */}
      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} title="Menu" side="left" width="max-w-[330px]">
        <nav className="space-y-1" aria-label="Mobile navigation">
          {isAuthenticated ? (
            <div className="mb-4 flex items-center gap-3 border border-line bg-paper px-3.5 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold text-[12px] font-bold text-brand-deep">
                {initials(profile?.full_name) || <UserCircle size={18} />}
              </span>
              <div className="min-w-0">
                <p className="truncate text-small font-semibold text-ink">{profile?.full_name}</p>
                <p className="truncate text-caption text-muted">{profile?.email}</p>
              </div>
            </div>
          ) : (
            <div className="mb-4 grid grid-cols-2 gap-2">
              <Link
                to="/login"
                className="flex h-11 items-center justify-center rounded-btn bg-brand text-small font-semibold text-cream"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="flex h-11 items-center justify-center rounded-btn border border-ink/40 text-small font-semibold text-ink"
              >
                Register
              </Link>
            </div>
          )}

          <p className="px-1 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Explore</p>
          <MobileLink to="/" icon={Storefront} label="Home" onClick={() => setMenuOpen(false)} />
          <MobileLink to="/shop" icon={SquaresFour} label="Shop all products" onClick={() => setMenuOpen(false)} />
          {navCategories.map((category) => (
            <MobileLink
              key={category.id}
              to={`/category/${category.slug}`}
              icon={Sun}
              label={category.name}
              onClick={() => setMenuOpen(false)}
            />
          ))}
          <MobileLink to="/shop?offer=true" icon={ShieldCheck} label="Special offers" onClick={() => setMenuOpen(false)} />
          <MobileLink to="/services" icon={Wrench} label="Services" onClick={() => setMenuOpen(false)} />
          <MobileLink to="/about" icon={Sun} label="About Elumaka" onClick={() => setMenuOpen(false)} />
          <MobileLink to="/contact" icon={Phone} label="Contact us" onClick={() => setMenuOpen(false)} />

          <div className="my-3 h-px bg-line" />
          <p className="px-1 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Account</p>
          {isAuthenticated ? (
            <>
              <MobileLink to="/account" icon={UserCircle} label="My account" onClick={() => setMenuOpen(false)} />
              <MobileLink to="/account/orders" icon={Truck} label="My orders" onClick={() => setMenuOpen(false)} />
              <MobileLink to="/account/pickup" icon={Storefront} label="Ready for pickup" onClick={() => setMenuOpen(false)} />
              <MobileLink to="/account/wishlist" icon={Heart} label="Wishlist" onClick={() => setMenuOpen(false)} />
              <MobileLink to="/account/notifications" icon={Bell} label="Notifications" onClick={() => setMenuOpen(false)} />
              {isAdmin && <MobileLink to="/admin" icon={ShieldCheck} label="Admin dashboard" onClick={() => setMenuOpen(false)} />}
              <button
                type="button"
                onClick={async () => {
                  setMenuOpen(false)
                  await handleSignOut()
                }}
                className="flex w-full items-center gap-2.5 rounded-btn px-2.5 py-2.5 text-small text-danger transition-colors hover:bg-danger-soft/60"
              >
                <SignOut size={18} /> Sign out
              </button>
            </>
          ) : (
            <>
              <MobileLink to="/cart" icon={ShoppingCart} label="My cart" onClick={() => setMenuOpen(false)} />
              <MobileLink to="/account/orders" icon={Truck} label="Track an order" onClick={() => setMenuOpen(false)} />
              <MobileLink to="/contact" icon={EnvelopeSimple} label="Support" onClick={() => setMenuOpen(false)} />
            </>
          )}

          <div className="mt-4 border-t border-line px-1 pt-4 text-caption text-muted">
            <p className="flex items-center gap-2">
              <Phone size={14} />
              <a href={`tel:${settings.phone}`} className="tnum hover:text-ink">
                {settings.phone}
              </a>
            </p>
            <p className="mt-1.5">{settings.support_hours}</p>
          </div>
        </nav>
      </Drawer>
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

function MobileLink({ to, icon: Icon, label, onClick }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-btn px-2.5 py-2.5 text-small text-body transition-colors hover:bg-mint hover:text-ink"
    >
      <Icon size={18} /> {label}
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
