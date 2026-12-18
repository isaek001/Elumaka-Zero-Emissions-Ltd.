import { Check, Package, Truck, MapPin, House, CreditCard } from '@phosphor-icons/react'
import { cn, formatDateTime } from '../../lib/utils'
import { ITEM_STAGES, ITEM_STAGE_INDEX } from '../../lib/constants'
import { Badge, StatusBadge } from '../ui/Badge'
import { APPROVAL_STATUS, BATCH_STATUS, ORDER_STATUS, PAYMENT_STATUS, ORDER_ITEM_STATUS } from '../../lib/constants'

export function PaymentBadge({ status }) {
  return <StatusBadge map={PAYMENT_STATUS} status={status} />
}

export function ApprovalBadge({ status }) {
  return <StatusBadge map={APPROVAL_STATUS} status={status} />
}

export function OrderStatusBadge({ status }) {
  return <StatusBadge map={ORDER_STATUS} status={status} />
}

export function BatchStatusBadge({ status }) {
  return <StatusBadge map={BATCH_STATUS} status={status} />
}

export function ItemStatusBadge({ status }) {
  return <StatusBadge map={ORDER_ITEM_STATUS} status={status} />
}

/** Full chronological tracker for a purchased item. */
export function TrackingTimeline({ stage, timeline = {}, className }) {
  const currentIndex = ITEM_STAGE_INDEX[stage] ?? 0
  const rejected = stage === 'rejected'
  return (
    <ol className={cn('relative space-y-0', className)}>
      {ITEM_STAGES.map((step, index) => {
        const complete = !rejected && index <= currentIndex
        const current = !rejected && index === currentIndex
        const timestamp = timeline[step.key]
        const isLast = index === ITEM_STAGES.length - 1
        return (
          <li key={step.key} className="relative flex gap-3 pb-4 last:pb-0">
            {!isLast && (
              <span
                className={cn(
                  'absolute left-[11px] top-6 h-[calc(100%-14px)] w-0.5',
                  complete && index < currentIndex ? 'bg-brand' : 'bg-line',
                )}
                aria-hidden="true"
              />
            )}
            <span
              className={cn(
                'relative z-10 mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2',
                complete
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-muted',
              )}
            >
              {complete ? (
                <Check size={12} weight="bold" aria-hidden="true" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
              )}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p
                className={cn(
                  'text-small leading-tight',
                  current ? 'font-semibold text-brand-dark' : complete ? 'font-medium text-ink' : 'text-muted',
                )}
              >
                {step.label}
                {current && (
                  <span className="ml-2 rounded-badge bg-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand-dark">
                    Current
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-caption text-muted">
                {timestamp ? formatDateTime(timestamp) : complete ? 'Recorded' : 'Pending'}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** Compact step indicator for purchase cards. */
export function TrackerBar({ stage, className }) {
  const index = ITEM_STAGE_INDEX[stage] ?? 0
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-caption font-medium text-body">
          Step {Math.min(index + 1, ITEM_STAGES.length)} of {ITEM_STAGES.length} ·{' '}
          <span className="text-ink">{ITEM_STAGES[index]?.label}</span>
        </p>
        {stage === 'collected' && <Badge tone="success">Collected</Badge>}
      </div>
      <div className="mt-1.5 flex gap-1" aria-hidden="true">
        {ITEM_STAGES.map((step, stepIndex) => (
          <span
            key={step.key}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              stepIndex <= index ? 'bg-brand' : 'bg-line',
            )}
          />
        ))}
      </div>
    </div>
  )
}

const STAGE_ICONS = {
  placed: Package,
  approved: Check,
  assigned: Truck,
  shipped: Truck,
  arrived: MapPin,
  ready_for_pickup: MapPin,
  collected: House,
}

export function StageIcon({ stage, size = 18, className }) {
  const IconComponent = STAGE_ICONS[stage] ?? Package
  return <IconComponent size={size} className={className} aria-hidden="true" />
}

export function PaymentProviderTag({ provider }) {
  const label = String(provider || '').toLowerCase() === 'paystack' ? 'Paystack' : String(provider || 'Paystack')
  return (
    <span className="inline-flex items-center gap-1.5 text-caption text-body">
      <CreditCard size={14} aria-hidden="true" />
      {label}
    </span>
  )
}
