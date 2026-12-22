import { Star, Check } from '@phosphor-icons/react'
import { cn, formatNaira } from '../../lib/utils'
import { Checkbox, Input } from '../ui/Form'

export function ProductFilters({ filters, options, categories, onChange, onReset, activeCategory, onCategoryChange, resultCount, showPriceRange = true }) {
  const toggleBrand = (brand) => {
    const next = filters.brands.includes(brand)
      ? filters.brands.filter((item) => item !== brand)
      : [...filters.brands, brand]
    onChange({ brands: next })
  }

  const sectionTitle = 'mb-3 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-[20px] font-semibold tracking-[-0.025em] text-ink">Refine</h2>
        <button
          type="button"
          onClick={onReset}
          className="text-caption font-semibold text-brand-dark underline-offset-4 hover:text-ink hover:underline"
        >
          Reset all
        </button>
      </div>

      {resultCount !== undefined && (
        <p className="rounded-card bg-ink px-3 py-2 text-caption font-medium text-cream tnum">
          {resultCount} product{resultCount === 1 ? '' : 's'} match
        </p>
      )}

      <section className="border-t border-line pt-5">
        <h3 className={sectionTitle}>Category</h3>
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => onCategoryChange('')}
            className={cn(
              'flex w-full items-center justify-between rounded-btn px-2.5 py-2 text-left text-small transition-colors',
              !activeCategory ? 'bg-ink font-semibold text-cream' : 'text-body hover:bg-mint hover:text-ink',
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
                'flex w-full items-center justify-between gap-2 rounded-btn px-2.5 py-2 text-left text-small transition-colors',
                activeCategory === category.slug
                  ? 'bg-ink font-semibold text-cream'
                  : 'text-body hover:bg-mint hover:text-ink',
              )}
            >
              <span className="truncate">{category.name}</span>
              <span className={cn('text-caption tnum', activeCategory === category.slug ? 'text-cream/65' : 'text-muted')}>
                {category.product_count ?? ''}
              </span>
            </button>
          ))}
        </div>
      </section>

      {showPriceRange && (
        <section className="border-t border-line pt-5">
          <h3 className={sectionTitle}>Price range</h3>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              placeholder={options.minPrice ? String(options.minPrice) : 'Min'}
              value={filters.minPrice ?? ''}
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
              value={filters.maxPrice ?? ''}
              onChange={(event) => onChange({ maxPrice: event.target.value })}
              aria-label="Maximum price"
              className="h-10 py-2 text-small"
            />
          </div>
          <p className="mt-2 text-caption text-muted">
            Catalogue range: {formatNaira(options.minPrice)} – {formatNaira(options.maxPrice)}
          </p>
        </section>
      )}

      <section className="border-t border-line pt-5">
        <h3 className={sectionTitle}>Brand</h3>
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

      <section className="border-t border-line pt-5">
        <h3 className={sectionTitle}>Availability</h3>
        <Checkbox
          label="In stock only"
          checked={filters.inStock}
          onChange={(event) => onChange({ inStock: event.target.checked })}
        />
      </section>

      <section className="border-t border-line pt-5">
        <h3 className={sectionTitle}>Customer rating</h3>
        <div className="space-y-0.5">
          {[4, 3, 2, 1].map((rating) => (
            <button
              key={rating}
              type="button"
              onClick={() => onChange({ minRating: filters.minRating === rating ? 0 : rating })}
              className={cn(
                'flex w-full items-center gap-1.5 rounded-btn px-2.5 py-2 text-left text-small transition-colors',
                filters.minRating === rating ? 'bg-ink text-cream' : 'text-body hover:bg-mint hover:text-ink',
              )}
            >
              <span className="flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={13}
                    weight={star <= rating ? 'fill' : 'regular'}
                    className={
                      filters.minRating === rating
                        ? star <= rating
                          ? 'text-gold'
                          : 'text-cream/40'
                        : star <= rating
                          ? 'text-brand-dark'
                          : 'text-line-strong'
                    }
                  />
                ))}
              </span>
              <span>{rating} &amp; above</span>
              {filters.minRating === rating && <Check size={14} className="ml-auto text-gold" />}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
