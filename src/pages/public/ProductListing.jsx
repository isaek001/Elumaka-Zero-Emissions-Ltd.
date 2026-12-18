import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Funnel, SlidersHorizontal, X, CaretDown } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { PRODUCT_SORT_OPTIONS } from '../../lib/constants'
import { cn, formatNaira } from '../../lib/utils'
import { ProductGrid } from '../../components/commerce/ProductCard'
import { ProductFilters } from '../../components/commerce/ProductFilters'
import { Button } from '../../components/ui/Button'
import { CardSkeleton, EmptyState, ErrorState } from '../../components/ui/States'
import { Drawer } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Navigation'
import { SearchBar } from '../../components/commerce/SearchBar'

const PAGE_SIZE = 12

export function ProductListing({ lockedCategory = null, title, description }) {
  const [params, setParams] = useSearchParams()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [categories, setCategories] = useState([])
  const [options, setOptions] = useState({ brands: [], minPrice: 0, maxPrice: 0 })

  const search = params.get('search') ?? ''
  const category = lockedCategory ?? params.get('category') ?? ''
  const brandKey = params.getAll('brand').join('|')
  const minPrice = params.get('min') ?? ''
  const maxPrice = params.get('max') ?? ''
  const inStock = params.get('inStock') === 'true'
  const minRating = Number(params.get('rating') ?? 0)
  const offer = params.get('offer') === 'true'
  const sort = params.get('sort') ?? 'popularity'
  const page = Number(params.get('page') ?? 1)

  useEffect(() => {
    api.catalog.listCategories().then(setCategories).catch(() => setCategories([]))
    api.catalog.getFilterOptions().then(setOptions).catch(() => {})
  }, [])

  const { data, loading, error, reload } = useAsync(
    () =>
      api.catalog.listProducts({
        search,
        category,
        brands: params.getAll('brand'),
        minPrice,
        maxPrice,
        inStock,
        minRating,
        sort,
        page,
        pageSize: PAGE_SIZE,
        onOffer: offer,
      }),
    [search, category, brandKey, minPrice, maxPrice, inStock, minRating, sort, page, offer],
  )

  const filters = useMemo(
    () => ({
      brands: params.getAll('brand'),
      minPrice,
      maxPrice,
      inStock,
      minRating,
    }),
    [brandKey, minPrice, maxPrice, inStock, minRating],
  )

  const updateParams = (next) => {
    const updated = new URLSearchParams(params)
    Object.entries(next).forEach(([key, value]) => {
      if (key === 'brands') {
        updated.delete('brand')
        value.forEach((brand) => updated.append('brand', brand))
        return
      }
      if (value === '' || value === null || value === undefined || value === false || value === 0) {
        updated.delete(key)
      } else {
        updated.set(key, String(value))
      }
    })
    if (!('page' in next)) updated.delete('page')
    setParams(updated, { replace: true })
  }

  const resetFilters = () => {
    const updated = new URLSearchParams()
    if (search) updated.set('search', search)
    if (lockedCategory) {
      setParams(updated, { replace: true })
    } else {
      setParams(updated, { replace: true })
    }
    setDrawerOpen(false)
  }

  const activeChips = []
  if (search) activeChips.push({ label: `Search: ${search}`, clear: () => updateParams({ search: '' }) })
  if (offer) activeChips.push({ label: 'On offer', clear: () => updateParams({ offer: '' }) })
  if (inStock) activeChips.push({ label: 'In stock', clear: () => updateParams({ inStock: '' }) })
  if (minRating) activeChips.push({ label: `${minRating}★ & above`, clear: () => updateParams({ rating: '' }) })
  if (minPrice) activeChips.push({ label: `Min ${formatNaira(minPrice)}`, clear: () => updateParams({ min: '' }) })
  if (maxPrice) activeChips.push({ label: `Max ${formatNaira(maxPrice)}`, clear: () => updateParams({ max: '' }) })
  filters.brands.forEach((brand) =>
    activeChips.push({
      label: brand,
      clear: () => updateParams({ brands: filters.brands.filter((item) => item !== brand) }),
    }),
  )

  const filterContent = (
    <ProductFilters
      filters={filters}
      options={options}
      categories={categories}
      activeCategory={category}
      resultCount={data?.total}
      onCategoryChange={(slug) => {
        updateParams({ category: slug })
        setDrawerOpen(false)
      }}
      onChange={(next) => updateParams(next)}
      onReset={resetFilters}
    />
  )

  return (
    <div className="page-container py-5 md:py-7">
      <nav aria-label="Breadcrumb" className="mb-2 text-caption text-muted">
        <a href="/" className="hover:text-brand-dark">Home</a>
        <span className="mx-1.5">/</span>
        <span className="text-ink">{title ?? 'Shop'}</span>
      </nav>

      <div className="mb-4">
        <h1 className="text-[26px] font-bold leading-tight tracking-[-0.015em] text-ink md:text-[32px]">
          {title ?? 'All solar products'}
        </h1>
        <p className="mt-1 max-w-3xl text-small text-body">
          {description ??
            'Search by product name, brand, model or specification. Every price and stock figure comes from the live catalogue.'}
        </p>
      </div>

      <div className="mb-4 lg:hidden">
        <SearchBar initialValue={search} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[248px_1fr] xl:gap-6">
        <aside className="hidden lg:block">
          <div className="sticky top-[160px] max-h-[calc(100vh-180px)] overflow-y-auto rounded-card border border-line bg-white p-4 scrollbar-thin">
            {filterContent}
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex h-9 items-center gap-1.5 rounded-btn border border-line bg-white px-3 text-nav font-semibold text-ink lg:hidden"
              >
                <SlidersHorizontal size={16} /> Filters
                {activeChips.length > 0 && (
                  <span className="rounded-full bg-brand px-1.5 text-[10px] font-bold text-white tnum">
                    {activeChips.length}
                  </span>
                )}
              </button>
              <p className="text-caption text-muted tnum" aria-live="polite">
                {loading ? 'Loading products…' : `${data?.total ?? 0} product${data?.total === 1 ? '' : 's'}`}
              </p>
            </div>

            <label className="flex items-center gap-2 text-caption text-muted">
              <span className="hidden sm:inline">Sort by</span>
              <span className="relative">
                <select
                  value={sort}
                  onChange={(event) => updateParams({ sort: event.target.value })}
                  className="h-9 appearance-none rounded-input border border-line bg-white pl-2.5 pr-8 text-[13px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  aria-label="Sort products"
                >
                  {PRODUCT_SORT_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <CaretDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" />
              </span>
            </label>
          </div>

          {activeChips.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium text-body hover:border-danger/40 hover:text-danger"
                >
                  {chip.label}
                  <X size={11} weight="bold" />
                </button>
              ))}
              <button type="button" onClick={resetFilters} className="text-[11px] font-semibold text-brand-dark hover:underline">
                Clear all
              </button>
            </div>
          )}

          {error ? (
            <ErrorState
              title="Could not load products"
              message={error.message}
              onRetry={reload}
            />
          ) : loading ? (
            <CardSkeleton count={8} />
          ) : data?.items.length ? (
            <>
              <ProductGrid products={data.items} />
              <Pagination
                page={data.page}
                pageSize={data.pageSize}
                total={data.total}
                onPageChange={(next) => updateParams({ page: next })}
              />
            </>
          ) : (
            <EmptyState
              icon={Funnel}
              title="No products match these filters"
              description="Try a different search term, widen the price range, or reset the filters to see the full catalogue."
              action={
                <Button variant="secondary" onClick={resetFilters}>
                  Reset filters
                </Button>
              }
            />
          )}
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Filters"
        side="left"
        width="max-w-[320px]"
        footer={
          <Button fullWidth onClick={() => setDrawerOpen(false)}>
            Show {data?.total ?? 0} results
          </Button>
        }
      >
        {filterContent}
      </Drawer>
    </div>
  )
}
