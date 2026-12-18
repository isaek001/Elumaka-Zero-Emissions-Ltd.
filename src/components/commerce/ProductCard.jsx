import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Heart, ShoppingCart, CircleNotch, ArrowUpRight, Star } from '@phosphor-icons/react'
import { cn, discountPercent } from '../../lib/utils'
import { ProductImage, PriceTag, RatingStars } from './Primitives'
import { useAddToCart } from '../../hooks/useAddToCart'
import { useWishlist } from '../../context/WishlistContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export function ProductCard({ product, className, compact = false }) {
  const { addToCart, pendingId } = useAddToCart()
  const { idSet, toggle, pendingId: wishPending } = useWishlist()
  const { isAuthenticated } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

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
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white',
        'transition-all duration-200 ease-out',
        'hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_8px_30px_rgba(15,23,42,0.08)]',
        className,
      )}
    >
      {/* Image */}
      <div className="relative overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block" tabIndex={-1} aria-hidden="true">
          <div className="img-zoom aspect-square w-full bg-surface">
            <ProductImage
              src={image}
              alt={product.images?.[0]?.alt || product.name}
              className="h-full w-full object-contain p-3 md:p-4"
            />
          </div>
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {discount > 0 && (
            <span className="rounded-lg bg-brand px-2 py-0.5 text-[11px] font-bold text-white shadow-sm animate-bounce-in">
              -{discount}%
            </span>
          )}
          {product.is_featured && (
            <span className="rounded-lg border border-brand/15 bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-brand-dark shadow-sm backdrop-blur-sm">
              Featured
            </span>
          )}
          {outOfStock && (
            <span className="rounded-lg bg-ink/85 px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm">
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
            'absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full border bg-white/95 shadow-sm',
            'transition-all duration-200',
            wished
              ? 'border-danger/30 text-danger scale-110'
              : 'border-line text-body opacity-0 group-hover:opacity-100 hover:border-danger/40 hover:text-danger hover:scale-110',
          )}
        >
          {wishPending === product.id ? (
            <CircleNotch size={16} className="animate-spin" />
          ) : (
            <Heart size={17} weight={wished ? 'fill' : 'regular'} />
          )}
        </button>

        {/* Quick view overlay on hover */}
        <div className="absolute inset-x-0 bottom-0 flex translate-y-full justify-center pb-3 transition-transform duration-300 group-hover:translate-y-0">
          <Link
            to={`/product/${product.slug}`}
            className="flex items-center gap-1.5 rounded-lg bg-white/95 px-3.5 py-1.5 text-[12px] font-semibold text-ink shadow-dropdown backdrop-blur-sm transition-all hover:bg-brand hover:text-white"
          >
            Quick view <ArrowUpRight size={13} weight="bold" />
          </Link>
        </div>
      </div>

      {/* Content */}
      <div className={cn('flex flex-1 flex-col p-3', compact ? 'gap-1' : 'gap-1.5 md:p-4')}>
        <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
          {product.brand}
          {product.model ? <span className="font-normal normal-case tracking-normal"> · {product.model}</span> : null}
        </p>

        <h3 className="line-clamp-2 min-h-[2.6em] text-product font-medium leading-snug text-ink">
          <Link to={`/product/${product.slug}`} className="transition-colors hover:text-brand-dark">
            {product.name}
          </Link>
        </h3>

        {product.review_count > 0 && (
          <RatingStars value={product.rating_average} count={product.review_count} size={13} />
        )}

        <div className="mt-auto pt-2.5">
          <PriceTag price={product.price} compareAtPrice={product.compare_at_price} size="md" />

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
              'mt-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold',
              'transition-all duration-200',
              outOfStock
                ? 'cursor-not-allowed border border-line bg-surface text-muted'
                : 'bg-brand text-white hover:bg-brand-dark hover:shadow-[0_4px_12px_rgba(22,163,74,0.3)] active:scale-[0.98] active:bg-brand-deep',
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

export function ProductGrid({ products, className, compact = false }) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4',
        className,
      )}
    >
      {products.map((product, index) => (
        <div
          key={product.id}
          className="animate-slide-up"
          style={{ animationDelay: `${index * 0.05}s` }}
        >
          <ProductCard product={product} compact={compact} />
        </div>
      ))}
    </div>
  )
}