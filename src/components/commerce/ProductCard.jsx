import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Heart, ShoppingCart, CircleNotch, ArrowUpRight } from '@phosphor-icons/react'
import { cn, discountPercent } from '../../lib/utils'
import { useShopBase } from '../../hooks/useShopBase'
import { ProductImage, PriceTag, RatingStars } from './Primitives'
import { useAddToCart } from '../../hooks/useAddToCart'
import { useWishlist } from '../../context/WishlistContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export function ProductCard({ product, className, compact = false, showPrice = true, style }) {
  const { addToCart, pendingId } = useAddToCart()
  const { idSet, toggle, pendingId: wishPending } = useWishlist()
  const { isAuthenticated } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const shopBase = useShopBase()

  if (!product) return null
  const discount = discountPercent(product.price, product.compare_at_price)
  const outOfStock = Number(product.stock_quantity) <= 0
  const wished = idSet.has(product.id)
  const image = product.images?.[0]?.url
  const adding = pendingId === product.id

  const onWishlist = async (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (!isAuthenticated) {
      toast.info('Sign in to save products to your wishlist.')
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`)
      return
    }
    try {
      const result = await toggle(product.id)
      toast.success(result.added ? 'Saved to your wishlist.' : 'Removed from your wishlist.')
    } catch {
      toast.error('Could not update your wishlist. Please try again.')
    }
  }

  const onAdd = async (event) => {
    event.preventDefault()
    event.stopPropagation()
    await addToCart(product, 1)
  }

  return (
    <article
      style={style}
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-white',
        'transition duration-300 ease-out hover:-translate-y-1 hover:border-ink/35 hover:shadow-[0_24px_48px_-28px_rgba(15,40,31,0.35)]',
        'animate-card-in',
        className,
      )}
    >
      {/* Image */}
      <div className="relative overflow-hidden border-b border-line bg-paper">
        <Link to={`${shopBase}/product/${product.slug}`} className="block" tabIndex={-1} aria-hidden="true">
          <div className="img-zoom aspect-square w-full">
            <ProductImage
              src={image}
              alt={product.images?.[0]?.alt || product.name}
              className={cn('h-full w-full bg-paper', compact ? 'p-3' : 'p-5 md:p-7')}
            />
          </div>
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {showPrice && discount > 0 && (
            <span className="rounded-full bg-gold px-2.5 py-1 text-[10.5px] font-bold uppercase leading-none tracking-[0.06em] text-brand-deep">
              -{discount}%
            </span>
          )}
          {product.is_featured && (
            <span className="rounded-full border border-line bg-paper/95 px-2.5 py-1 text-[10.5px] font-semibold uppercase leading-none tracking-[0.08em] text-ink">
              Featured
            </span>
          )}
          {outOfStock && (
            <span className="rounded-full bg-ink px-2.5 py-1 text-[10.5px] font-semibold uppercase leading-none tracking-[0.06em] text-cream">
              Out of stock
            </span>
          )}
        </div>

        {/* Wishlist button */}
        <button
          type="button"
          onClick={onWishlist}
          aria-label={wished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={wished}
          className={cn(
            'absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border bg-paper/95',
            'transition-all duration-200 hover:scale-105 active:scale-90',
            wished
              ? 'border-danger/40 text-danger'
              : 'border-line text-body hover:border-ink hover:text-ink md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100',
          )}
        >
          {wishPending === product.id ? (
            <CircleNotch size={16} className="animate-spin" />
          ) : (
            <Heart size={16} weight={wished ? 'fill' : 'regular'} />
          )}
        </button>

        {/* Quick view on hover (desktop) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden justify-center pb-3 md:flex md:translate-y-[120%] md:opacity-0 md:transition-[transform,opacity] md:duration-500 md:ease-[cubic-bezier(0.16,1,0.3,1)] md:group-hover:translate-y-0 md:group-hover:opacity-100">
          <Link
            to={`${shopBase}/product/${product.slug}`}
            className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-paper px-4 py-2 text-[11.5px] font-semibold text-ink shadow-md transition-colors hover:bg-ink hover:text-cream"
          >
            View product <ArrowUpRight size={13} weight="bold" />
          </Link>
        </div>
      </div>

      {/* Content */}
      <div className={cn('flex flex-1 flex-col', compact ? 'p-3.5' : 'p-4 md:p-[18px]')}>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
          {product.brand}
          {product.model ? <span className="font-normal normal-case tracking-normal"> · {product.model}</span> : null}
        </p>

        <h3 className="mt-1.5 line-clamp-2 min-h-[2.7em] font-display text-[15px] font-semibold leading-[1.35] tracking-[-0.015em] text-ink">
          <Link to={`${shopBase}/product/${product.slug}`} className="transition-colors hover:text-brand-dark">
            {product.name}
          </Link>
        </h3>

        {product.review_count > 0 && (
          <RatingStars value={product.rating_average} count={product.review_count} size={12} className="mt-1.5" />
        )}

        <div className="mt-auto pt-3">
          {showPrice && <PriceTag price={product.price} compareAtPrice={product.compare_at_price} size="md" />}

          <p
            className={cn(
              'mt-1.5 flex items-center gap-1.5 text-[11px] font-medium',
              outOfStock ? 'text-danger' : product.low_stock ? 'text-warning' : 'text-success',
            )}
          >
            <span
              className={cn(
                'h-1.5 w-1.5 shrink-0 rounded-full',
                outOfStock ? 'bg-danger' : product.low_stock ? 'bg-warning' : 'bg-success',
              )}
              aria-hidden="true"
            />
            {outOfStock
              ? 'Out of stock'
              : product.low_stock
                ? `Only ${product.stock_quantity} left in stock`
                : 'In stock'}
          </p>

          <button
            type="button"
            onClick={onAdd}
            disabled={outOfStock || adding}
            className={cn(
              'mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-btn border text-[12.5px] font-semibold tracking-[0.01em]',
              'transition duration-200 active:scale-[0.98]',
              outOfStock
                ? 'cursor-not-allowed border-line bg-paper text-muted'
                : 'border-ink/35 bg-transparent text-ink hover:border-ink hover:bg-ink hover:text-cream active:bg-brand-deep',
            )}
          >
            {adding ? (
              <CircleNotch size={15} className="animate-spin" />
            ) : (
              <ShoppingCart size={15} weight="bold" />
            )}
            {outOfStock ? 'Unavailable' : adding ? 'Adding…' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  )
}

export function ProductGrid({ products, className, compact = false, showPrice = true }) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4',
        className,
      )}
    >
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          compact={compact}
          showPrice={showPrice}
          style={{ animationDelay: `${Math.min(index, 11) * 45}ms` }}
        />
      ))}
    </div>
  )
}
