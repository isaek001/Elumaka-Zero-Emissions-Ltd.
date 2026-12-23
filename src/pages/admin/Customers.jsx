import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MagnifyingGlass, Users } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { formatDate, formatNaira, formatNumber } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

export default function Customers() {
  const [search, setSearch] = useState('')
  const { data: customers, loading, error, reload } = useAsync(() => api.admin.customers({ search }), [search])

  const totalSpent = (customers ?? []).reduce((sum, customer) => sum + Number(customer.total_spent ?? 0), 0)
  const withOrders = (customers ?? []).filter((customer) => customer.order_count > 0).length

  return (
    <div>
      <PageHeader
        title="Customers"
        description="Everyone with a customer account, their order history and lifetime verified spend."
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-3">
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-caption font-medium text-body">Customers shown</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNumber((customers ?? []).length)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-caption font-medium text-body">Have placed orders</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNumber(withOrders)}</p>
        </div>
        <div className="col-span-2 rounded-card border border-line bg-white p-3.5 md:col-span-1">
          <p className="text-caption font-medium text-body">Verified spend (shown)</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNaira(totalSpent)}</p>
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
          placeholder="Search by name, email or phone"
          aria-label="Search customers"
          className="field pl-9"
        />
      </div>

      {loading && !customers && <LoadingBlock label="Loading customers…" />}
      {error && <ErrorState title="Could not load customers" message={error.message} onRetry={reload} />}

      {!error && (customers ?? []).length === 0 && !loading ? (
        <EmptyState
          icon={Users}
          title={search ? 'No customers match your search' : 'No customers yet'}
          description={search ? 'Try a different name, email or phone number.' : 'New customer registrations will appear here.'}
        />
      ) : (
        customers && (
          <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
            <TableShell minWidth="min-w-[900px]">
              <thead>
                <tr>
                  <Th>Customer</Th>
                  <Th>Phone</Th>
                  <Th>Email status</Th>
                  <Th align="right">Orders</Th>
                  <Th align="right">Verified spend</Th>
                  <Th>Joined</Th>
                  <Th>Last order</Th>
                  <Th align="right">Action</Th>
                </tr>
              </thead>
              <tbody>
                {customers.length === 0 ? (
                  <TableEmpty colSpan={8}>No customers match this search.</TableEmpty>
                ) : (
                  customers.map((customer) => (
                    <TableRow key={customer.id}>
                      <Td>
                        <Link to={`/admin/customers/${customer.id}`} className="block">
                          <span className="block font-medium text-ink hover:text-brand-dark">{customer.full_name}</span>
                          <span className="block text-caption text-muted">{customer.email}</span>
                        </Link>
                      </Td>
                      <Td className="tnum">{customer.phone || '—'}</Td>
                      <Td>
                        {customer.email_verified ? (
                          <Badge tone="success">Verified</Badge>
                        ) : (
                          <Badge tone="warning">Unverified</Badge>
                        )}
                      </Td>
                      <Td align="right" className="tnum font-medium">
                        {formatNumber(customer.order_count)}
                      </Td>
                      <Td align="right" className="tnum font-semibold">
                        {formatNaira(customer.total_spent)}
                      </Td>
                      <Td className="text-caption text-body">{formatDate(customer.created_at)}</Td>
                      <Td className="text-caption text-body">
                        {customer.last_order_at ? formatDate(customer.last_order_at) : 'No orders'}
                      </Td>
                      <Td align="right">
                        <Link
                          to={`/admin/customers/${customer.id}`}
                          className="inline-flex items-center gap-1 text-caption font-semibold text-brand-dark hover:underline"
                        >
                          View <ArrowRight size={13} weight="bold" />
                        </Link>
                      </Td>
                    </TableRow>
                  ))
                )}
              </tbody>
            </TableShell>
          </div>
        )
      )}
    </div>
  )
}
