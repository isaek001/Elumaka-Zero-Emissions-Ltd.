import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Info, X } from '@phosphor-icons/react'
import { Header } from './Header'
import { Footer } from './Footer'
import { IS_LOCAL } from '../../data'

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
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      {IS_LOCAL && showNotice && (
        <div className="border-b border-warning/20 bg-gradient-to-r from-warning-soft/60 via-warning-soft/40 to-warning-soft/60" role="status">
          <div className="page-container flex items-center justify-center gap-2 py-2 text-center text-[12px] leading-snug text-[#78350f]">
            <Info size={14} weight="fill" className="hidden shrink-0 sm:block" aria-hidden="true" />
            <span>
              Demo mode: data is saved in this browser only.
              <span className="hidden md:inline"> Connect Supabase to go live.</span>
            </span>
            <button
              type="button"
              onClick={dismissNotice}
              aria-label="Dismiss demo notice"
              className="ml-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#92400e] transition-all hover:bg-warning/15 active:scale-95"
            >
              <X size={13} weight="bold" />
            </button>
          </div>
        </div>
      )}
      <main className="flex-1 page-enter" key={location.pathname}>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}