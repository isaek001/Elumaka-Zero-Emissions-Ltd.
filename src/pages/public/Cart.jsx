import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ShoppingCart, Trash, WarningCircle, ShieldCheck, Truck } from '@phosphor-icons/react'
import { useCart } from '../../context/CartContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { formatNaira } from '../../lib/utils'
import { ProductImage, QuantityStepper } from '../../components/commerce/Primitives'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { useSettings } from '../../context/SettingsContext'
import { useShopBase } from '../../hooks/useShopBase'

export default function Cart() {
  const { items, subtotal, loading, update, remove, count } = useCart()
  const shopBase = useShopBase()
  const { isAuthenticated } = useAuth()
  const { settings } = useSettings()
  const toast = useToast()
  const navigate = useNavigate()

  if (!isAuthenticated) {
    return (
      <div className="page-container py-10">
        <EmptyState
          icon={ShoppingCart}
          title="Sign in to view your cart"
          description="Your cart is saved to your account so you can continue shopping on any device."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button to={`/login?next=${encodeURIComponent(`${shopBase}/cart`)}`}>Sign in</Button>
              <Button to={`${shopBase}/shop`} variant="secondary">Browse products</Button>
            </div>
          }
        />
      </div>
    )
  }

  if (loading && items.length === 0) {
    return (
      <div className="page-container py-10">
        <LoadingBlock label="Loading your cart…" />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="page-container py-10">
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          description="Add solar panels, inverters or batteries to begin an order."
          action={<Button to={`${shopBase}/shop`} icon={ShoppingCart}>Browse products</Button>}
        />
      </div>
    )
  }

  const deliveryFee =
    subtotal < (settings.free_delivery_threshold ?? 0) ? Number(settings.delivery_fee ?? 0) : 0

  const changeQuantity = async (item, quantity) => {
    try {
      await update(item.id, quantity)
    } catch (error) {
      toast.error(error.message)
    }
  }

  const removeItem = async (item) => {
    try {
      await remove(item.id)
      toast.success(`${item.product.name} removed from your cart.`)
    } catch (error) {
      toast.error(error.message)
    }
  }

  return (
    <div className="page-container py-6 md:py-10">
      <p className="eyebrow mb-3 inline-flex items-center gap-2.5">
        <span className="h-px w-6 bg-brand-dark" aria-hidden="true" />
        Your bag
      </p>
      <h1 className="font-display text-[34px] font-semibold leading-[0.98] tracking-[-0.045em] text-ink md:text-[48px]">
        Shopping cart
      </h1>
      <p className="mt-2 text-small text-body tnum">
        {count} item{count === 1 ? '' : 's'} in your cart
      </p>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.6fr_1fr] lg:gap-7">
        <div className="space-y-3">
          {items.map((item) => {
            const stockIssue = item.quantity > item.product.stock_quantity
            return (
              <article key={item.id} className="rounded-card border border-line bg-paper p-3 md:p-4">
                <div className="flex gap-3">
                  <Link to={`${shopBase}/product/${item.product.slug}`} className="shrink-0">
                    <ProductImage
                      src={item.product.images?.[0]?.url}
                      alt={item.product.name}
                      className="h-20 w-20 border border-line bg-surface md:h-24 md:w-24"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                          {item.product.brand}
                        </p>
                        <Link
                          to={`${shopBase}/product/${item.product.slug}`}
                          className="line-clamp-2 text-small font-medium text-ink hover:text-brand-dark"
                        >
                          {item.product.name}
                        </Link>
                        <p className="mt-0.5 text-caption text-muted tnum">
                          {formatNaira(item.product.price)} each
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item)}
                        className="rounded p-1.5 text-muted hover:bg-danger-soft/50 hover:text-danger"
                        aria-label={`Remove ${item.product.name} from cart`}
                      >
                        <Trash size={17} />
                      </button>
                    </div>

                    <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
                      <div>
                        <QuantityStepper
                          size="sm"
                          value={item.quantity}
                          onChange={(value) => changeQuantity(item, value)}
                          max={Math.max(item.product.stock_quantity, 1)}
                        />
                        {stockIssue && (
                          <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-danger">
                            <WarningCircle size={12} weight="fill" /> Only {item.product.stock_quantity} available
                          </p>
                        )}
                      </div>
                      <p className="font-display text-[18px] font-semibold text-ink tnum">{formatNaira(item.line_total)}</p>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}

          <Link to={`${shopBase}/shop`} className="inline-flex items-center gap-1.5 text-small font-semibold text-brand-dark hover:underline">
            Continue shopping <ArrowRight size={14} />
          </Link>
        </div>

        <aside className="lg:sticky lg:top-[170px] lg:self-start">
          <div className="rounded-card border border-line bg-paper p-5">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.025em] text-ink">Order summary</h2>
            <dl className="mt-3 space-y-2 text-small">
              <div className="flex justify-between gap-2">
                <dt className="text-body">Subtotal</dt>
                <dd className="font-medium text-ink tnum">{formatNaira(subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-body">Delivery</dt>
                <dd className="text-right text-ink">
                  {deliveryFee === 0 ? (
                    <span className="font-medium text-success">Free</span>
                  ) : (
                    <span className="font-medium tnum">{formatNaira(deliveryFee)}</span>
                  )}
                  <p className="text-[11px] text-muted">
                    {deliveryFee === 0
                      ? 'Free delivery on this order'
                      : `Free over ${formatNaira(settings.free_delivery_threshold)}`}
                  </p>
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-line pt-2 text-[15px]">
                <dt className="font-semibold text-ink">Estimated total</dt>
                <dd className="font-bold text-ink tnum">{formatNaira(subtotal + deliveryFee)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-[11px] leading-snug text-muted">
              Discount codes and the final delivery charge are confirmed at checkout. Prices and stock are validated
              again when the order is placed.
            </p>
            <Button fullWidth size="lg" className="mt-4" onClick={() => navigate(`${shopBase}/checkout`)} iconRight={ArrowRight}>
              Continue to checkout
            </Button>
            <div className="mt-4 space-y-1.5 border-t border-line pt-3.5 text-[12px] text-body">
              <p className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-brand-dark" /> Payments verified before approval
              </p>
              <p className="flex items-center gap-2">
                <Truck size={15} className="text-brand-dark" /> Batch tracking for every unit
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Sticky mobile checkout bar */}
      <div className="app-sticky-bar -mx-[18px] mt-6 px-[18px] py-3 lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              Estimated total
            </p>
            <p className="font-display text-[20px] font-semibold leading-tight tracking-[-0.02em] text-ink tnum">
              {formatNaira(subtotal + deliveryFee)}
            </p>
          </div>
          <Button size="lg" onClick={() => navigate(`${shopBase}/checkout`)} iconRight={ArrowRight} className="min-w-[190px]">
            Continue to checkout
          </Button>
        </div>
      </div>
    </div>
  )
}
