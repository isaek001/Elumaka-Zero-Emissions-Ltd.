import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, EnvelopeSimple, MapPin, Phone, ShieldCheck, UserCircle } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { ROLE_LABELS, ROLES } from '../../lib/constants'
import { formatDate, formatDateTime, formatNaira, initials } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Form'
import { Badge } from '../../components/ui/Badge'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { OrderSummaryCard } from '../../components/order/OrderSummaryCard'
import { PaymentBadge } from '../../components/order/OrderPieces'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

export default function CustomerDetail() {
  const { id } = useParams()
  const { user, refresh: refreshSession } = useAuth()
  const toast = useToast()
  const { data: customer, loading, error, reload } = useAsync(() => api.admin.customer(id), [id])
  const [role, setRole] = useState('customer')
  const [savingRole, setSavingRole] = useState(false)

  useEffect(() => {
    if (customer?.roles?.length) setRole(customer.roles[0])
  }, [customer])

  const saveRole = async () => {
    setSavingRole(true)
    try {
      await api.admin.setRole(customer.id, role)
      toast.success(`${customer.full_name} is now set to ${ROLE_LABELS[role]}.`)
      if (customer.id === user?.id) await refreshSession?.()
      reload()
    } catch (roleError) {
      toast.error(roleError.message || 'Could not update this role.')
    } finally {
      setSavingRole(false)
    }
  }

  if (loading) return <LoadingBlock label="Loading customer…" />
  if (error) return <ErrorState title="Could not load this customer" message={error.message} onRetry={reload} />
  if (!customer) {
    return (
      <EmptyState
        icon={UserCircle}
        title="Customer not found"
        description="This account does not exist or has been removed."
        action={
          <Button to="/admin/customers" icon={ArrowLeft}>
            Back to customers
          </Button>
        }
      />
    )
  }

  const paidTotal = (customer.payments ?? [])
    .filter((payment) => payment.status === 'paid')
    .reduce((sum, payment) => sum + Number(payment.amount), 0)
  const currentRole = customer.roles?.[0] ?? 'customer'

  return (
    <div>
      <Link
        to="/admin/customers"
        className="mb-3 inline-flex items-center gap-1.5 text-caption font-medium text-body hover:text-brand-dark"
      >
        <ArrowLeft size={14} /> Back to customers
      </Link>

      <PageHeader
        title={customer.full_name}
        description={`Customer since ${formatDate(customer.created_at)}`}
        actions={<Badge tone="brand">{ROLE_LABELS[currentRole] ?? currentRole}</Badge>}
      />

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
            <div className="rounded-card border border-line bg-white p-3.5">
              <p className="text-caption font-medium text-body">Orders</p>
              <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{customer.orders.length}</p>
            </div>
            <div className="rounded-card border border-line bg-white p-3.5">
              <p className="text-caption font-medium text-body">Verified spend</p>
              <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNaira(paidTotal)}</p>
            </div>
            <div className="col-span-2 rounded-card border border-line bg-white p-3.5 md:col-span-1">
              <p className="text-caption font-medium text-body">Payment attempts</p>
              <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{customer.payments.length}</p>
            </div>
          </div>

          <section>
            <h2 className="mb-2.5 text-[16px] font-semibold text-ink">Orders</h2>
            {customer.orders.length === 0 ? (
              <EmptyState compact icon={UserCircle} title="No orders yet" description="This customer has not placed an order." />
            ) : (
              <div className="space-y-3">
                {customer.orders.map((order) => (
                  <OrderSummaryCard key={order.id} order={order} href={`/admin/orders/${order.id}`} />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-2.5 text-[16px] font-semibold text-ink">Payments</h2>
            {customer.payments.length === 0 ? (
              <EmptyState compact icon={UserCircle} title="No payment attempts" />
            ) : (
              <TableShell minWidth="min-w-[640px]">
                <thead>
                  <tr>
                    <Th>Reference</Th>
                    <Th>Provider</Th>
                    <Th align="right">Amount</Th>
                    <Th>Status</Th>
                    <Th>Date</Th>
                  </tr>
                </thead>
                <tbody>
                  {customer.payments.length === 0 ? (
                    <TableEmpty colSpan={5}>No payments.</TableEmpty>
                  ) : (
                    [...customer.payments]
                      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                      .map((payment) => (
                        <TableRow key={payment.id}>
                          <Td className="font-mono text-caption">{payment.reference}</Td>
                          <Td className="capitalize">{payment.provider}</Td>
                          <Td align="right" className="font-semibold tnum">
                            {formatNaira(payment.amount)}
                          </Td>
                          <Td>
                            <PaymentBadge status={payment.status} />
                          </Td>
                          <Td className="text-caption text-body">{formatDateTime(payment.created_at)}</Td>
                        </TableRow>
                      ))
                  )}
                </tbody>
              </TableShell>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-card border border-line bg-white p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-soft text-body font-bold text-brand-dark">
                {initials(customer.full_name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-small font-semibold text-ink">{customer.full_name}</p>
                <p className="truncate text-caption text-muted">{customer.email}</p>
              </div>
            </div>
            <dl className="mt-4 space-y-3 text-small">
              <div className="flex items-start gap-2.5">
                <EnvelopeSimple size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-caption text-muted">Email</dt>
                  <dd className="break-all text-ink">{customer.email}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <dt className="text-caption text-muted">Phone</dt>
                  <dd className="text-ink tnum">{customer.phone || 'Not provided'}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <dt className="text-caption text-muted">Address</dt>
                  <dd className="text-ink">
                    {[customer.address, customer.city, customer.state].filter(Boolean).join(', ') || 'Not provided'}
                  </dd>
                </div>
              </div>
            </dl>
          </section>

          <section className="rounded-card border border-line bg-white p-4">
            <h2 className="flex items-center gap-1.5 text-[16px] font-semibold text-ink">
              <ShieldCheck size={18} className="text-brand-dark" /> Role management
            </h2>
            <p className="mt-1 text-caption text-body">
              Roles control what an account can access. Role changes are recorded in the activity log. An account
              holds a single role at a time.
            </p>
            <div className="mt-3">
              <Select label="Account role" value={role} onChange={(event) => setRole(event.target.value)}>
                {Object.values(ROLES).map((value) => (
                  <option key={value} value={value}>
                    {ROLE_LABELS[value]}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              className="mt-3"
              fullWidth
              onClick={saveRole}
              loading={savingRole}
              disabled={role === currentRole}
            >
              Update role
            </Button>
            <p className="mt-2 text-caption text-muted">
              Current role: <strong className="font-semibold text-ink">{ROLE_LABELS[currentRole] ?? currentRole}</strong>
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
