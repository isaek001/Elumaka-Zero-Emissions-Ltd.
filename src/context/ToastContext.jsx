import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle, Info, WarningCircle, X } from '@phosphor-icons/react'
import { cn } from '../lib/utils'

const ToastContext = createContext(null)

const TONES = {
  success: { icon: CheckCircle, className: 'border-success/25 bg-white', iconClass: 'text-success' },
  error: { icon: WarningCircle, className: 'border-danger/25 bg-white', iconClass: 'text-danger' },
  info: { icon: Info, className: 'border-info/25 bg-white', iconClass: 'text-info' },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const push = useCallback(
    (type, message, options = {}) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((current) => [...current.slice(-3), { id, type, message, title: options.title }])
      if (options.duration !== 0) {
        setTimeout(() => dismiss(id), options.duration ?? 5000)
      }
      return id
    },
    [dismiss],
  )

  const toast = useMemo(
    () => ({
      success: (message, options) => push('success', message, options),
      error: (message, options) => push('error', message, options),
      info: (message, options) => push('info', message, options),
      dismiss,
    }),
    [push, dismiss],
  )

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {createPortal(
        <div
          className="pointer-events-none fixed inset-x-3 top-3 z-[60] flex flex-col items-end gap-2 sm:left-auto sm:right-4 sm:top-4 sm:w-[380px]"
          role="region"
          aria-label="Notifications"
        >
          {toasts.map((item) => {
            const tone = TONES[item.type] ?? TONES.info
            const IconComponent = tone.icon
            return (
              <div
                key={item.id}
                role="status"
                className={cn(
                  'animate-toast-in pointer-events-auto flex w-full items-start gap-2.5 rounded-card border px-3.5 py-3 shadow-dropdown',
                  tone.className,
                )}
              >
                <IconComponent size={20} weight="fill" className={cn('mt-0.5 shrink-0', tone.iconClass)} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  {item.title && <p className="text-small font-semibold text-ink">{item.title}</p>}
                  <p className="text-small text-body">{item.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  className="rounded p-0.5 text-muted hover:text-ink"
                  aria-label="Dismiss notification"
                >
                  <X size={14} weight="bold" />
                </button>
              </div>
            )
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
