import { Link } from 'react-router-dom'
import { ArrowRight } from '@phosphor-icons/react'
import { cn, formatNaira } from '../../lib/utils'
import { Badge } from '../ui/Badge'
import { ApprovalBadge, OrderStatusBadge, PaymentBadge } from '../order/OrderPieces'
import { ProductImage } from '../commerce/Primitives'

export function OrderSummaryCard({ order, href, showCustomer = false, className }) {
  const itemCount = (order.items ?? []).reduce((sum, item) => sum + item.quantity, 0)
  return (
    <article className={cn('rounded-card border border-line bg-white', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted">Order</p>
            <p className="text-small font-semibold text-ink">{order.order_number}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted">Placed</p>
            <p className="text-small text-ink">{new Date(order.placed_at ?? order.created_at).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
          </div>
          {showCustomer && (
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted">Customer</p>
              <p className="text-small text-ink">{order.customer_name}</p>
            </div>
          )}
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted">Items</p>
            <p className="text-small text-ink tnum">{itemCount}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <PaymentBadge status={order.payment_status} />
          <ApprovalBadge status={order.approval_status} />
        </div>
      </div>

      <div className="px-4 py-3">
        <ul className="divide-y divide-line">
          {(order.items ?? []).slice(0, 3).map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
              <ProductImage
                src={item.product_image}
                alt={item.product_name}
                className="h-11 w-11 shrink-0 rounded-md border border-line bg-surface"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-small text-ink">{item.product_name}</p>
                <p className="text-caption text-muted tnum">
                  {item.quantity} × {formatNaira(item.unit_price)}
                </p>
              </div>
              <p className="shrink-0 text-small font-medium text-ink tnum">{formatNaira(item.line_total)}</p>
            </li>
          ))}
        </ul>
        {(order.items ?? []).length > 3 && (
          <p className="pt-2 text-caption text-muted">+ {(order.items ?? []).length - 3} more item(s)</p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.order_status} />
          <p className="text-caption text-muted">
            Total <span className="ml-1 text-[15px] font-bold text-ink tnum">{formatNaira(order.total)}</span>
          </p>
        </div>
        <Link
          to={href ?? `/account/orders/${order.id}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-btn border border-line px-3 text-nav font-semibold text-brand-dark hover:border-brand hover:bg-mint"
        >
          View details <ArrowRight size={14} weight="bold" />
        </Link>
      </div>
    </article>
  )
}
