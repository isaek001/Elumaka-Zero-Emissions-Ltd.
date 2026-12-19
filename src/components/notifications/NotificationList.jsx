import { Link } from 'react-router-dom'
import { Bell, Check } from '@phosphor-icons/react'
import { NOTIFICATION_TYPES } from '../../lib/constants'
import { cn, timeAgo } from '../../lib/utils'
import { useShopHref } from '../../hooks/useShopBase'
import { EmptyState } from '../ui/States'
import { Button } from '../ui/Button'

const TYPE_ICONS = {
  order_placed: '📦',
}

export function NotificationList({
  items,
  onMarkRead,
  onMarkAllRead,
  marking = false,
  emptyTitle = 'No notifications yet',
  emptyDescription = 'Order, payment, shipping and collection updates will appear here.',
  showCustomer = false,
}) {
  const resolveLink = useShopHref()

  if (!items.length) {
    return <EmptyState icon={Bell} title={emptyTitle} description={emptyDescription} compact />
  }

  const unread = items.filter((item) => !item.is_read).length

  return (
    <div>
      {onMarkAllRead && unread > 0 && (
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-caption text-muted tnum">{unread} unread</p>
          <Button variant="ghost" size="sm" onClick={onMarkAllRead} loading={marking} icon={Check}>
            Mark all as read
          </Button>
        </div>
      )}
      <ul className="divide-y divide-line rounded-card border border-line bg-white">
        {items.map((item) => {
          const meta = NOTIFICATION_TYPES[item.type] ?? { label: 'Update', tone: 'neutral' }
          const body = (
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span
                className={cn(
                  'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                  item.is_read ? 'bg-surface text-muted' : 'bg-soft text-brand-dark',
                )}
                aria-hidden="true"
              >
                <Bell size={17} weight={item.is_read ? 'regular' : 'fill'} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className={cn('text-small', item.is_read ? 'font-medium text-ink' : 'font-semibold text-ink')}>
                    {item.title}
                  </p>
                  {!item.is_read && <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-label="Unread" />}
                  <span className="text-[11px] uppercase tracking-wide text-muted">{meta.label}</span>
                </div>
                <p className="mt-0.5 text-small leading-relaxed text-body">{item.body}</p>
                {showCustomer && item.customer_name && (
                  <p className="mt-1 text-caption text-muted">
                    To {item.customer_name} · {item.customer_email}
                  </p>
                )}
                <p className="mt-1 text-caption text-muted">{timeAgo(item.created_at)}</p>
              </div>
            </div>
          )

          return (
            <li key={item.id} className={cn('px-3.5 py-3', !item.is_read && 'bg-mint/40')}>
              <div className="flex items-start gap-2">
                {item.link ? (
                  <Link to={resolveLink(item.link)} className="min-w-0 flex-1" onClick={() => !item.is_read && onMarkRead?.(item.id)}>
                    {body}
                  </Link>
                ) : (
                  <div className="min-w-0 flex-1">{body}</div>
                )}
                {!item.is_read && onMarkRead && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(item.id)}
                    className="shrink-0 rounded p-1 text-[11px] font-semibold text-brand-dark hover:bg-mint"
                    aria-label="Mark notification as read"
                    title="Mark as read"
                  >
                    <Check size={15} weight="bold" />
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
