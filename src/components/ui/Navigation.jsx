import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { cn, formatNumber } from '../../lib/utils'
import { Button } from './Button'

export function Pagination({ page, pageSize, total, onPageChange, className }) {
  const pages = Math.max(Math.ceil(total / pageSize), 1)
  if (pages <= 1) return null
  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, total)
  return (
    <nav
      className={cn('flex flex-wrap items-center justify-between gap-3 pt-4', className)}
      aria-label="Pagination"
    >
      <p className="text-caption text-muted">
        Showing <span className="tnum font-medium text-ink">{formatNumber(start)}</span>–
        <span className="tnum font-medium text-ink">{formatNumber(end)}</span> of{' '}
        <span className="tnum font-medium text-ink">{formatNumber(total)}</span>
      </p>
      <div className="flex items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          icon={CaretLeft}
          aria-label="Previous page"
        >
          Previous
        </Button>
        <span className="px-2 text-caption text-body tnum">
          Page {page} of {pages}
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
          iconRight={CaretRight}
          aria-label="Next page"
        >
          Next
        </Button>
      </div>
    </nav>
  )
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cn('no-scrollbar flex gap-1 overflow-x-auto border-b border-line', className)} role="tablist">
      {tabs.map((tab) => {
        const active = value === tab.id
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative whitespace-nowrap px-3 py-2.5 text-small font-medium transition-colors',
              active ? 'font-semibold text-brand' : 'text-body hover:text-ink',
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span
                className={cn(
                  'ml-1.5 rounded-full px-1.5 py-0.5 text-micro font-semibold tnum',
                  active ? 'bg-soft text-brand-dark' : 'bg-surface text-muted',
                )}
              >
                {tab.count}
              </span>
            )}
            {active && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-brand" />}
          </button>
        )
      })}
    </div>
  )
}

export function ProgressBar({ value, max = 100, tone = 'brand', label, className, showValue = false }) {
  const pct = Math.min(Math.max((Number(value) / (Number(max) || 1)) * 100, 0), 100)
  const tones = {
    brand: 'bg-brand',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
    info: 'bg-info',
  }
  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="mb-1 flex items-center justify-between text-caption">
          <span className="text-body">{label}</span>
          {showValue && <span className="tnum font-medium text-ink">{Math.round(pct)}%</span>}
        </div>
      )}
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
        <div className={cn('bar-grow h-full rounded-full transition-[width] duration-500', tones[tone])} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
