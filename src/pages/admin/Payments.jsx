import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MagnifyingGlass, Wallet } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { PAYMENT_STATUS, PAYMENT_PROVIDERS } from '../../lib/constants'
import { cn, formatDateTime, formatNaira, formatNumber } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Select } from '../../components/ui/Form'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { PaymentBadge, PaymentProviderTag } from '../../components/order/OrderPieces'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

export default function Payments() {
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [provider, setProvider] = useState('all')
  const { data: payments, loading, error, reload } = useAsync(
    () => api.payments.listAdmin({ status, search }),
    [status, search],
  )

  const rows = useMemo(
    () => (payments ?? []).filter((payment) => (provider === 'all' ? true : payment.provider === provider)),
    [payments, provider],
  )

  const summary = useMemo(() => {
    const list = payments ?? []
    const paid = list.filter((payment) => payment.status === 'paid')
    return {
      verified: paid.reduce((sum, payment) => sum + Number(payment.amount), 0),
      paidCount: paid.length,
      pending: list.filter((payment) => payment.status === 'pending').length,
      failed: list.filter((payment) => payment.status === 'failed').length,
      total: list.length,
    }
  }, [payments])

  return (
    <div>
      <PageHeader
        title="Payments"
        description="Every Paystack and Monnify attempt. Only transactions verified on the backend are treated as paid."
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Verified in this view</p>
          <p className="mt-1.5 text-[20px] font-bold leading-none text-ink tnum">{formatNaira(summary.verified)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Successful payments</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-success tnum">{formatNumber(summary.paidCount)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Pending</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-warning tnum">{formatNumber(summary.pending)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Failed</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-danger tnum">{formatNumber(summary.failed)}</p>
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="w-full max-w-md flex-1">
          <label className="mb-1 block text-[11px] font-medium text-muted" htmlFor="paymentSearch">
            Search payments
          </label>
          <div className="relative">
            <MagnifyingGlass
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="paymentSearch"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Reference or provider"
              className="field pl-9"
            />
          </div>
        </div>
        <div className="w-full sm:w-[190px]">
          <Select label="Payment status" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All statuses</option>
            {Object.entries(PAYMENT_STATUS).map(([value, meta]) => (
              <option key={value} value={value}>
                {meta.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-full sm:w-[170px]">
          <Select label="Provider" value={provider} onChange={(event) => setProvider(event.target.value)}>
            <option value="all">All providers</option>
            {PAYMENT_PROVIDERS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {loading && !payments && <LoadingBlock label="Loading payments…" />}
      {error && <ErrorState title="Could not load payments" message={error.message} onRetry={reload} />}

      {!error && payments && (
        <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
          {rows.length === 0 && !loading ? (
            <EmptyState
              icon={Wallet}
              title="No payments match these filters"
              description="Try a different status, provider or search term. New payment attempts appear here in real time."
            />
          ) : (
            <TableShell minWidth="min-w-[1040px]">
              <thead>
                <tr>
                  <Th>Reference</Th>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Provider</Th>
                  <Th align="right">Amount</Th>
                  <Th>Status</Th>
                  <Th>Initiated</Th>
                  <Th>Paid</Th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <TableEmpty colSpan={8}>No payments match these filters.</TableEmpty>
                ) : (
                  rows.map((payment) => (
                    <TableRow key={payment.id}>
                      <Td className="font-mono text-caption">{payment.reference}</Td>
                      <Td>
                        {payment.order_id ? (
                          <Link
                            to={`/admin/orders/${payment.order_id}`}
                            className="font-semibold text-brand-dark hover:underline"
                          >
                            {payment.order_number ?? 'View order'}
                          </Link>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </Td>
                      <Td className="text-caption text-body">{payment.customer_name ?? '—'}</Td>
                      <Td>
                        <PaymentProviderTag provider={payment.provider} />
                      </Td>
                      <Td align="right" className="tnum font-semibold">
                        {formatNaira(payment.amount)}
                      </Td>
                      <Td>
                        <PaymentBadge status={payment.status} />
                      </Td>
                      <Td className="whitespace-nowrap text-caption text-body">{formatDateTime(payment.created_at)}</Td>
                      <Td className="whitespace-nowrap text-caption text-body">
                        {payment.paid_at ? formatDateTime(payment.paid_at) : '—'}
                      </Td>
                    </TableRow>
                  ))
                )}
              </tbody>
            </TableShell>
          )}
          <p className="mt-3 text-caption text-muted">
            Showing {rows.length} of {summary.total} payment attempt(s) matching the current filters. Status
            <span className="mx-1 inline-flex items-center gap-1">
              {Object.entries(PAYMENT_STATUS).map(([value, meta]) => (
                <span key={value} className={cn('inline-flex items-center gap-1', value === 'paid' && 'font-semibold text-success')}>
                  {meta.label}
                </span>
              ))}
            </span>
            records are written by server-side verification and idempotent provider webhooks.
          </p>
        </div>
      )}
    </div>
  )
}
