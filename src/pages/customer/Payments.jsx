import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Wallet } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { formatDateTime, formatNaira } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { PaymentBadge } from '../../components/order/OrderPieces'
import { TableShell, Th, Td, TableRow, TableEmpty, Toolbar } from '../../components/admin/Table'
import { Select } from '../../components/ui/Form'

export default function Payments() {
  const { data, loading, error, reload } = useAsync(() => api.payments.listMine(), [])
  const [status, setStatus] = useState('all')

  const payments = useMemo(
    () => (data ?? []).filter((payment) => (status === 'all' ? true : payment.status === status)),
    [data, status],
  )

  const totals = useMemo(() => {
    const paid = (data ?? []).filter((payment) => payment.status === 'paid')
    return {
      paid: paid.reduce((sum, payment) => sum + Number(payment.amount), 0),
      count: paid.length,
      pending: (data ?? []).filter((payment) => payment.status === 'pending').length,
      failed: (data ?? []).filter((payment) => payment.status === 'failed').length,
    }
  }, [data])

  return (
    <div>
      <PageHeader
        title="Payments"
        description="Every payment attempt linked to your orders. Verified payments are confirmed on our backend before an order is marked as paid."
      />

      {loading && <LoadingBlock label="Loading your payments…" />}
      {error && <ErrorState title="Could not load your payments" message={error.message} onRetry={reload} />}

      {!loading && !error && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-4">
            <div className="rounded-card border border-line bg-white p-3.5">
              <p className="text-caption font-medium text-body">Total verified</p>
              <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNaira(totals.paid)}</p>
            </div>
            <div className="rounded-card border border-line bg-white p-3.5">
              <p className="text-caption font-medium text-body">Successful payments</p>
              <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{totals.count}</p>
            </div>
            <div className="rounded-card border border-line bg-white p-3.5">
              <p className="text-caption font-medium text-body">Pending</p>
              <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{totals.pending}</p>
            </div>
            <div className="rounded-card border border-line bg-white p-3.5">
              <p className="text-caption font-medium text-body">Failed</p>
              <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{totals.failed}</p>
            </div>
          </div>

          <Toolbar>
            <div className="w-full max-w-[220px]">
              <Select
                label="Payment status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="h-9 py-2"
              >
                <option value="all">All statuses</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="abandoned">Abandoned</option>
                <option value="refunded">Refunded</option>
              </Select>
            </div>
          </Toolbar>

          {(data ?? []).length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No payments yet"
              description="Payments you initiate at checkout will be listed here with their verification status."
            />
          ) : (
            <TableShell minWidth="min-w-[820px]">
              <thead>
                <tr>
                  <Th>Reference</Th>
                  <Th>Order</Th>
                  <Th>Provider</Th>
                  <Th align="right">Amount</Th>
                  <Th>Status</Th>
                  <Th>Initiated</Th>
                  <Th>Paid</Th>
                  <Th align="right">Action</Th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <TableEmpty colSpan={8}>No payments match this status.</TableEmpty>
                ) : (
                  payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <Td className="font-mono text-caption">{payment.reference}</Td>
                      <Td className="font-medium">{payment.order?.order_number ?? '—'}</Td>
                      <Td className="capitalize">{payment.provider}</Td>
                      <Td align="right" className="font-semibold tnum">
                        {formatNaira(payment.amount)}
                      </Td>
                      <Td>
                        <PaymentBadge status={payment.status} />
                      </Td>
                      <Td className="text-caption text-body">{formatDateTime(payment.created_at)}</Td>
                      <Td className="text-caption text-body">{payment.paid_at ? formatDateTime(payment.paid_at) : '—'}</Td>
                      <Td align="right">
                        {payment.order?.id ? (
                          <Link to={`/account/orders/${payment.order.id}`} className="text-nav font-semibold text-brand-dark hover:underline">
                            View order
                          </Link>
                        ) : (
                          '—'
                        )}
                      </Td>
                    </TableRow>
                  ))
                )}
              </tbody>
            </TableShell>
          )}

          {(data ?? []).some((payment) => payment.status === 'pending') && (
            <p className="mt-3 text-caption text-muted">
              Pending payments can be completed from the related order page. Nothing is marked as paid until our
              backend verifies the transaction.
            </p>
          )}
        </>
      )}
    </div>
  )
}
