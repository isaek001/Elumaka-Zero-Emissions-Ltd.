import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MagnifyingGlass, Package, ShieldCheck } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAuth } from '../../context/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import { formatDateTime, formatNumber } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

export default function Collections() {
  const { isAdmin } = useAuth()
  const [search, setSearch] = useState('')
  const { data: records, loading, error, reload } = useAsync(() => api.collections.list({ search }), [search])

  const summary = useMemo(() => {
    const list = records ?? []
    return {
      records: list.length,
      units: list.reduce((sum, record) => sum + Number(record.quantity), 0),
      orders: new Set(list.map((record) => record.order_number).filter(Boolean)).size,
    }
  }, [records])

  const rows = records ?? []

  return (
    <div>
      <PageHeader
        title="Collection records"
        description="Immutable log of every unit handed over, who collected it, who authorised it and which officer recorded it."
        actions={
          <Button to="/admin/collections/verify" icon={ShieldCheck}>
            Verify &amp; record collection
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-3">
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Collection records shown</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNumber(summary.records)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Units collected</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-success tnum">{formatNumber(summary.units)}</p>
        </div>
        <div className="col-span-2 rounded-card border border-line bg-white p-3.5 md:col-span-1">
          <p className="text-[12px] font-medium text-body">Orders represented</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNumber(summary.orders)}</p>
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
          placeholder="Order number, customer, product or collector"
          aria-label="Search collection records"
          className="field pl-9"
        />
      </div>

      {loading && !records && <LoadingBlock label="Loading collection records…" />}
      {error && <ErrorState title="Could not load collection records" message={error.message} onRetry={reload} />}

      {!error && records && rows.length === 0 && !loading ? (
        <EmptyState
          icon={Package}
          title={search ? 'No collection records match your search' : 'No collections recorded yet'}
          description={
            search
              ? 'Try a different order number, customer name or product.'
              : 'When a customer collects units from an arrived or ready batch, the handover is recorded here.'
          }
          action={
            search ? (
              <Button variant="secondary" onClick={() => setSearch('')}>
                Clear search
              </Button>
            ) : (
              <Button to="/admin/collections/verify" icon={ShieldCheck}>
                Record a collection
              </Button>
            )
          }
        />
      ) : (
        !error &&
        records && (
          <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
            <TableShell minWidth="min-w-[1100px]">
              <thead>
                <tr>
                  <Th>Reference</Th>
                  <Th>Order</Th>
                  <Th>Product</Th>
                  <Th>Customer</Th>
                  <Th align="right">Qty</Th>
                  <Th>Collected by</Th>
                  <Th>Authorised by</Th>
                  <Th>Batch</Th>
                  <Th>Collected at</Th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <TableEmpty colSpan={9}>No collection records match this search.</TableEmpty>
                ) : (
                  rows.map((record) => (
                    <TableRow key={record.id}>
                      <Td className="whitespace-nowrap font-mono text-caption font-semibold">
                        {record.collection_reference}
                      </Td>
                      <Td>
                        {isAdmin && record.order_id ? (
                          <Link
                            to={`/admin/orders/${record.order_id}`}
                            className="font-semibold text-brand-dark hover:underline"
                          >
                            {record.order_number}
                          </Link>
                        ) : (
                          <span className="font-medium">{record.order_number ?? '—'}</span>
                        )}
                      </Td>
                      <Td>
                        <p className="max-w-[200px] truncate font-medium text-ink">{record.product_name}</p>
                      </Td>
                      <Td className="text-caption text-body">{record.customer_name}</Td>
                      <Td align="right" className="tnum font-semibold text-success">
                        {record.quantity}
                      </Td>
                      <Td>
                        <p className="font-medium text-ink">{record.collected_by}</p>
                        {(record.id_type || record.id_number) && (
                          <p className="text-caption text-muted">
                            {[record.id_type, record.id_number].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </Td>
                      <Td className="text-caption text-body">{record.authorised_by}</Td>
                      <Td className="text-caption text-body">{record.batch_number ?? '—'}</Td>
                      <Td className="whitespace-nowrap text-caption text-body">{formatDateTime(record.collected_at)}</Td>
                    </TableRow>
                  ))
                )}
              </tbody>
            </TableShell>
            {rows.some((record) => record.notes) && (
              <div className="mt-4 rounded-card border border-line bg-white p-4">
                <h2 className="mb-2 text-[15px] font-semibold text-ink">Collection notes</h2>
                <ul className="space-y-2">
                  {rows
                    .filter((record) => record.notes)
                    .map((record) => (
                      <li key={record.id} className="text-small text-body">
                        <span className="font-mono text-caption font-semibold text-brand-dark">
                          {record.collection_reference}
                        </span>
                        : {record.notes}
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        )
      )}
    </div>
  )
}
