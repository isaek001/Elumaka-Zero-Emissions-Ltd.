import { cn } from '../../lib/utils'
import { TONE_CLASSES } from '../../lib/constants'

export function Badge({ tone = 'neutral', children, className, dot = false, size = 'md' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-badge font-semibold whitespace-nowrap',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-caption',
        TONE_CLASSES[tone] ?? TONE_CLASSES.neutral,
        className,
      )}
    >
      {dot && (
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            tone === 'success' && 'bg-success',
            tone === 'warning' && 'bg-warning',
            tone === 'danger' && 'bg-danger',
            tone === 'info' && 'bg-info',
            tone === 'brand' && 'bg-brand',
            tone === 'neutral' && 'bg-muted',
          )}
        />
      )}
      {children}
    </span>
  )
}

export function StatusBadge({ map, status, className, dot = true }) {
  const meta = map[status] ?? { label: String(status ?? 'Unknown').replace(/_/g, ' '), tone: 'neutral' }
  return (
    <Badge tone={meta.tone} dot={dot} className={className}>
      {meta.label}
    </Badge>
  )
}
