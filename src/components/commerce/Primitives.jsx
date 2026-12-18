import { useState } from 'react'
import { Star, Sun, Minus, Plus } from '@phosphor-icons/react'
import { cn, discountPercent, formatNaira, formatNumber } from '../../lib/utils'

/** Image with a neutral placeholder when no image is available (never a fake product photo). */
export function ProductImage({ src, alt = 'Product image', className, imageClassName, contain = true }) {
  const [failed, setFailed] = useState(false)
  const showFallback = !src || failed
  return (
    <div className={cn('relative flex items-center justify-center overflow-hidden bg-surface', className)}>
      {showFallback ? (
        <div className="flex flex-col items-center justify-center gap-1.5 px-2 text-center text-muted">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand">
            <Sun size={24} weight="duotone" aria-hidden="true" />
          </span>
          <span className="text-[11px] font-medium leading-tight">Image unavailable</span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className={cn('h-full w-full', contain ? 'object-contain' : 'object-cover', imageClassName)}
        />
      )}
    </div>
  )
}

export function PriceTag({ price, compareAtPrice, size = 'md', className, showDiscount = false }) {
  const discount = discountPercent(price, compareAtPrice)
  const sizes = {
    sm: { current: 'text-[15px]', previous: 'text-caption' },
    md: { current: 'text-[18px]', previous: 'text-caption' },
    lg: { current: 'text-[24px] md:text-[28px]', previous: 'text-small' },
  }
  const chosen = sizes[size] ?? sizes.md
  return (
    <div className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-0.5', className)}>
      <span className={cn('tnum font-display font-semibold leading-tight tracking-[-0.02em] text-ink', chosen.current)}>
        {formatNaira(price)}
      </span>
      {discount > 0 && (
        <>
          <span className={cn('tnum text-muted line-through', chosen.previous)}>
            {formatNaira(compareAtPrice)}
          </span>
          {showDiscount && (
            <span className="rounded-full bg-gold px-2 py-0.5 text-[10.5px] font-bold text-brand-deep">
              -{discount}%
            </span>
          )}
        </>
      )}
    </div>
  )
}

export function RatingStars({ value = 0, count, size = 15, className, showValue = true, onChange }) {
  const interactive = typeof onChange === 'function'
  const rounded = Math.round(Number(value) * 2) / 2
  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      <div
        className="flex items-center gap-0.5"
        role={interactive ? 'radiogroup' : 'img'}
        aria-label={interactive ? 'Select a rating' : `Rated ${Number(value).toFixed(1)} out of 5`}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = rounded >= star
          const half = !filled && rounded >= star - 0.5
          const icon = interactive ? (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={Number(value) === star}
              aria-label={`${star} star${star > 1 ? 's' : ''}`}
              onClick={() => onChange(star)}
              className="rounded p-0.5 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <Star
                size={size + 5}
                weight={Number(value) >= star ? 'fill' : 'regular'}
                className={Number(value) >= star ? 'text-warning' : 'text-line-strong'}
              />
            </button>
          ) : (
            <Star
              key={star}
              size={size}
              weight={filled || half ? 'fill' : 'regular'}
              className={filled || half ? 'text-warning' : 'text-line-strong'}
              aria-hidden="true"
            />
          )
          return icon
        })}
      </div>
      {!interactive && showValue && count !== undefined && count > 0 && (
        <span className="text-caption text-body tnum">
          <span className="font-semibold text-ink">{Number(value || 0).toFixed(1)}</span> ({formatNumber(count)})
        </span>
      )}
      {!interactive && showValue && count === undefined && value > 0 && (
        <span className="text-caption font-semibold text-ink tnum">{Number(value).toFixed(1)}</span>
      )}
    </div>
  )
}

export function QuantityStepper({ value, onChange, min = 1, max = 99, size = 'md', disabled = false, label = 'Quantity' }) {
  const buttonSize = size === 'sm' ? 'h-9 w-9' : 'h-11 w-11'
  const clamp = (next) => Math.min(Math.max(next, min), Math.max(max, min))
  return (
    <div
      className="inline-flex items-center rounded-btn border border-line bg-white"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        className={cn(
          'flex items-center justify-center rounded-l-btn text-ink transition-colors hover:bg-surface disabled:text-muted/50 disabled:hover:bg-white',
          buttonSize,
        )}
        onClick={() => onChange(clamp(Number(value) - 1))}
        disabled={disabled || Number(value) <= min}
        aria-label="Decrease quantity"
      >
        <Minus size={15} weight="bold" />
      </button>
      <span className={cn('tnum select-none text-center font-semibold text-ink', size === 'sm' ? 'w-9 text-small' : 'w-11 text-md')} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={cn(
          'flex items-center justify-center rounded-r-btn text-ink transition-colors hover:bg-surface disabled:text-muted/50 disabled:hover:bg-white',
          buttonSize,
        )}
        onClick={() => onChange(clamp(Number(value) + 1))}
        disabled={disabled || Number(value) >= max}
        aria-label="Increase quantity"
      >
        <Plus size={15} weight="bold" />
      </button>
    </div>
  )
}
