import { Link } from 'react-router-dom'
import { CircleNotch } from '@phosphor-icons/react'
import { cn } from '../../lib/utils'

const VARIANTS = {
  primary:
    'bg-brand text-white border border-brand hover:bg-brand-dark hover:border-brand-dark hover:shadow-[0_4px_14px_rgba(22,163,74,0.3)] active:bg-brand-deep active:shadow-none disabled:bg-brand/45 disabled:border-brand/30 disabled:shadow-none',
  secondary:
    'bg-white text-brand-dark border border-line hover:border-brand hover:bg-mint hover:shadow-[0_2px_8px_rgba(22,163,74,0.1)] active:bg-soft disabled:text-muted disabled:hover:bg-white disabled:hover:border-line disabled:shadow-none',
  outline:
    'bg-transparent text-ink border border-line-strong hover:border-brand hover:text-brand-dark hover:shadow-[0_2px_8px_rgba(22,163,74,0.08)] disabled:text-muted disabled:shadow-none',
  ghost:
    'bg-transparent text-body border border-transparent hover:bg-mint hover:text-ink disabled:text-muted',
  danger:
    'bg-danger text-white border border-danger hover:bg-[#b91c1c] hover:border-[#b91c1c] hover:shadow-[0_4px_14px_rgba(220,38,38,0.25)] disabled:bg-danger/45 disabled:shadow-none',
  'danger-outline':
    'bg-white text-danger border border-danger/40 hover:bg-danger-soft hover:shadow-[0_2px_8px_rgba(220,38,38,0.1)] disabled:text-danger/50 disabled:shadow-none',
  success:
    'bg-success text-white border border-success hover:bg-brand-dark hover:shadow-[0_4px_14px_rgba(21,128,61,0.25)] disabled:bg-success/45 disabled:shadow-none',
  link: 'bg-transparent text-brand-dark border-0 hover:text-brand hover:underline px-0 hover:shadow-none',
}

const SIZES = {
  sm: 'h-9 px-3.5 text-nav gap-1.5 rounded-lg',
  md: 'h-11 px-4.5 text-small gap-2 rounded-xl',
  lg: 'h-12 px-6 text-md gap-2 rounded-xl',
  icon: 'h-10 w-10 justify-center rounded-xl',
  'icon-sm': 'h-8 w-8 justify-center rounded-lg',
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
    'inline-flex select-none items-center justify-center font-semibold',
    'transition-all duration-200 ease-out',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2',
    'active:translate-y-px active:scale-[0.98]',
    VARIANTS[variant] ?? VARIANTS.primary,
    SIZES[size] ?? SIZES.md,
    fullWidth && 'w-full',
    (disabled || loading) && 'pointer-events-none opacity-70 shadow-none',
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
            className="transition-transform duration-200 group-hover:scale-110"
          />
        )
      )}
      {children}
      {IconRight && !loading && (
        <IconRight
          size={16}
          weight="bold"
          aria-hidden="true"
          className="transition-transform duration-200 group-hover:translate-x-0.5"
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
        'transition-all duration-200 ease-out',
        'hover:border-brand hover:text-brand-dark hover:shadow-[0_2px_8px_rgba(22,163,74,0.1)]',
        'active:scale-95',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}