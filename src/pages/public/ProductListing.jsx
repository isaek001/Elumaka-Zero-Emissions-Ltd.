import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Funnel, SlidersHorizontal, X, CaretDown } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useShopBase } from '../../hooks/useShopBase'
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
  const shopBase = useShopBase()
  const homeTo = shopBase || '/'
  const homeLabel = shopBase ? 'Dashboard' : 'Home'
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
    setParams(updated, { replace: true })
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
    <div className="page-container py-6 md:py-10">
      <nav aria-label="Breadcrumb" className="mb-4 text-caption text-muted">
        <Link to={homeTo} className="transition-colors hover:text-ink">
          {homeLabel}
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-ink">{title ?? 'Products'}</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
        <div className="min-w-0 max-w-3xl">
          <p className="eyebrow mb-3 inline-flex items-center gap-2.5">
            <span className="h-px w-6 bg-brand-dark" aria-hidden="true" />
            {lockedCategory ? 'Category' : 'Catalogue'}
          </p>
          <h1 className="font-display text-[34px] font-semibold leading-[0.98] tracking-[-0.045em] text-ink md:text-[48px]">
            {title ?? 'All solar products'}
          </h1>
          <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-body">
            {description ??
              'Search by product name, brand, model or specification. Every price and stock figure comes from the live catalogue.'}
          </p>
        </div>
      </div>

      <div className="mb-4 lg:hidden">
        <SearchBar initialValue={search} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[252px_1fr] xl:gap-8">
        <aside className="hidden lg:block">
          <div className="sticky top-[150px] max-h-[calc(100vh-180px)] overflow-y-auto rounded-card border border-line bg-paper p-4 scrollbar-thin">
            {filterContent}
          </div>
        </aside>

        <div className="min-w-0">
          {/* App-style control bar: sticky under the header on mobile */}
          <div
            className={cn(
              'shop-list-toolbar sticky z-20 -mx-[18px] mb-3 flex items-center justify-between gap-2 border-y border-line bg-cream/95 px-4 py-2.5 backdrop-blur-md md:-mx-8 md:px-8 lg:static lg:mx-0 lg:mb-4 lg:border-y-0 lg:bg-transparent lg:px-0 lg:py-0 lg:backdrop-blur-none',
              shopBase ? 'top-[101px]' : 'top-14',
            )}
          >
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-caption font-semibold text-cream transition-colors active:scale-[0.98] lg:hidden"
            >
              <SlidersHorizontal size={15} weight="bold" /> Filters
              {activeChips.length > 0 && (
                <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-none text-brand-deep tnum">
                  {activeChips.length}
                </span>
              )}
            </button>
            <p className="hidden text-caption text-muted tnum lg:block" aria-live="polite">
              {loading ? 'Loading products…' : `${data?.total ?? 0} product${data?.total === 1 ? '' : 's'}`}
            </p>

            <label className="flex items-center gap-2 text-caption text-muted">
              <span className="hidden sm:inline">Sort by</span>
              <span className="relative">
                <select
                  value={sort}
                  onChange={(event) => updateParams({ sort: event.target.value })}
                  className="h-10 appearance-none rounded-full border border-line bg-paper pl-3.5 pr-8 text-[12.5px] font-semibold text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-brand/15 lg:rounded-input"
                  aria-label="Sort products"
                >
                  {PRODUCT_SORT_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <CaretDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
              </span>
            </label>
          </div>

          <p className="mb-3 text-caption text-muted tnum lg:hidden" aria-live="polite">
            {loading ? 'Loading products…' : `${data?.total ?? 0} product${data?.total === 1 ? '' : 's'}`}
            {category ? ` in ${categories.find((item) => item.slug === category)?.name ?? 'category'}` : ''}
          </p>

          {activeChips.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-1.5">
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5 text-[11.5px] font-medium text-body transition-colors hover:border-danger/40 hover:text-danger"
                >
                  {chip.label}
                  <X size={11} weight="bold" />
                </button>
              ))}
              <button
                type="button"
                onClick={resetFilters}
                className="ml-1 text-[11.5px] font-semibold text-brand-dark underline-offset-4 hover:text-ink hover:underline"
              >
                Clear all
              </button>
            </div>
          )}

          {error ? (
            <ErrorState title="Could not load products" message={error.message} onRetry={reload} />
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
        width="max-w-[380px]"
        sheet
        footer={
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={resetFilters} className="flex-1">
              Reset
            </Button>
            <Button onClick={() => setDrawerOpen(false)} className="flex-[1.4]">
              Show {data?.total ?? 0} results
            </Button>
          </div>
        }
      >
        {filterContent}
      </Drawer>
    </div>
  )
}
