import { useState } from 'react'
import { ArrowClockwise, MagnifyingGlass, Scroll } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { formatDateTime, truncate } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { Pagination } from '../../components/ui/Navigation'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

const PAGE_SIZE = 20

const ENTITY_TONES = {
  order: 'brand',
  batch: 'info',
  collection: 'success',
  product: 'neutral',
  user: 'warning',
  settings: 'neutral',
  category: 'neutral',
  service: 'neutral',
  review: 'neutral',
}

function humanize(action) {
  return String(action ?? '')
    .replace(/_/g, ' ')
    .replace(/^\w/, (char) => char.toUpperCase())
}

function formatDetails(details) {
  if (!details || typeof details !== 'object') return '—'
  const entries = Object.entries(details).filter(([, value]) => value !== null && value !== undefined && value !== '')
  if (!entries.length) return '—'
  return entries
    .map(([key, value]) => `${key.replace(/_/g, ' ')}: ${typeof value === 'object' ? JSON.stringify(value) : value}`)
    .join(' · ')
}

export default function ActivityLogs() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useAsync(
    () => api.admin.activity({ search, page, pageSize: PAGE_SIZE }),
    [search, page],
  )

  const rows = data?.items ?? []

  return (
    <div>
      <PageHeader
        title="Activity logs"
        description="Audit trail of approvals, rejections, stock changes, batch movements, collections, role changes and settings updates."
        actions={
          <Button variant="secondary" icon={ArrowClockwise} onClick={reload} loading={loading}>
            Refresh
          </Button>
        }
      />

      <div className="relative mb-4 max-w-md">
        <MagnifyingGlass
          size={17}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder="Search by user, action or entity type"
          aria-label="Search activity logs"
          className="field pl-9"
        />
      </div>

      {loading && !data && <LoadingBlock label="Loading activity logs…" />}
      {error && <ErrorState title="Could not load activity logs" message={error.message} onRetry={reload} />}

      {!error && data && rows.length === 0 && !loading ? (
        <EmptyState
          icon={Scroll}
          title={search ? 'No activity matches your search' : 'No activity recorded yet'}
          description={
            search
              ? 'Try a different action, user name or entity type.'
              : 'Administrative actions such as approvals, batch changes, stock adjustments and collection records will appear here.'
          }
          action={
            search ? (
              <Button variant="secondary" onClick={() => setSearch('')}>
                Clear search
              </Button>
            ) : null
          }
        />
      ) : (
        !error &&
        data && (
          <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
            <TableShell minWidth="min-w-[980px]">
              <thead>
                <tr>
                  <Th>When</Th>
                  <Th>User</Th>
                  <Th>Action</Th>
                  <Th>Entity</Th>
                  <Th>Details</Th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <TableEmpty colSpan={5}>No activity matches this search.</TableEmpty>
                ) : (
                  rows.map((row) => {
                    const details = formatDetails(row.details)
                    return (
                      <TableRow key={row.id}>
                        <Td className="whitespace-nowrap text-caption text-body tnum">{formatDateTime(row.created_at)}</Td>
                        <Td className="font-medium">{row.user_name || 'System'}</Td>
                        <Td>
                          <span className="text-small font-medium text-ink">{humanize(row.action)}</span>
                          <span className="block font-mono text-[11px] text-muted">{row.action}</span>
                        </Td>
                        <Td>
                          <Badge tone={ENTITY_TONES[row.entity_type] ?? 'neutral'} size="sm">
                            {humanize(row.entity_type)}
                          </Badge>
                          {row.entity_id && (
                            <span className="mt-0.5 block max-w-[120px] truncate font-mono text-[10px] text-muted" title={row.entity_id}>
                              {row.entity_id}
                            </span>
                          )}
                        </Td>
                        <Td className="max-w-[340px] text-caption text-body" title={details !== '—' ? details : undefined}>
                          {truncate(details, 110)}
                        </Td>
                      </TableRow>
                    )
                  })
                )}
              </tbody>
            </TableShell>
            <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPageChange={setPage} />
          </div>
        )
      )}
    </div>
  )
}
