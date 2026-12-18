import { CircleNotch, Package, WarningCircle, ArrowClockwise } from '@phosphor-icons/react'
import { cn } from '../../lib/utils'
import { Button } from './Button'

export function Spinner({ size = 22, className }) {
  return <CircleNotch size={size} className={cn('animate-spin text-brand', className)} aria-hidden="true" />
}

export function LoadingBlock({ label = 'Loading…', className, rows = 3 }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-14', className)} role="status">
      <div className="relative">
        <Spinner size={32} />
        <span className="absolute inset-0 animate-ping rounded-full bg-brand/10" aria-hidden="true" />
      </div>
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <span className="sr-only">{label}</span>
      {rows > 0 && (
        <div className="mt-3 w-full max-w-md space-y-2.5">
          {Array.from({ length: rows }).map((_, index) => (
            <div
              key={index}
              className="skeleton-shimmer h-3 w-full"
              style={{ width: `${100 - index * 12}%` }}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function CardSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="skeleton-shimmer aspect-square w-full" />
          <div className="space-y-2.5 p-4">
            <div className="skeleton-shimmer h-3 w-4/5" />
            <div className="skeleton-shimmer h-3 w-2/5" />
            <div className="skeleton-shimmer h-5 w-1/2" />
            <div className="skeleton-shimmer h-9 w-full rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({
  icon: Icon = Package,
  title = 'Nothing here yet',
  description,
  action,
  className,
  compact = false,
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white px-6 text-center',
        compact ? 'py-8' : 'py-16',
        className,
      )}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-mint to-soft text-brand">
        <Icon size={28} weight="duotone" aria-hidden="true" />
      </div>
      <h3 className="text-[16px] font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-body">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ title = 'Something went wrong', message, onRetry, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-danger/20 bg-gradient-to-b from-danger-soft/50 to-white px-6 py-14 text-center',
        className,
      )}
      role="alert"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-danger shadow-sm">
        <WarningCircle size={28} weight="fill" aria-hidden="true" />
      </div>
      <h3 className="text-[16px] font-semibold text-ink">{title}</h3>
      {message && <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-body">{message}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-5" onClick={onRetry} icon={ArrowClockwise}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function InlineNotice({ tone = 'info', title, children, className, action }) {
  const tones = {
    info: 'border-info/20 bg-info-soft/50 text-[#1e3a8a]',
    success: 'border-success/20 bg-success-soft/60 text-brand-deep',
    warning: 'border-warning/25 bg-warning-soft/60 text-[#78350f]',
    danger: 'border-danger/20 bg-danger-soft/60 text-[#7f1d1d]',
  }
  return (
    <div className={cn('flex flex-wrap items-start gap-3 rounded-xl border px-4 py-3', tones[tone], className)}>
      <div className="min-w-0 flex-1 text-[13px]">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5' : ''}>{children}</div>
      </div>
      {action}
    </div>
  )
}