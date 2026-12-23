import { cn } from '../../lib/utils'

export function Card({ children, className, as: Component = 'div', hover = false, ...rest }) {
  return (
    <Component
      className={cn(
        'rounded-card border border-line bg-white',
        hover && 'transition-colors duration-200 hover:border-ink/45',
        className,
      )}
      {...rest}
    >
      {children}
    </Component>
  )
}

export function SectionHeader({ title, description, action, className, level = 'h2' }) {
  const Heading = level
  return (
    <div className={cn('mb-7 flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0 max-w-3xl">
        <Heading className="section-title">
          {title}
        </Heading>
        {description && (
          <p className="mt-3 max-w-2xl text-md leading-relaxed text-body">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export function PageHeader({ title, description, actions, breadcrumb, className }) {
  return (
    <div className={cn('mb-6', className)}>
      {breadcrumb}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-[26px] font-bold leading-tight tracking-[-0.02em] text-ink md:text-[32px]">
            {title}
          </h1>
          {description && (
            <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-body">{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}

export function Divider({ className }) {
  return <hr className={cn('border-0 border-t border-line', className)} />
}

export function KeyValue({ label, value, className, valueClassName }) {
  return (
    <div className={cn('flex flex-wrap items-baseline justify-between gap-2 py-2.5', className)}>
      <dt className="text-caption text-body">{label}</dt>
      <dd className={cn('text-caption font-medium text-ink', valueClassName)}>{value}</dd>
    </div>
  )
}

export function StatCard({ label, value, icon: Icon, trend, tone = 'neutral', className }) {
  const tones = {
    neutral: 'bg-surface text-ink',
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-warning',
    danger: 'bg-danger-soft text-danger',
    brand: 'bg-soft text-ink',
  }

  return (
    <div
      className={cn(
        'rounded-card border border-line bg-white p-4 transition-colors duration-200 hover:border-ink/40',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-micro font-semibold text-muted">{label}</p>
          <p className="mt-2 font-display text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink tnum">
            {value}
          </p>
          {trend && (
            <p
              className={cn(
                'mt-1.5 text-caption font-medium',
                trend > 0 ? 'text-success' : trend < 0 ? 'text-danger' : 'text-muted',
              )}
            >
              {trend > 0 ? '+' : ''}
              {trend}%
            </p>
          )}
        </div>
        {Icon && (
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-card', tones[tone])}>
            <Icon size={20} weight="bold" />
          </span>
        )}
      </div>
    </div>
  )
}

export function Badge({ children, tone = 'neutral', className }) {
  const tones = {
    neutral: 'bg-surface text-body border-line',
    brand: 'bg-soft text-ink border-line-strong',
    success: 'bg-success-soft text-success border-success/20',
    warning: 'bg-warning-soft text-warning border-warning/20',
    danger: 'bg-danger-soft text-danger border-danger/20',
    info: 'bg-info-soft text-info border-info/20',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-badge border px-2 py-0.5 text-[11px] font-semibold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
