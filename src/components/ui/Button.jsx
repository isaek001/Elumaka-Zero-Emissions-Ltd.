import { Link } from 'react-router-dom'
import { CircleNotch } from '@phosphor-icons/react'
import { cn } from '../../lib/utils'

const VARIANTS = {
  primary: 'btn-shine bg-brand text-white border border-brand hover:bg-brand-dark hover:border-brand-dark active:bg-brand-deep',
  secondary: 'bg-white text-ink border border-line-strong hover:border-ink hover:bg-surface active:bg-mint',
  outline: 'bg-transparent text-brand border border-brand hover:bg-mint active:bg-soft',
  ghost: 'bg-transparent text-body border border-transparent hover:bg-surface hover:text-ink',
  gold: 'btn-shine bg-gold text-brand-deep border border-gold hover:bg-gold-soft hover:border-gold-soft',
  light: 'bg-white text-ink border border-white hover:bg-mint hover:border-mint',
  'outline-light': 'bg-transparent text-white border border-white/60 hover:border-white hover:bg-white/10',
  danger: 'bg-danger text-white border border-danger hover:bg-danger/90',
  'danger-outline': 'bg-white text-danger border border-danger/40 hover:border-danger hover:bg-danger-soft',
  success: 'bg-success text-white border border-success hover:bg-success/90',
  link: 'bg-transparent text-brand border-0 hover:underline px-0',
}

const SIZES = {
  sm: 'h-9 px-4 text-nav gap-1.5 rounded-btn',
  md: 'h-11 px-5 text-small gap-2 rounded-btn',
  lg: 'h-[52px] px-6 text-md gap-2.5 rounded-btn',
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
    'inline-flex select-none items-center justify-center whitespace-nowrap font-semibold',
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
          className="shrink-0"
        />
      )}
    </>
  )

  if (to && !disabled && !loading) {
    return (
      <Link to={to} className={cn('app-button', classes)} {...rest}>
        {content}
      </Link>
    )
  }
  if (href) {
    return (
      <a href={href} className={cn('app-button', classes)} {...rest}>
        {content}
      </a>
    )
  }
  return (
    <button type={type} className={classes} disabled={disabled || loading} {...rest}>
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
        'app-button inline-flex items-center justify-center border border-line bg-white text-body',
        'hover:border-ink hover:text-ink',
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
