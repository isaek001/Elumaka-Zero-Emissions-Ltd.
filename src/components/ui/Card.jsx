import { cn } from '../../lib/utils'

export function Card({ children, className, as: Component = 'div', hover = false, ...rest }) {
  return (
    <Component
      className={cn(
        'rounded-2xl border border-line bg-white',
        hover && 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_20px_rgba(15,23,42,0.06)] hover:border-brand/25',
        className,
      )}
      {...rest}
    >
      {children}
    </Component>
  )
}

export function SectionHeader({ eyebrow, title, description, action, className, level = 'h2' }) {
  const Heading = level
  return (
    <div className={cn('mb-6 flex flex-wrap items-end justify-between gap-3', className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="eyebrow mb-2 inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <Heading className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink md:text-[26px]">
          {title}
        </Heading>
        {description && (
          <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-body">{description}</p>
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
      <div className="flex flex-wrap items-start justify-between gap-3 md:gap-4">
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-ink md:text-[32px]">
            {title}
          </h1>
          {description && (
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-body">{description}</p>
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
      <dt className="text-[13px] text-body">{label}</dt>
      <dd className={cn('text-[13px] font-medium text-ink', valueClassName)}>{value}</dd>
    </div>
  )
}

export function StatCard({ label, value, icon: Icon, trend, tone = 'neutral', className }) {
  const tones = {
    neutral: 'bg-surface text-ink',
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-warning',
    danger: 'bg-danger-soft text-danger',
    brand: 'bg-soft text-brand-dark',
  }

  return (
    <div className={cn('rounded-2xl border border-line bg-white p-4 transition-all duration-200 hover:shadow-[0_4px_16px_rgba(15,23,42,0.05)]', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-muted">{label}</p>
          <p className="mt-1.5 text-[24px] font-bold leading-none tracking-[-0.02em] text-ink tnum">
            {value}
          </p>
          {trend && (
            <p className={cn('mt-1.5 text-[12px] font-medium', trend > 0 ? 'text-success' : trend < 0 ? 'text-danger' : 'text-muted')}>
              {trend > 0 ? '+' : ''}{trend}%
            </p>
          )}
        </div>
        {Icon && (
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', tones[tone])}>
            <Icon size={20} weight="fill" />
          </span>
        )}
      </div>
    </div>
  )
}

export function Badge({ children, tone = 'neutral', className }) {
  const tones = {
    neutral: 'bg-surface text-body border-line',
    brand: 'bg-soft text-brand-dark border-brand/15',
    success: 'bg-success-soft text-success border-success/15',
    warning: 'bg-warning-soft text-warning border-warning/15',
    danger: 'bg-danger-soft text-danger border-danger/15',
    info: 'bg-info-soft text-info border-info/15',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}