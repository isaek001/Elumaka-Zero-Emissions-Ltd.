import { Link } from 'react-router-dom'
import { ArrowRight } from '@phosphor-icons/react'
import { cn } from '../../lib/utils'
import { Icon } from '../ui/Icon'

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = 'brand',
  to,
  className,
  compact = false,
}) {
  const tones = {
    brand: 'bg-mint text-brand-dark',
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-[#92400e]',
    danger: 'bg-danger-soft text-danger',
    info: 'bg-info-soft text-info',
    neutral: 'bg-surface text-body',
  }

  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] font-medium leading-snug text-body">{label}</p>
        {icon && (
          <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-md', tones[tone])}>
            <Icon name={icon} size={17} />
          </span>
        )}
      </div>
      <p
        className={cn(
          'tnum mt-2 font-bold leading-none text-ink',
          compact ? 'text-[22px]' : 'text-[24px] md:text-[27px]',
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1.5 text-[11px] leading-snug text-muted">{hint}</p>}
      {to && (
        <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-dark">
          View <ArrowRight size={11} weight="bold" />
        </span>
      )}
    </>
  )

  const classes = cn(
    'block rounded-card border border-line bg-white p-3.5 transition-colors',
    to && 'hover:border-brand/40 hover:bg-mint/30',
    className,
  )

  if (to) {
    return (
      <Link to={to} className={classes}>
        {content}
      </Link>
    )
  }
  return <div className={classes}>{content}</div>
}

export function MetricGrid({ children, className }) {
  return (
    <div className={cn('grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3 xl:grid-cols-4', className)}>
      {children}
    </div>
  )
}

export function Panel({ title, description, action, children, className, bodyClassName }) {
  return (
    <section className={cn('rounded-card border border-line bg-white', className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-3">
          <div>
            {title && <h2 className="text-[15px] font-semibold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-caption text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  )
}
