import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  ClipboardText,
  EnvelopeSimple,
  SignOut,
  SquaresFour,
  UserCircle,
} from '@phosphor-icons/react'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../data'
import { CUSTOMER_NAV } from '../../lib/constants'
import { cn, initials } from '../../lib/utils'
import { Icon } from '../ui/Icon'
import { Header } from './Header'

const NAV_GROUPS = [
  {
    label: 'Orders',
    paths: ['/account/orders', '/account/purchases', '/account/shipping', '/account/payments'],
  },
  {
    label: 'Account',
    paths: ['/account/notifications', '/account/profile', '/account/support'],
  },
]

function AccountTabBar() {
  const location = useLocation()
  const path = location.pathname

  const tabs = [
    {
      to: '/account',
      label: 'Dashboard',
      icon: SquaresFour,
      active: path === '/account',
    },
    {
      to: '/account/orders',
      label: 'Orders',
      icon: ClipboardText,
      active:
        path.startsWith('/account/orders') ||
        path.startsWith('/account/purchases') ||
        path.startsWith('/account/shipping'),
    },
    {
      to: '/account/profile',
      label: 'Account',
      icon: UserCircle,
      active:
        path.startsWith('/account/profile') ||
        path.startsWith('/account/notifications') ||
        path.startsWith('/account/payments') ||
        path.startsWith('/account/support'),
    },
  ]

  return (
    <nav className="app-tabbar lg:hidden" aria-label="Account navigation">
      <div className="mx-auto flex max-w-lg items-stretch px-0.5">
        {tabs.map(({ to, label, icon: IconComponent, active }) => (
          <Link
            key={label}
            to={to}
            className={cn('app-tab', active && 'is-active')}
            aria-current={active ? 'page' : undefined}
          >
            <span className="relative">
              <IconComponent size={21} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
            </span>
            <span className="max-w-full truncate">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}

export function CustomerLayout() {
  const { profile, signOut, user } = useAuth()
  const [unread, setUnread] = useState(0)
  const location = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  useEffect(() => {
    let active = true
    const load = () =>
      api.notifications
        .unreadCount()
        .then((value) => active && setUnread(value))
        .catch(() => {})
    load()
    const unsubscribe = api.realtime.subscribe(user?.id, load)
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [user?.id, location.pathname])

  const navByPath = Object.fromEntries(CUSTOMER_NAV.map((item) => [item.to, item]))
  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.paths.map((path) => navByPath[path]).filter(Boolean),
  }))

  const badgeFor = (item) =>
    item.to === '/account/notifications' && unread > 0 ? (
      <span
        key={unread}
        className="ml-auto rounded-full bg-danger px-1.5 text-[10px] font-bold leading-4 text-white tnum"
      >
        {unread}
      </span>
    ) : null

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <Header variant="account" />
      <div className="page-container w-full flex-1 py-5 pb-[calc(88px+env(safe-area-inset-bottom,0px))] md:py-8 lg:pb-10">
        {/* Mobile app bar for the account area */}
        <div className="mb-4 flex items-center gap-3 lg:hidden">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-small font-bold text-white">
            {initials(profile?.full_name) || <UserCircle size={20} />}
          </span>
          <div className="min-w-0">
            <p className="text-micro font-semibold text-muted">My dashboard</p>
            <p className="truncate font-display text-[18px] font-bold leading-tight text-ink">
              {profile?.full_name}
            </p>
          </div>
          <Link
            to="/contact"
            className="ml-auto inline-flex h-11 shrink-0 items-center gap-1.5 rounded-btn border border-line-strong bg-white px-3.5 text-caption font-semibold text-ink"
          >
            <EnvelopeSimple size={15} aria-hidden="true" /> Contact us
          </Link>
        </div>

        <div className="grid gap-5 lg:grid-cols-[250px_1fr] xl:gap-7">
          <aside className="hidden lg:block">
            <div className="sticky top-[112px] space-y-3">
              <div className="rounded-card border border-line bg-white p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-small font-bold text-white">
                    {initials(profile?.full_name) || <UserCircle size={20} />}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-small font-semibold text-ink">{profile?.full_name}</p>
                    <p className="truncate text-caption text-muted">{profile?.email}</p>
                  </div>
                </div>
              </div>

              <nav className="rounded-card border border-line bg-white p-2" aria-label="Account navigation">
                {groups.map((group, index) => (
                  <div key={group.label} className={cn(index > 0 && 'mt-2 border-t border-line pt-2')}>
                    <p className="px-2.5 pb-1.5 pt-2 text-micro font-semibold text-muted">
                      {group.label}
                    </p>
                    <div className="space-y-0.5">
                      {group.items.map((item) => (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.end}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-2.5 rounded-btn px-2.5 py-2.5 text-small transition-colors',
                              isActive
                                ? 'bg-mint font-semibold text-brand-dark'
                                : 'text-body hover:bg-surface hover:text-ink',
                            )
                          }
                        >
                          <Icon name={item.icon} size={18} />
                          <span className="flex-1">{item.label}</span>
                          {badgeFor(item)}
                        </NavLink>
                      ))}
                    </div>
                  </div>
                ))}
                <div className="mt-2 border-t border-line pt-2">
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex w-full items-center gap-2.5 rounded-btn px-2.5 py-2.5 text-left text-small text-body transition-colors hover:bg-danger-soft/60 hover:text-danger"
                  >
                    <SignOut size={18} /> Sign out
                  </button>
                </div>
              </nav>

              <Link
                to="/contact"
                className="flex items-center justify-center gap-1.5 btn-shine rounded-btn bg-brand px-3 py-3 text-small font-semibold text-white transition-colors hover:bg-brand-dark"
              >
                <EnvelopeSimple size={17} /> Request a quote
              </Link>
            </div>
          </aside>

          <div className="min-w-0">
            {/* Mobile horizontal section chips */}
            <div className="sticky top-[72px] z-30 -mx-5 mb-5 border-b border-line bg-cream px-5 py-2.5 md:-mx-8 md:px-8 lg:hidden">
              <nav className="no-scrollbar flex gap-1.5 overflow-x-auto" aria-label="Account sections">
                {CUSTOMER_NAV.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-btn border px-3.5 py-2 text-caption font-medium transition-colors',
                        isActive
                          ? 'border-brand bg-mint font-semibold text-brand-dark'
                          : 'border-line bg-white text-body active:bg-mint',
                      )
                    }
                  >
                    <Icon name={item.icon} size={14} />
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </div>
            <div key={location.pathname} className="page-enter">
              <Outlet />
            </div>
          </div>
        </div>
      </div>
      <AccountTabBar />
    </div>
  )
}
