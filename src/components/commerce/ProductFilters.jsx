import { Star, Check } from '@phosphor-icons/react'
import { cn, formatNaira } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Checkbox, Input } from '../ui/Form'

export function ProductFilters({ filters, options, categories, onChange, onReset, activeCategory, onCategoryChange, resultCount }) {
  const toggleBrand = (brand) => {
    const next = filters.brands.includes(brand)
      ? filters.brands.filter((item) => item !== brand)
      : [...filters.brands, brand]
    onChange({ brands: next })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold text-ink">Filters</h2>
        <button
          type="button"
          onClick={onReset}
          className="text-caption font-semibold text-brand-dark hover:underline"
        >
          Reset all
        </button>
      </div>

      {resultCount !== undefined && (
        <p className="rounded-md bg-mint px-2.5 py-1.5 text-caption font-medium text-brand-dark tnum">
          {resultCount} product{resultCount === 1 ? '' : 's'} match
        </p>
      )}

      <section>
        <h3 className="mb-2 text-nav font-semibold uppercase tracking-wide text-muted">Category</h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onCategoryChange('')}
            className={cn(
              'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-small transition-colors',
              !activeCategory ? 'bg-soft font-semibold text-brand-dark' : 'text-body hover:bg-surface',
            )}
          >
            All categories
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => onCategoryChange(category.slug)}
              className={cn(
                'flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-small transition-colors',
                activeCategory === category.slug
                  ? 'bg-soft font-semibold text-brand-dark'
                  : 'text-body hover:bg-surface',
              )}
            >
              <span className="truncate">{category.name}</span>
              <span className="text-caption text-muted tnum">{category.product_count ?? ''}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-nav font-semibold uppercase tracking-wide text-muted">Price range</h3>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder={options.minPrice ? String(options.minPrice) : 'Min'}
            value={filters.minPrice}
            onChange={(event) => onChange({ minPrice: event.target.value })}
            aria-label="Minimum price"
            className="h-10 py-2 text-small"
          />
          <span className="text-muted">–</span>
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder={options.maxPrice ? String(options.maxPrice) : 'Max'}
            value={filters.maxPrice}
            onChange={(event) => onChange({ maxPrice: event.target.value })}
            aria-label="Maximum price"
            className="h-10 py-2 text-small"
          />
        </div>
        <p className="mt-1.5 text-caption text-muted">
          Catalogue range: {formatNaira(options.minPrice)} – {formatNaira(options.maxPrice)}
        </p>
      </section>

      <section>
        <h3 className="mb-2 text-nav font-semibold uppercase tracking-wide text-muted">Brand</h3>
        <div className="max-h-[190px] space-y-2 overflow-y-auto pr-1 scrollbar-thin">
          {options.brands.length === 0 && <p className="text-caption text-muted">No brands listed yet.</p>}
          {options.brands.map((brand) => (
            <Checkbox
              key={brand}
              label={brand}
              checked={filters.brands.includes(brand)}
              onChange={() => toggleBrand(brand)}
            />
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-nav font-semibold uppercase tracking-wide text-muted">Availability</h3>
        <Checkbox
          label="In stock only"
          checked={filters.inStock}
          onChange={(event) => onChange({ inStock: event.target.checked })}
        />
      </section>

      <section>
        <h3 className="mb-2 text-nav font-semibold uppercase tracking-wide text-muted">Customer rating</h3>
        <div className="space-y-1">
          {[4, 3, 2, 1].map((rating) => (
            <button
              key={rating}
              type="button"
              onClick={() => onChange({ minRating: filters.minRating === rating ? 0 : rating })}
              className={cn(
                'flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-small transition-colors',
                filters.minRating === rating ? 'bg-soft text-brand-dark' : 'text-body hover:bg-surface',
              )}
            >
              <span className="flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={13}
                    weight={star <= rating ? 'fill' : 'regular'}
                    className={star <= rating ? 'text-warning' : 'text-line-strong'}
                  />
                ))}
              </span>
              <span>{rating} &amp; above</span>
              {filters.minRating === rating && <Check size={14} className="ml-auto text-brand" />}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
