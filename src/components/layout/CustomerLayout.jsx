import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { List, SignOut, Storefront, UserCircle } from '@phosphor-icons/react'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../data'
import { CUSTOMER_NAV } from '../../lib/constants'
import { cn, initials } from '../../lib/utils'
import { Icon } from '../ui/Icon'
import { Header } from './Header'
import { Footer } from './Footer'
import { Drawer } from '../ui/Modal'

const NAV_GROUPS = [
  {
    label: 'Shopping',
    paths: ['/account/orders', '/account/purchases', '/account/pickup', '/account/shipping', '/account/payments', '/account/wishlist'],
  },
  {
    label: 'Account',
    paths: ['/account/notifications', '/account/profile', '/account/support'],
  },
]

export function CustomerLayout() {
  const { profile, signOut, user } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const location = useLocation()

  useEffect(() => {
    setDrawerOpen(false)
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
      <span className="ml-auto rounded-full bg-danger px-1.5 text-[10px] font-bold leading-4 text-white tnum">{unread}</span>
    ) : null

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <Header />
      <div className="page-container w-full flex-1 py-5 md:py-7">
        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-caption font-bold text-brand-dark">
              {initials(profile?.full_name) || <UserCircle size={18} />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-small font-semibold text-ink">{profile?.full_name}</p>
              <p className="truncate text-caption text-muted">My account</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-10 items-center gap-1.5 rounded-btn border border-line bg-white px-3 text-nav font-semibold text-ink hover:border-brand"
          >
            <List size={17} /> Menu
          </button>
        </div>

        <div className="grid gap-5 lg:grid-cols-[248px_1fr] xl:gap-6">
          <aside className="hidden lg:block">
            <div className="sticky top-[150px] space-y-3">
              <div className="rounded-card border border-line bg-white p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-soft text-small font-bold text-brand-dark">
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
                    <p className="px-2 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-muted">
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
                              'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-small transition-colors',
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
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-small text-body transition-colors hover:bg-danger-soft/50 hover:text-danger"
                  >
                    <SignOut size={18} /> Sign out
                  </button>
                </div>
              </nav>

              <Link
                to="/shop"
                className="flex items-center justify-center gap-1.5 rounded-card border border-line bg-white px-3 py-2.5 text-small font-semibold text-brand-dark transition-colors hover:border-brand hover:bg-mint"
              >
                <Storefront size={17} /> Continue shopping
              </Link>
            </div>
          </aside>

          <div className="min-w-0">
            <div className="mb-4 flex items-center gap-2 lg:hidden">
              <nav className="no-scrollbar -mx-1 flex flex-1 gap-1.5 overflow-x-auto px-1 py-0.5" aria-label="Account sections">
                {CUSTOMER_NAV.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-caption font-medium transition-colors',
                        isActive
                          ? 'border-brand bg-soft font-semibold text-brand-dark'
                          : 'border-line bg-white text-body hover:border-brand/40',
                      )
                    }
                  >
                    <Icon name={item.icon} size={14} />
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </div>
            <Outlet />
          </div>
        </div>
      </div>
      <Footer />

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="My account" side="left" width="max-w-xs">
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-card bg-mint p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-small font-bold text-brand-dark">
              {initials(profile?.full_name) || <UserCircle size={20} />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-small font-semibold text-ink">{profile?.full_name}</p>
              <p className="truncate text-caption text-muted">{profile?.email}</p>
            </div>
          </div>

          <nav className="space-y-3" aria-label="Account navigation">
            {groups.map((group) => (
              <div key={group.label}>
                <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.09em] text-muted">{group.label}</p>
                <div className="space-y-0.5">
                  {group.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 rounded-lg px-2 py-2.5 text-small transition-colors',
                          isActive ? 'bg-soft font-semibold text-brand-dark' : 'text-body hover:bg-surface',
                        )
                      }
                    >
                      <Icon name={item.icon} size={18} />
                      {item.label}
                      {badgeFor(item)}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>

          <div className="border-t border-line pt-3">
            <button
              type="button"
              onClick={signOut}
              className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2.5 text-left text-small text-danger hover:bg-danger-soft/50"
            >
              <SignOut size={18} /> Sign out
            </button>
            <Link
              to="/shop"
              className="mt-2 flex h-10 items-center justify-center rounded-btn bg-brand text-small font-semibold text-white hover:bg-brand-dark"
            >
              Continue shopping
            </Link>
          </div>
        </div>
      </Drawer>
    </div>
  )
}
