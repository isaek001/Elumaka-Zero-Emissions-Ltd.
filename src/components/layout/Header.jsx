import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  CaretDown,
  EnvelopeSimple,
  Heart,
  List,
  Phone,
  ShieldCheck,
  ShoppingCart,
  SignOut,
  SquaresFour,
  Truck,
  UserCircle,
  X,
  ArrowRight,
  Sparkle,
  Wrench,
} from '@phosphor-icons/react'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useSettings } from '../../context/SettingsContext'
import { useWishlist } from '../../context/WishlistContext'
import { api } from '../../data'
import { cn, initials } from '../../lib/utils'
import { SearchBar } from '../commerce/SearchBar'
import { Drawer } from '../ui/Modal'

export function Logo({ size = 'md', className, showTagline = false }) {
  const sizes = { sm: 'h-8', md: 'h-10', lg: 'h-14' }
  return (
    <Link to="/" className={cn('group flex items-center gap-2.5 transition-transform duration-200 hover:scale-[1.02]', className)} aria-label="Elumaka Zero Emissions Ltd. home">
      <img src="/logo.png" alt="" className={cn('w-auto shrink-0 object-contain transition-all duration-300 group-hover:drop-shadow-sm', sizes[size])} />
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-bold leading-tight tracking-[-0.02em] text-brand-deep md:text-[17px]">
          Elumaka
        </span>
        <span className="block truncate text-[9px] font-semibold uppercase leading-tight tracking-[0.12em] text-muted md:text-[10px]">
          Zero Emissions Ltd.
        </span>
        {showTagline && (
          <span className="mt-0.5 hidden text-[11px] text-body md:block">Solar energy you can plan around</span>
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
  const [accountOpen, setAccountOpen] = useState(false)
  const [categories, setCategories] = useState([])
  const [unread, setUnread] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const accountRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    api.catalog.listCategories().then(setCategories).catch(() => setCategories([]))
  }, [])

  useEffect(() => {
    setMenuOpen(false)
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

  // Scroll shadow effect
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const navCategories = categories.slice(0, 6)

  return (
    <header
      className={cn(
        'sticky top-0 z-40 bg-white transition-shadow duration-200',
        scrolled ? 'shadow-[0_2px_16px_rgba(15,23,42,0.08)]' : '',
      )}
    >
      {/* Utility strip */}
      <div className="hidden bg-gradient-to-r from-mint via-soft/30 to-mint md:block">
        <div className="page-container flex h-9 items-center justify-between gap-4 text-[12px] text-body">
          <div className="flex min-w-0 items-center gap-5">
            <a href={`tel:${settings.phone}`} className="flex items-center gap-1.5 transition-colors hover:text-brand-dark">
              <Phone size={13} weight="fill" className="text-brand" aria-hidden="true" />
              <span className="tnum">{settings.phone}</span>
            </a>
            <a href={`mailto:${settings.email}`} className="flex items-center gap-1.5 transition-colors hover:text-brand-dark">
              <EnvelopeSimple size={13} aria-hidden="true" />
              {settings.email}
            </a>
            <span className="hidden items-center gap-1.5 lg:flex">
              <Truck size={13} aria-hidden="true" />
              Nationwide collection points
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-5">
            <Link to="/services" className="flex items-center gap-1 transition-colors hover:text-brand-dark">
              <Sparkle size={12} weight="fill" className="text-brand" />
              Installation &amp; support
            </Link>
            <Link to="/contact" className="transition-colors hover:text-brand-dark">
              Contact us
            </Link>
          </div>
        </div>
      </div>

      {/* Main header */}
      <div className="border-b border-line/80">
        <div className="page-container flex h-[60px] items-center gap-3 md:h-[72px] md:gap-5">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="-ml-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink transition-all hover:bg-mint hover:text-brand-dark active:scale-95 lg:hidden"
            aria-label="Open menu"
          >
            <List size={22} />
          </button>

          <Logo className="shrink-0" />

          <div className="hidden flex-1 lg:block">
            <SearchBar initialValue={new URLSearchParams(location.search).get('search') ?? ''} />
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-0.5 md:gap-1.5">
            <div ref={accountRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setAccountOpen((open) => !open)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className="flex h-10 items-center gap-2 rounded-xl px-2.5 text-left text-nav text-ink transition-all hover:bg-mint active:scale-[0.98]"
              >
                {isAuthenticated ? (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-soft to-mint text-caption font-bold text-brand-dark ring-2 ring-white shadow-sm">
                    {initials(profile?.full_name) || <UserCircle size={20} />}
                  </span>
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-muted transition-colors group-hover:bg-mint">
                    <UserCircle size={20} />
                  </span>
                )}
                <span className="hidden leading-tight md:block">
                  <span className="block text-[11px] text-muted">
                    {isAuthenticated ? 'Hello,' : 'Account'}
                  </span>
                  <span className="block max-w-[110px] truncate font-semibold">
                    {isAuthenticated ? profile?.full_name?.split(' ')[0] : 'Sign in'}
                  </span>
                </span>
                <CaretDown
                  size={12}
                  className={cn('hidden text-muted transition-transform duration-200 md:block', accountOpen && 'rotate-180')}
                  aria-hidden="true"
                />
              </button>

              {accountOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+8px)] w-60 overflow-hidden rounded-2xl border border-line bg-white py-1.5 shadow-dropdown animate-scale-in origin-top-right"
                >
                  {isAuthenticated ? (
                    <>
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
                          className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-small text-danger transition-colors hover:bg-danger-soft/50"
                        >
                          <SignOut size={17} /> Sign out
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="px-4 py-4">
                      <p className="mb-3 text-small text-body">Sign in to track orders and collections.</p>
                      <Link
                        to={`/login?next=${encodeURIComponent(location.pathname)}`}
                        className="mb-2 flex h-10 items-center justify-center rounded-xl bg-brand text-small font-semibold text-white transition-all hover:bg-brand-dark active:scale-[0.98]"
                      >
                        Sign in
                      </Link>
                      <Link
                        to="/register"
                        className="flex h-10 items-center justify-center rounded-xl border border-line text-small font-semibold text-brand-dark transition-all hover:border-brand hover:bg-mint active:scale-[0.98]"
                      >
                        Create account
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            {isAuthenticated && (
              <Link
                to="/account/wishlist"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl text-ink transition-all hover:bg-mint hover:text-brand-dark active:scale-95"
                aria-label={`Wishlist${ids.length ? `, ${ids.length} items` : ''}`}
              >
                <Heart size={21} />
                {ids.length > 0 && (
                  <span className="absolute right-0 top-0 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white tnum badge-pulse">
                    {ids.length}
                  </span>
                )}
              </Link>
            )}

            {isAuthenticated && (
              <Link
                to="/account/notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl text-ink transition-all hover:bg-mint hover:text-brand-dark active:scale-95"
                aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
              >
                <Bell size={21} />
                {unread > 0 && (
                  <span className="absolute right-0 top-0 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white tnum badge-pulse">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>
            )}

            <Link
              to="/cart"
              className="relative flex h-10 items-center gap-2 rounded-xl px-2.5 text-ink transition-all hover:bg-mint active:scale-[0.98]"
              aria-label={`Shopping cart${count ? `, ${count} items` : ''}`}
            >
              <span className="relative">
                <ShoppingCart size={22} />
                {count > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white tnum badge-pulse">
                    {count > 99 ? '99+' : count}
                  </span>
                )}
              </span>
              <span className="hidden text-nav font-semibold md:block">Cart</span>
            </Link>
          </div>
        </div>

        {/* Mobile search */}
        <div className="page-container pb-3 lg:hidden">
          <SearchBar initialValue={new URLSearchParams(location.search).get('search') ?? ''} />
        </div>
      </div>

      {/* Category navigation */}
      <div className="border-b border-line/80 bg-white/95 backdrop-blur-sm">
        <div className="page-container no-scrollbar flex h-11 items-center gap-1 overflow-x-auto text-nav md:h-12">
          <NavLink
            to="/shop"
            end
            className={({ isActive }) =>
              cn(
                'flex h-8 shrink-0 items-center rounded-lg px-3 font-semibold transition-all duration-150',
                isActive
                  ? 'bg-brand text-white shadow-sm'
                  : 'text-ink hover:bg-mint hover:text-brand-dark',
              )
            }
          >
            All products
          </NavLink>
          {navCategories.map((category) => (
            <NavLink
              key={category.id}
              to={`/category/${category.slug}`}
              className={({ isActive }) =>
                cn(
                  'flex h-8 shrink-0 items-center rounded-lg px-3 transition-all duration-150',
                  isActive
                    ? 'bg-brand text-white font-semibold shadow-sm'
                    : 'text-body hover:bg-mint hover:text-ink',
                )
              }
            >
              {category.name}
            </NavLink>
          ))}
          <span className="mx-1 hidden h-4 w-px shrink-0 bg-line md:block" />
          <NavLink
            to="/shop?offer=true"
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 font-semibold text-danger transition-all hover:bg-danger-soft/60"
          >
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-danger" />
            </span>
            Special offers
          </NavLink>
          <NavLink
            to="/services"
            className={({ isActive }) =>
              cn(
                'hidden h-8 shrink-0 items-center rounded-lg px-3 transition-all duration-150 md:flex',
                isActive
                  ? 'bg-brand text-white font-semibold shadow-sm'
                  : 'text-body hover:bg-mint hover:text-ink',
              )
            }
          >
            Services
          </NavLink>
          <span className="ml-auto hidden shrink-0 items-center gap-1.5 px-2 text-[12px] font-medium text-success lg:flex">
            <ShieldCheck size={15} weight="fill" /> Verified payments
          </span>
        </div>
      </div>

      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} title="Menu" side="left" width="max-w-xs">
        <nav className="space-y-1">
          {isAuthenticated ? (
            <div className="mb-3 rounded-xl bg-gradient-to-br from-mint to-soft/30 px-3.5 py-3">
              <p className="text-small font-semibold text-ink">{profile?.full_name}</p>
              <p className="truncate text-caption text-muted">{profile?.email}</p>
            </div>
          ) : (
            <div className="mb-3 grid gap-2">
              <Link
                to="/login"
                className="flex h-10 items-center justify-center rounded-xl bg-brand text-small font-semibold text-white transition-all hover:bg-brand-dark active:scale-[0.98]"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="flex h-10 items-center justify-center rounded-xl border border-line text-small font-semibold text-brand-dark transition-all hover:border-brand hover:bg-mint active:scale-[0.98]"
              >
                Create account
              </Link>
            </div>
          )}
          <p className="px-2 pb-1.5 pt-2 text-micro font-semibold uppercase tracking-[0.1em] text-muted">Shop</p>
          <MobileLink to="/shop" icon={SquaresFour} label="All products" onClick={() => setMenuOpen(false)} />
          {categories.map((category) => (
            <MobileLink
              key={category.id}
              to={`/category/${category.slug}`}
              icon={SquaresFour}
              label={category.name}
              onClick={() => setMenuOpen(false)}
            />
          ))}
          <MobileLink to="/shop?offer=true" icon={Sparkle} label="Special offers" onClick={() => setMenuOpen(false)} />
          <div className="my-2 border-t border-line" />
          <p className="px-2 pb-1.5 text-micro font-semibold uppercase tracking-[0.1em] text-muted">Account</p>
          {isAuthenticated ? (
            <>
              <MobileLink to="/account" icon={UserCircle} label="My account" onClick={() => setMenuOpen(false)} />
              <MobileLink to="/account/orders" icon={Truck} label="My orders" onClick={() => setMenuOpen(false)} />
              <MobileLink to="/account/pickup" icon={Truck} label="Ready for pickup" onClick={() => setMenuOpen(false)} />
              <MobileLink to="/account/wishlist" icon={Heart} label="Wishlist" onClick={() => setMenuOpen(false)} />
              <MobileLink to="/account/notifications" icon={Bell} label="Notifications" onClick={() => setMenuOpen(false)} />
              {isAdmin && <MobileLink to="/admin" icon={ShieldCheck} label="Admin dashboard" onClick={() => setMenuOpen(false)} />}
              <button
                type="button"
                onClick={async () => {
                  setMenuOpen(false)
                  await handleSignOut()
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-small text-danger transition-colors hover:bg-danger-soft/40"
              >
                <SignOut size={18} /> Sign out
              </button>
            </>
          ) : (
            <MobileLink to="/contact" icon={EnvelopeSimple} label="Contact support" onClick={() => setMenuOpen(false)} />
          )}
          <div className="my-2 border-t border-line" />
          <MobileLink to="/services" icon={Wrench} label="Services" onClick={() => setMenuOpen(false)} />
          <MobileLink to="/about" icon={ShieldCheck} label="About Elumaka" onClick={() => setMenuOpen(false)} />
          <MobileLink to="/contact" icon={Phone} label="Contact us" onClick={() => setMenuOpen(false)} />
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
      className="flex items-center gap-2.5 px-4 py-2.5 text-small text-body transition-all hover:bg-mint hover:text-brand-dark hover:pl-5"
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
      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-small text-body transition-all hover:bg-mint hover:text-brand-dark"
    >
      <Icon size={18} /> {label}
    </Link>
  )
}