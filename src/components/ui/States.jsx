import { CircleNotch, Package, WarningCircle, ArrowClockwise } from '@phosphor-icons/react'
import { cn } from '../../lib/utils'
import { Button } from './Button'

export function Spinner({ size = 22, className }) {
  return <CircleNotch size={size} className={cn('animate-spin text-brand', className)} aria-hidden="true" />
}

export function LoadingBlock({ label = 'Loading…', className, rows = 3 }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-14', className)} role="status">
      <Spinner size={30} />
      <p className="text-caption font-medium uppercase tracking-[0.14em] text-muted">{label}</p>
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
        <div key={index} className="overflow-hidden rounded-card border border-line bg-white">
          <div className="skeleton-shimmer aspect-square w-full" />
          <div className="space-y-2.5 p-4">
            <div className="skeleton-shimmer h-3 w-4/5" />
            <div className="skeleton-shimmer h-3 w-2/5" />
            <div className="skeleton-shimmer h-5 w-1/2" />
            <div className="skeleton-shimmer h-10 w-full" />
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
        'flex flex-col items-center justify-center rounded-card border border-dashed border-line-strong bg-paper px-6 text-center',
        compact ? 'py-10' : 'py-16',
        className,
      )}
    >
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-line bg-white text-brand">
        <Icon size={26} weight="regular" aria-hidden="true" />
      </div>
      <h3 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-ink">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-body">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function ErrorState({ title = 'Something went wrong', message, onRetry, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-card border border-danger/25 bg-paper px-6 py-14 text-center',
        className,
      )}
      role="alert"
    >
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-danger">
        <WarningCircle size={26} weight="bold" aria-hidden="true" />
      </div>
      <h3 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-ink">{title}</h3>
      {message && <p className="mt-2 max-w-md text-[13px] leading-relaxed text-body">{message}</p>}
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
    info: 'border-info/25 bg-info-soft/60 text-info',
    success: 'border-success/25 bg-success-soft/60 text-success',
    warning: 'border-warning/25 bg-warning-soft/60 text-warning',
    danger: 'border-danger/25 bg-danger-soft/60 text-danger',
  }
  return (
    <div className={cn('flex flex-wrap items-start gap-3 rounded-card border px-4 py-3', tones[tone], className)}>
      <div className="min-w-0 flex-1 text-[13px]">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5' : ''}>{children}</div>
      </div>
      {action}
    </div>
  )
}
