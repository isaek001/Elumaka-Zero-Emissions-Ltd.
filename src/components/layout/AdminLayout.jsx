import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Bell, List, SignOut, Storefront, UserCircle } from '@phosphor-icons/react'
import { useAuth } from '../../context/AuthContext'
import { ADMIN_NAV, ROLE_LABELS } from '../../lib/constants'
import { cn, initials } from '../../lib/utils'
import { Icon } from '../ui/Icon'
import { Drawer } from '../ui/Modal'
import { Logo } from './Header'
import { api } from '../../data'

export function AdminLayout() {
  const { profile, signOut, user, isAdmin } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const location = useLocation()

  const nav = useMemo(
    () =>
      ADMIN_NAV.map((group) => ({
        ...group,
        items: isAdmin ? group.items : group.items.filter((item) => item.staff),
      })).filter((group) => group.items.length > 0),
    [isAdmin],
  )

  useEffect(() => {
    setDrawerOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  useEffect(() => {
    if (!isAdmin) {
      setUnread(0)
      return undefined
    }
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
  }, [user?.id, location.pathname, isAdmin])

  const current =
    nav
      .flatMap((group) => group.items)
      .filter((item) =>
        item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
      )
      .sort((a, b) => b.to.length - a.to.length)[0] ?? { label: 'Collection desk' }

  const roleLabel = isAdmin ? ROLE_LABELS.admin : ROLE_LABELS.collection_officer

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 shrink-0 items-center border-b border-line/80 px-4">
        <Logo size="sm" />
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 scrollbar-thin" aria-label="Administration">
        {nav.map((group, index) => (
          <div key={group.group} className={cn(index > 0 && 'mt-4')}>
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.1em] text-muted">
              {group.group}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-2.5 rounded-xl px-3 py-[8px] text-[13px] leading-snug',
                      'transition-all duration-150',
                      isActive
                        ? 'bg-gradient-to-r from-soft/80 to-mint font-semibold text-brand-dark shadow-[inset_3px_0_0_var(--color-brand)]'
                        : 'text-body hover:bg-surface hover:text-ink hover:pl-3.5',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        name={item.icon}
                        size={17}
                        className={cn(
                          'shrink-0 transition-colors',
                          isActive ? 'text-brand' : 'text-muted group-hover:text-body',
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line p-3">
        <div className="mb-2.5 flex items-center gap-2.5 rounded-xl bg-gradient-to-br from-surface to-mint/30 px-3 py-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-soft to-mint text-[11px] font-bold text-brand-dark ring-2 ring-white shadow-sm">
            {initials(profile?.full_name) || <UserCircle size={18} />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold text-ink">{profile?.full_name}</p>
            <p className="truncate text-[10px] text-muted">{roleLabel}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <Link
            to="/"
            className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-white text-[11px] font-medium text-body transition-all duration-150 hover:border-brand hover:bg-mint hover:text-brand-dark active:scale-[0.97]"
          >
            <Storefront size={14} /> Store
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-white text-[11px] font-medium text-danger transition-all duration-150 hover:border-danger/40 hover:bg-danger-soft/40 active:scale-[0.97]"
          >
            <SignOut size={14} /> Sign out
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-surface">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[250px] border-r border-line/80 bg-white lg:block">
        {sidebar}
      </aside>

      <div className="lg:pl-[250px]">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line/80 bg-white/95 px-3 backdrop-blur-md md:gap-3 md:px-5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-ink transition-all hover:bg-mint hover:text-brand-dark active:scale-95 lg:hidden"
            aria-label="Open administration menu"
          >
            <List size={20} />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2 text-[13px]">
            <span className="hidden text-muted sm:inline">Administration</span>
            <span className="hidden text-line-strong sm:inline" aria-hidden="true">
              /
            </span>
            <span className="truncate font-semibold text-ink">{current.label}</span>
          </div>

          <Link
            to="/"
            className="hidden h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-[12px] font-medium text-body transition-all duration-150 hover:border-brand hover:bg-mint hover:text-brand-dark sm:flex"
          >
            <Storefront size={15} /> View store
          </Link>

          {isAdmin && (
            <Link
              to="/admin/notifications"
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-body transition-all hover:bg-mint hover:text-brand-dark active:scale-95"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
            >
              <Bell size={19} />
              {unread > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white tnum badge-pulse">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </Link>
          )}

          <div className="flex shrink-0 items-center gap-2.5 border-l border-line pl-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-soft to-mint text-[11px] font-bold text-brand-dark ring-2 ring-white shadow-sm">
              {initials(profile?.full_name) || <UserCircle size={18} />}
            </span>
            <div className="hidden md:block">
              <p className="max-w-[140px] truncate text-[12px] font-semibold leading-tight text-ink">
                {profile?.full_name}
              </p>
              <p className="text-[10px] leading-tight text-muted">{roleLabel}</p>
            </div>
          </div>
        </header>

        <main id="admin-main" className="page-enter px-3 py-4 md:px-5 md:py-5 xl:px-6" key={location.pathname}>
          <Outlet />
        </main>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Administration"
        side="left"
        width="max-w-[280px]"
      >
        <div className="-mx-4 -my-4 h-[calc(100vh-57px)]">{sidebar}</div>
      </Drawer>
    </div>
  )
}