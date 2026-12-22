import { Heart, ShoppingCart } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useWishlist } from '../../context/WishlistContext'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { ProductGrid } from '../../components/commerce/ProductCard'

export default function Wishlist() {
  const { idSet } = useWishlist()
  const { data, loading, error, reload } = useAsync(() => api.wishlist.list(), [])

  // Reflect wishlist removals immediately without a reload.
  const products = (data ?? []).filter((product) => idSet.has(product.id))

  return (
    <div>
      <PageHeader
        title="Wishlist"
        description="Products you saved for later. Remove an item with the heart button or add it straight to your cart."
        actions={
          <Button to="/account/shop" variant="secondary" icon={ShoppingCart}>
            Browse products
          </Button>
        }
      />

      {loading && <LoadingBlock label="Loading your wishlist…" />}
      {error && <ErrorState title="Could not load your wishlist" message={error.message} onRetry={reload} />}

      {!loading && !error && (
        <>
          {products.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="Your wishlist is empty"
              description="Tap the heart on any product to save it here for later."
              action={
                <Button to="/account/shop" icon={ShoppingCart}>
                  Browse products
                </Button>
              }
            />
          ) : (
            <>
              <p className="mb-3 text-caption text-muted tnum">
                {products.length} saved product{products.length === 1 ? '' : 's'}
              </p>
              <ProductGrid products={products} showPrice={false} />
            </>
          )}
        </>
      )}
    </div>
  )
}
