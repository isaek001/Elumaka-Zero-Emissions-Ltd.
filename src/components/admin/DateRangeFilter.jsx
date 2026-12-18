import { CalendarBlank } from '@phosphor-icons/react'
import { DATE_RANGE_OPTIONS } from '../../lib/constants'
import { cn } from '../../lib/utils'

export function DateRangeFilter({ value, onChange, className }) {
  const setKey = (key) => onChange({ ...value, key })

  return (
    <div className={cn('flex flex-wrap items-end gap-2', className)}>
      <label className="block">
        <span className="mb-1 block text-[11px] font-medium text-muted">Date range</span>
        <span className="relative block">
          <CalendarBlank
            size={15}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <select
            value={value.key}
            onChange={(event) => setKey(event.target.value)}
            className="h-9 rounded-input border border-line bg-white pl-8 pr-8 text-[13px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          >
            {DATE_RANGE_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </span>
      </label>
      {value.key === 'custom' && (
        <>
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-muted">From</span>
            <input
              type="date"
              value={value.from ?? ''}
              onChange={(event) => onChange({ ...value, from: event.target.value })}
              className="h-9 rounded-input border border-line bg-white px-2.5 text-[13px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-muted">To</span>
            <input
              type="date"
              value={value.to ?? ''}
              onChange={(event) => onChange({ ...value, to: event.target.value })}
              className="h-9 rounded-input border border-line bg-white px-2.5 text-[13px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </label>
        </>
      )}
    </div>
  )
}
