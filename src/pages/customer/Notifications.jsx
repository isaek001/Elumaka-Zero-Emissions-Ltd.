import { Bell } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { PageHeader } from '../../components/ui/Card'
import { ErrorState, LoadingBlock } from '../../components/ui/States'
import { NotificationList } from '../../components/notifications/NotificationList'

export default function Notifications() {
  const toast = useToast()
  const { data: items, loading, error, reload, setData } = useAsync(() => api.notifications.listMine(), [])

  const markRead = async (id) => {
    setData((items ?? []).map((item) => (item.id === id ? { ...item, is_read: true } : item)))
    try {
      await api.notifications.markRead(id)
    } catch {
      toast.error('Could not mark the notification as read.')
      reload()
    }
  }

  const markAllRead = async () => {
    setData((items ?? []).map((item) => ({ ...item, is_read: true })))
    try {
      await api.notifications.markAllRead()
      toast.success('All notifications marked as read.')
    } catch {
      toast.error('Could not update your notifications.')
      reload()
    }
  }

  const unread = (items ?? []).filter((item) => !item.is_read).length

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Order, payment, approval, shipping and collection updates are recorded here."
        actions={
          unread > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1 text-caption font-semibold text-brand-dark">
              <Bell size={14} weight="fill" /> {unread} unread
            </span>
          ) : null
        }
      />

      {loading && <LoadingBlock label="Loading notifications…" />}
      {error && <ErrorState title="Could not load notifications" message={error.message} onRetry={reload} />}

      {!loading && !error && (
        <NotificationList items={items ?? []} onMarkRead={markRead} onMarkAllRead={markAllRead} />
      )}
    </div>
  )
}
