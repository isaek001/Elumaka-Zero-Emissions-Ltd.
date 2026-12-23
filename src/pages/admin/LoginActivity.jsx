import { useState } from 'react'
import { MagnifyingGlass, SignIn } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { formatDateTime } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

function shortAgent(agent) {
  if (!agent) return 'Unknown device'
  const browser =
    /Edg\//.test(agent) ? 'Edge' : /Chrome\//.test(agent) ? 'Chrome' : /Firefox\//.test(agent) ? 'Firefox' : /Safari\//.test(agent) ? 'Safari' : 'Browser'
  const os = /Windows/.test(agent) ? 'Windows' : /Android/.test(agent) ? 'Android' : /iPhone|iPad/.test(agent) ? 'iOS' : /Mac OS X/.test(agent) ? 'macOS' : /Linux/.test(agent) ? 'Linux' : 'Unknown OS'
  return `${browser} on ${os}`
}

export default function LoginActivity() {
  const [search, setSearch] = useState('')
  const { data, loading, error, reload } = useAsync(() => api.admin.loginActivity({ search }), [search])

  const rows = data ?? []
  const successful = rows.filter((row) => row.status === 'success').length
  const failed = rows.filter((row) => row.status !== 'success').length

  return (
    <div>
      <PageHeader
        title="Login activity"
        description="Sign-in attempts recorded for customer and staff accounts, including failed attempts."
      />

      <div className="mb-4 grid grid-cols-3 gap-2.5">
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-caption font-medium text-body">Attempts shown</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{rows.length}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-caption font-medium text-body">Successful</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-success tnum">{successful}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-caption font-medium text-body">Failed</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-danger tnum">{failed}</p>
        </div>
      </div>

      <div className="relative mb-4 max-w-md">
        <MagnifyingGlass
          size={17}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by email or status"
          aria-label="Search login activity"
          className="field pl-9"
        />
      </div>

      {loading && !data && <LoadingBlock label="Loading login activity…" />}
      {error && <ErrorState title="Could not load login activity" message={error.message} onRetry={reload} />}

      {!error && data && rows.length === 0 ? (
        <EmptyState
          icon={SignIn}
          title={search ? 'No login attempts match your search' : 'No login activity recorded yet'}
          description={
            search
              ? 'Try searching for an email address.'
              : 'Sign-in attempts will appear here as users sign in to their accounts.'
          }
        />
      ) : (
        !error &&
        data && (
          <TableShell minWidth="min-w-[760px]">
            <thead>
              <tr>
                <Th>Email</Th>
                <Th>Status</Th>
                <Th>Device</Th>
                <Th>Date and time</Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <TableEmpty colSpan={4}>No login attempts match this search.</TableEmpty>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <Td className="font-medium">{row.email}</Td>
                    <Td>
                      {row.status === 'success' ? (
                        <Badge tone="success">Success</Badge>
                      ) : (
                        <Badge tone="danger">Failed</Badge>
                      )}
                    </Td>
                    <Td className="text-caption text-body">{shortAgent(row.user_agent)}</Td>
                    <Td className="text-caption text-body tnum">{formatDateTime(row.created_at)}</Td>
                  </TableRow>
                ))
              )}
            </tbody>
          </TableShell>
        )
      )}
    </div>
  )
}
