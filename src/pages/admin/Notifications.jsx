import { useMemo, useState } from 'react'
import { Bell, MagnifyingGlass } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { NOTIFICATION_TYPES } from '../../lib/constants'
import { cn } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Form'
import { ErrorState, LoadingBlock } from '../../components/ui/States'
import { NotificationList } from '../../components/notifications/NotificationList'

export default function Notifications() {
  const { data, loading, error, reload } = useAsync(() => api.notifications.listAdmin(), [])
  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (data ?? []).filter((item) => {
      if (type !== 'all' && item.type !== type) return false
      if (!q) return true
      return `${item.title} ${item.body} ${item.customer_name ?? ''} ${item.customer_email ?? ''}`
        .toLowerCase()
        .includes(q)
    })
  }, [data, search, type])

  const unread = (data ?? []).filter((item) => !item.is_read).length

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Every notification sent to customers for order, payment, approval, shipping and collection events. Generated automatically by the workflow."
        actions={
          <Button variant="secondary" icon={Bell} onClick={reload} loading={loading}>
            Refresh
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-3">
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Notifications sent</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{(data ?? []).length}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Unread by customers</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-brand-dark tnum">{unread}</p>
        </div>
        <div className="col-span-2 rounded-card border border-line bg-white p-3.5 md:col-span-1">
          <p className="text-[12px] font-medium text-body">Matching filters</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{rows.length}</p>
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="w-full max-w-md flex-1">
          <label className="mb-1 block text-[11px] font-medium text-muted" htmlFor="adminNotificationSearch">
            Search notifications
          </label>
          <div className="relative">
            <MagnifyingGlass
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="adminNotificationSearch"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Customer, email, title or message"
              className="field pl-9"
            />
          </div>
        </div>
        <div className="w-full sm:w-[220px]">
          <Select label="Notification type" value={type} onChange={(event) => setType(event.target.value)}>
            <option value="all">All types</option>
            {Object.entries(NOTIFICATION_TYPES).map(([value, meta]) => (
              <option key={value} value={value}>
                {meta.label}
              </option>
            ))}
          </Select>
        </div>
        {(search || type !== 'all') && (
          <Button
            variant="ghost"
            size="sm"
            className="sm:mb-1"
            onClick={() => {
              setSearch('')
              setType('all')
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {loading && !data && <LoadingBlock label="Loading notifications…" />}
      {error && <ErrorState title="Could not load notifications" message={error.message} onRetry={reload} />}

      {!error && data && (
        <div className={cn(loading && 'opacity-60 transition-opacity')}>
          <NotificationList
            items={rows}
            showCustomer
            emptyTitle={search || type !== 'all' ? 'No notifications match these filters' : 'No notifications have been sent yet'}
            emptyDescription={
              search || type !== 'all'
                ? 'Try a different notification type or search term.'
                : 'Customers receive notifications when they place orders, when payments are confirmed, and at each shipping and collection milestone.'
            }
          />
        </div>
      )}
    </div>
  )
}
