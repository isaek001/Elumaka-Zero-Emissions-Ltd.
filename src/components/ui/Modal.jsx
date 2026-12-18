import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X, WarningCircle, CircleNotch } from '@phosphor-icons/react'
import { cn } from '../../lib/utils'
import { Button } from './Button'

function useLockBody(open) {
  useEffect(() => {
    if (!open) return undefined
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = original
    }
  }, [open])
}

function trapFocus(event, container) {
  if (event.key !== 'Tab' || !container) return
  const focusable = container.querySelectorAll(
    'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
  )
  if (!focusable.length) return
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  closeOnBackdrop = true,
}) {
  const panelRef = useRef(null)
  useLockBody(open)

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.()
      trapFocus(event, panelRef.current)
    }
    document.addEventListener('keydown', onKey)
    const timer = setTimeout(() => panelRef.current?.focus(), 30)
    return () => {
      document.removeEventListener('keydown', onKey)
      clearTimeout(timer)
    }
  }, [open, onClose])

  if (!open) return null

  const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div
        className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
        onClick={closeOnBackdrop ? onClose : undefined}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabIndex={-1}
        className={cn(
          'relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-modal border border-line bg-paper shadow-modal animate-slide-up',
          'sm:rounded-modal sm:animate-scale-in',
          widths[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2
              id="modal-title"
              className="font-display text-[20px] font-semibold leading-tight tracking-[-0.025em] text-ink"
            >
              {title}
            </h2>
            {description && <p className="mt-1 text-small text-body">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-body transition-colors hover:border-ink hover:text-ink"
          >
            <X size={15} weight="bold" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-4 pb-[calc(16px+env(safe-area-inset-bottom,0px))] sm:pb-4">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

export function Drawer({ open, onClose, title, children, footer, side = 'right', width = 'max-w-md', sheet = false }) {
  useLockBody(open)

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className={cn('fixed inset-0 z-50 flex', sheet ? 'items-end sm:items-stretch' : 'items-stretch')}>
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'relative z-10 flex w-full flex-col bg-paper shadow-modal',
          sheet
            ? 'max-h-[88vh] animate-slide-up rounded-t-modal sm:ml-auto sm:h-full sm:max-h-none sm:animate-none sm:rounded-none'
            : 'h-full animate-slide-right',
          width,
          sheet ? 'sm:ml-auto' : side === 'right' ? 'ml-auto' : 'mr-auto',
        )}
      >
        {sheet && (
          <div className="flex justify-center pb-1 pt-2.5 sm:hidden" aria-hidden="true">
            <span className="h-1 w-9 rounded-full bg-line-strong" />
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5">
          <h2 className="font-display text-[18px] font-semibold tracking-[-0.025em] text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-body transition-colors hover:border-ink hover:text-ink"
          >
            <X size={15} weight="bold" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {footer && (
          <div className="border-t border-line bg-paper px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))] sm:pb-3">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  loading = false,
  children,
}) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
            tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-soft text-brand-dark',
          )}
        >
          {loading ? (
            <CircleNotch size={20} className="animate-spin" />
          ) : (
            <WarningCircle size={22} weight="fill" />
          )}
        </div>
        <div className="min-w-0 text-small text-body">
          {description && <p>{description}</p>}
          {children && <div className="mt-3">{children}</div>}
        </div>
      </div>
    </Modal>
  )
}
