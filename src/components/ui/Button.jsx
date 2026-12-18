import { Link } from 'react-router-dom'
import { CircleNotch } from '@phosphor-icons/react'
import { cn } from '../../lib/utils'

const VARIANTS = {
  primary:
    'bg-brand text-cream border border-brand hover:bg-brand-dark hover:border-brand-dark active:bg-[#5f4929] disabled:bg-brand/40 disabled:border-brand/30',
  secondary:
    'bg-white text-ink border border-line hover:border-ink/55 hover:bg-paper active:bg-mint disabled:text-muted disabled:hover:border-line',
  outline:
    'bg-transparent text-ink border border-ink/45 hover:border-ink hover:bg-ink hover:text-cream disabled:text-muted disabled:hover:bg-transparent disabled:hover:text-muted',
  ghost:
    'bg-transparent text-body border border-transparent hover:bg-mint hover:text-ink disabled:text-muted',
  gold:
    'bg-gold text-brand-deep border border-gold hover:bg-gold-soft hover:border-gold-soft active:bg-fresh disabled:bg-gold/50 disabled:border-gold/40',
  light:
    'bg-cream text-ink border border-cream hover:bg-gold hover:border-gold active:bg-fresh disabled:bg-cream/50 disabled:border-cream/30',
  'outline-light':
    'bg-transparent text-cream border border-cream/45 hover:border-cream hover:bg-cream hover:text-ink disabled:text-cream/50',
  danger:
    'bg-danger text-white border border-danger hover:bg-[#883027] hover:border-[#883027] disabled:bg-danger/45',
  'danger-outline':
    'bg-white text-danger border border-danger/40 hover:bg-danger-soft disabled:text-danger/50',
  success:
    'bg-success text-white border border-success hover:bg-[#32593c] hover:border-[#32593c] disabled:bg-success/45',
  link: 'bg-transparent text-brand-dark border-0 hover:text-ink hover:underline px-0',
}

const SIZES = {
  sm: 'h-9 px-4 text-nav gap-1.5 rounded-btn',
  md: 'h-11 px-5 text-small gap-2 rounded-btn',
  lg: 'h-[52px] px-7 text-md gap-2 rounded-btn',
  icon: 'h-10 w-10 justify-center rounded-btn',
  'icon-sm': 'h-8 w-8 justify-center rounded-btn',
}

/**
 * Button with consistent focus, loading and disabled states.
 * Renders as a router Link when `to` is supplied.
 */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className,
  to,
  href,
  type = 'button',
  icon: IconComponent,
  iconRight: IconRight,
  fullWidth = false,
  ...rest
}) {
  const classes = cn(
    'inline-flex select-none items-center justify-center whitespace-nowrap font-semibold tracking-[0.01em]',
    'transition-[background-color,border-color,color,transform] duration-200 ease-out',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:ring-offset-2 focus-visible:ring-offset-cream',
    'active:translate-y-px',
    VARIANTS[variant] ?? VARIANTS.primary,
    SIZES[size] ?? SIZES.md,
    fullWidth && 'w-full',
    (disabled || loading) && 'pointer-events-none opacity-60',
    className,
  )

  const content = (
    <>
      {loading ? (
        <CircleNotch size={18} className="animate-spin" aria-hidden="true" />
      ) : (
        IconComponent && (
          <IconComponent
            size={size === 'sm' ? 15 : 18}
            weight="bold"
            aria-hidden="true"
            className="shrink-0"
          />
        )
      )}
      {children}
      {IconRight && !loading && (
        <IconRight
          size={16}
          weight="bold"
          aria-hidden="true"
          className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
        />
      )}
    </>
  )

  if (to && !disabled && !loading) {
    return (
      <Link to={to} className={cn('group', classes)} {...rest}>
        {content}
      </Link>
    )
  }
  if (href) {
    return (
      <a href={href} className={cn('group', classes)} {...rest}>
        {content}
      </a>
    )
  }
  return (
    <button type={type} className={cn('group', classes)} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  )
}

export function IconButton({ label, children, className, size = 'icon', ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center border border-line bg-white text-body',
        'transition-[border-color,color,background-color] duration-200 ease-out',
        'hover:border-ink hover:text-ink',
        'active:translate-y-px',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2',
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
