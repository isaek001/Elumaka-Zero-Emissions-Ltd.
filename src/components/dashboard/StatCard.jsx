import { Link } from 'react-router-dom'
import { cn } from '../../lib/utils'
import { useTweenedNumber } from '../../hooks/useMotion'
import { Icon } from '../ui/Icon'

/** Counts up to whole numbers such as "₦1,250,000" or "42"; anything else is shown as it is. */
function CountingValue({ value }) {
  const match = /^(\D*)(\d{1,3}(?:,\d{3})*|\d+)(\D*)$/.exec(String(value ?? ''))
  const target = match ? Number(match[2].replaceAll(',', '')) : 0
  const shown = useTweenedNumber(target, 900, 0)
  if (!match || shown === target) return value
  return `${match[1]}${Math.round(shown).toLocaleString('en-NG')}${match[3]}`
}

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
    warning: 'bg-warning-soft text-warning',
    danger: 'bg-danger-soft text-danger',
    info: 'bg-info-soft text-info',
    neutral: 'bg-surface text-body',
  }

  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-small font-medium leading-snug text-body">{label}</p>
        {icon && (
          <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-md', tones[tone])}>
            <Icon name={icon} size={17} />
          </span>
        )}
      </div>
      <p
        className={cn(
          'tnum mt-3 font-display font-bold leading-none tracking-[-0.02em] text-ink',
          compact ? 'text-[24px]' : 'text-[28px] md:text-[32px]',
        )}
      >
        <CountingValue value={value} />
      </p>
      {hint && <p className="mt-1.5 text-micro leading-snug text-muted">{hint}</p>}
    </>
  )

  const classes = cn(
    'block rounded-card border border-line bg-white p-4 transition-colors md:p-5',
    to && 'hover:border-brand',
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
    <div className={cn('stagger grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4', className)}>
      {children}
    </div>
  )
}

export function Panel({ title, description, action, children, className, bodyClassName }) {
  return (
    <section className={cn('rounded-card border border-line bg-white', className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="text-[17px] font-bold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-caption text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </section>
  )
}
