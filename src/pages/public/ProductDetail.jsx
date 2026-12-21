import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  CheckCircle,
  Heart,
  MapPin,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  WarningCircle,
  ArrowLeft,
} from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useShopBase } from '../../hooks/useShopBase'
import { useAddToCart } from '../../hooks/useAddToCart'
import { useAuth } from '../../context/AuthContext'
import { useWishlist } from '../../context/WishlistContext'
import { useToast } from '../../context/ToastContext'
import { useSettings } from '../../context/SettingsContext'
import { validate, reviewSchema } from '../../lib/schemas'
import { cn, discountPercent, formatDate, formatNaira } from '../../lib/utils'
import { ProductImage, PriceTag, RatingStars, QuantityStepper } from '../../components/commerce/Primitives'
import { ProductGrid } from '../../components/commerce/ProductCard'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Card, SectionHeader } from '../../components/ui/Card'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { Input, Textarea } from '../../components/ui/Form'

export default function ProductDetail() {
  const { slug } = useParams()
  const shopBase = useShopBase()
  const homeTo = shopBase || '/'
  const homeLabel = shopBase ? 'Dashboard' : 'Home'
  const { settings } = useSettings()
  const { isAuthenticated } = useAuth()
  const { idSet, toggle } = useWishlist()
  const { addToCart, pendingId } = useAddToCart()
  const toast = useToast()
  const [quantity, setQuantity] = useState(1)
  const [activeImage, setActiveImage] = useState(0)
  const [reviewState, setReviewState] = useState({ rating: 0, title: '', body: '' })
  const [reviewErrors, setReviewErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const { data, loading, error, reload } = useAsync(async () => {
    const product = await api.catalog.getProduct(slug)
    if (!product) return null
    const [reviews, related, canReview] = await Promise.all([
      api.reviews.listForProduct(product.id),
      api.catalog.getRelated(product, 4),
      api.reviews.canReview(product.id),
    ])
    return { product, reviews, related, canReview }
  }, [slug])

  useEffect(() => {
    setQuantity(1)
    setActiveImage(0)
    setReviewState({ rating: 0, title: '', body: '' })
    setReviewErrors({})
  }, [slug])

  if (loading) {
    return (
      <div className="page-container py-8">
        <LoadingBlock label="Loading product…" rows={0} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="page-container py-10">
        <ErrorState message={error.message} onRetry={reload} />
      </div>
    )
  }

  if (!data?.product) {
    return (
      <div className="page-container py-12">
        <EmptyState
          icon={WarningCircle}
          title="Product not found"
          description="This product may have been archived or renamed."
          action={<Button to={`${shopBase}/shop`} icon={ArrowLeft}>Back to products</Button>}
        />
      </div>
    )
  }

  const { product, reviews, related, canReview } = data
  const discount = discountPercent(product.price, product.compare_at_price)
  const outOfStock = product.stock_quantity <= 0
  const wished = idSet.has(product.id)
  const images = product.images?.length ? product.images : [{ url: null, alt: product.name }]
  const maxQty = Math.min(product.stock_quantity || 1, 20)

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      toast.info('Sign in to save products to your wishlist.')
      return
    }
    try {
      const result = await toggle(product.id)
      toast.success(result.added ? 'Saved to your wishlist.' : 'Removed from your wishlist.')
    } catch {
      toast.error('Could not update your wishlist.')
    }
  }

  const handleReview = async (event) => {
    event.preventDefault()
    const result = validate(reviewSchema, reviewState)
    if (!result.success) {
      setReviewErrors(result.errors)
      return
    }
    setReviewErrors({})
    setSubmitting(true)
    try {
      await api.reviews.create({ productId: product.id, ...result.data })
      toast.success('Thank you — your review has been published.')
      setReviewState({ rating: 0, title: '', body: '' })
      reload()
    } catch (submitError) {
      toast.error(submitError.message)
    } finally {
      setSubmitting(false)
    }
  }

  const averageRating =
    reviews.length > 0 ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0

  return (
    <div className="page-container py-5 md:py-7">
      <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-caption text-muted">
        <Link to={homeTo} className="hover:text-brand-dark">
          {homeLabel}
        </Link>
        <span>/</span>
        <Link to={`${shopBase}/shop`} className="hover:text-brand-dark">
          Products
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`${shopBase}/category/${product.category.slug}`} className="hover:text-brand-dark">
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="truncate text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr] xl:gap-10">
        {/* Gallery */}
        <div>
          <div className="rounded-card border border-line bg-paper p-3 md:p-5">
            <ProductImage
              src={images[activeImage]?.url}
              alt={images[activeImage]?.alt || product.name}
              className="aspect-square w-full bg-surface"
            />
            {images.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-thin">
                {images.map((image, index) => (
                  <button
                    key={image.id ?? index}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    className={cn(
                      'h-16 w-16 shrink-0 overflow-hidden rounded-md border bg-surface p-1',
                      index === activeImage ? 'border-brand ring-1 ring-brand/30' : 'border-line hover:border-brand/40',
                    )}
                    aria-label={`View image ${index + 1}`}
                    aria-pressed={index === activeImage}
                  >
                    <ProductImage src={image.url} alt="" className="h-full w-full" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {[
              { icon: ShieldCheck, title: 'Genuine product', text: 'Specifications from the manufacturer record.' },
              { icon: Truck, title: 'Tracked shipping', text: 'Batch assignment visible in your account.' },
              { icon: MapPin, title: 'Collection', text: 'Collect at the confirmed hub with your order number.' },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-card border border-line bg-white p-2.5">
                <Icon size={17} weight="fill" className="mb-1 text-brand" aria-hidden="true" />
                <p className="text-[12px] font-semibold text-ink">{title}</p>
                <p className="text-[11px] leading-snug text-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Purchase panel */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            {product.brand}
            {product.model ? ` · ${product.model}` : ''}
          </p>
          <h1 className="mt-2 font-display text-[30px] font-semibold leading-[1.02] tracking-[-0.04em] text-ink md:text-[40px]">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            {reviews.length > 0 ? (
              <RatingStars value={averageRating} count={reviews.length} />
            ) : (
              <span className="text-caption text-muted">No reviews yet</span>
            )}
            <span className="text-caption text-muted">SKU: {product.sku}</span>
          </div>

          <div className="mt-5 rounded-card border border-line bg-paper p-4 md:p-5">
            <PriceTag price={product.price} compareAtPrice={product.compare_at_price} size="lg" showDiscount />
            {discount > 0 && (
              <p className="mt-1 text-caption text-danger">
                Save {formatNaira(product.compare_at_price - product.price)} ({discount}% off the previous price)
              </p>
            )}
            <p
              className={cn(
                'mt-2 flex items-center gap-1.5 text-small font-medium',
                outOfStock ? 'text-danger' : product.low_stock ? 'text-warning' : 'text-success',
              )}
            >
              {outOfStock ? <WarningCircle size={16} weight="fill" /> : <CheckCircle size={16} weight="fill" />}
              {outOfStock
                ? 'Currently out of stock'
                : product.low_stock
                  ? `Low stock — only ${product.stock_quantity} unit(s) available`
                  : `In stock — ${product.stock_quantity} unit(s) available`}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div>
                <span className="mb-1 block text-caption text-muted">Quantity</span>
                <QuantityStepper
                  value={quantity}
                  onChange={setQuantity}
                  min={1}
                  max={maxQty}
                  disabled={outOfStock}
                />
              </div>
              <div className="flex flex-1 gap-2 pt-5">
                <Button
                  fullWidth
                  onClick={() => addToCart(product, quantity)}
                  disabled={outOfStock}
                  loading={pendingId === product.id}
                  icon={ShoppingCart}
                >
                  Add to Cart
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={handleWishlist}
                  aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={wished ? 'border-danger/40 text-danger' : ''}
                >
                  <Heart size={19} weight={wished ? 'fill' : 'regular'} />
                </Button>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-line pt-3 text-small">
              <div className="flex items-start gap-2">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <p className="text-body">
                  <span className="font-medium text-ink">Warranty: </span>
                  {product.warranty || 'Warranty information not provided for this product.'}
                </p>
              </div>
              <div className="flex items-start gap-2">
                <Truck size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <p className="text-body">
                  <span className="font-medium text-ink">Delivery &amp; collection: </span>
                  Orders are approved, assigned to a shipping batch, then made available at your selected collection
                  location. You will be notified at each stage.
                </p>
              </div>
              <div className="flex items-start gap-2">
                <MapPin size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <p className="text-body">
                  <span className="font-medium text-ink">Collection hubs: </span>
                  {(settings.collection_locations ?? []).map((location) => location.name).join(' · ') ||
                    'Collection locations are confirmed by support.'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-card border border-line bg-mint/60 p-3.5 text-small text-body">
            <p className="font-semibold text-brand-deep">Before you buy</p>
            <p className="mt-1 text-[13px] leading-relaxed">
              Confirm the electrical specification suits your installation. If you are unsure, request an energy audit
              and we will size the system for your load.
            </p>
            <Link
              to={shopBase ? '/account/support' : '/services'}
              className="mt-1.5 inline-block text-[13px] font-semibold text-brand-dark hover:underline"
            >
              Request a system assessment
            </Link>
          </div>
        </div>
      </div>

      {/* Description + specs */}
      <div className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-card border border-line bg-white p-4 md:p-5">
          <h2 className="text-[18px] font-semibold text-ink">Product description</h2>
          <div className="prose-copy mt-2 text-small leading-relaxed text-body">
            {(product.description ?? '').split('\n').map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
          {product.short_description && (
            <p className="mt-3 rounded-md bg-surface px-3 py-2 text-caption text-body">{product.short_description}</p>
          )}
        </section>

        <section className="rounded-card border border-line bg-white p-4 md:p-5">
          <h2 className="text-[18px] font-semibold text-ink">Technical specifications</h2>
          {product.specs?.length ? (
            <dl className="mt-2 divide-y divide-line">
              {product.specs.map((spec) => (
                <div key={spec.label} className="grid grid-cols-[1.1fr_1fr] gap-3 py-2">
                  <dt className="text-[13px] text-body">{spec.label}</dt>
                  <dd className="text-[13px] font-medium text-ink">{spec.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 text-small text-muted">
              No technical specifications have been published for this product yet.
            </p>
          )}
        </section>
      </div>

      {/* Reviews */}
      <section className="mt-8">
        <SectionHeader
          eyebrow="Customer reviews"
          title={`Reviews${reviews.length ? ` (${reviews.length})` : ''}`}
          description="Only verified purchasers can submit reviews. Reviews are published as submitted and may be moderated for inappropriate content."
        />
        <div className="grid gap-5 lg:grid-cols-[1fr_1.6fr]">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <p className="text-[36px] font-bold leading-none text-ink tnum">
                {reviews.length ? averageRating.toFixed(1) : '—'}
              </p>
              <div>
                <RatingStars value={averageRating} showValue={false} size={17} />
                <p className="mt-1 text-caption text-muted tnum">
                  {reviews.length ? `${reviews.length} verified review(s)` : 'No reviews yet'}
                </p>
              </div>
            </div>

            <div className="mt-4 border-t border-line pt-4">
              {canReview.allowed ? (
                <form onSubmit={handleReview} className="space-y-3">
                  <div>
                    <span className="field-label">Your rating</span>
                    <RatingStars
                      value={reviewState.rating}
                      onChange={(rating) => setReviewState((state) => ({ ...state, rating }))}
                      size={20}
                    />
                    {reviewErrors.rating && <p className="field-message">{reviewErrors.rating}</p>}
                  </div>
                  <Input
                    label="Review title"
                    optional
                    value={reviewState.title}
                    onChange={(event) => setReviewState((state) => ({ ...state, title: event.target.value }))}
                    placeholder="Summarise your experience"
                    error={reviewErrors.title}
                    maxLength={100}
                  />
                  <Textarea
                    label="Your review"
                    rows={3}
                    value={reviewState.body}
                    onChange={(event) => setReviewState((state) => ({ ...state, body: event.target.value }))}
                    placeholder="How did the product perform? What should other buyers know?"
                    error={reviewErrors.body}
                    maxLength={1200}
                  />
                  <Button type="submit" loading={submitting} size="sm" fullWidth>
                    Publish review
                  </Button>
                </form>
              ) : (
                <p className="text-small text-body">
                  {isAuthenticated
                    ? canReview.reason
                    : 'Sign in with the account used to purchase this product to leave a verified review.'}
                </p>
              )}
            </div>
          </Card>

          <div>
            {reviews.length === 0 ? (
              <EmptyState
                icon={Star}
                title="No reviews yet"
                description="Verified customer reviews will appear here after purchase. We never create or import reviews."
                compact
              />
            ) : (
              <ul className="divide-y divide-line rounded-card border border-line bg-white">
                {reviews.map((review) => (
                  <li key={review.id} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-small font-semibold text-ink">{review.user_name}</span>
                        {review.is_verified_purchase && (
                          <Badge tone="success" size="sm">
                            Verified purchase
                          </Badge>
                        )}
                      </div>
                      <span className="text-caption text-muted">{formatDate(review.created_at)}</span>
                    </div>
                    <RatingStars value={review.rating} showValue={false} size={13} className="mt-1" />
                    {review.title && <p className="mt-1.5 text-small font-semibold text-ink">{review.title}</p>}
                    <p className="mt-1 text-small leading-relaxed text-body">{review.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-8">
          <SectionHeader eyebrow="You may also need" title="Related products" />
          <ProductGrid products={related} />
        </section>
      )}

      {/* Sticky mobile purchase bar (sits above the app tab bar) */}
      <div className="app-sticky-bar -mx-[18px] mt-8 px-[18px] py-3 pb-3 lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              {outOfStock ? 'Out of stock' : `${product.stock_quantity} in stock`}
            </p>
            <PriceTag price={product.price} compareAtPrice={product.compare_at_price} size="md" />
          </div>
          <Button
            onClick={() => addToCart(product, quantity)}
            disabled={outOfStock}
            loading={pendingId === product.id}
            icon={ShoppingCart}
            className="h-12 min-w-[148px] px-5"
          >
            Add to Cart
          </Button>
        </div>
      </div>
    </div>
  )
}
