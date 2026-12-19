import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MagnifyingGlass, X, CircleNotch } from '@phosphor-icons/react'
import { api } from '../../data'
import { cn, formatNaira } from '../../lib/utils'
import { useShopBase } from '../../hooks/useShopBase'
import { ProductImage } from './Primitives'

export function SearchBar({
  className,
  initialValue = '',
  autoFocus = false,
  placeholder,
  tone = 'dark',
  compact = false,
}) {
  const [term, setTerm] = useState(initialValue)
  const [suggestions, setSuggestions] = useState({ products: [], categories: [] })
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const containerRef = useRef(null)
  const navigate = useNavigate()
  const light = tone === 'light'
  const shopBase = useShopBase()

  useEffect(() => {
    setTerm(initialValue)
  }, [initialValue])

  useEffect(() => {
    if (term.trim().length < 2) {
      setSuggestions({ products: [], categories: [] })
      setLoading(false)
      return undefined
    }
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const result = await api.catalog.searchSuggestions(term.trim(), 5)
        setSuggestions(result)
      } catch {
        setSuggestions({ products: [], categories: [] })
      } finally {
        setLoading(false)
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [term])

  useEffect(() => {
    const onClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const items = [
    ...suggestions.categories.map((category) => ({
      type: 'category',
      key: category.id,
      label: category.name,
      href: `${shopBase}/category/${category.slug}`,
    })),
    ...suggestions.products.map((product) => ({
      type: 'product',
      key: product.id,
      label: product.name,
      product,
      href: `${shopBase}/product/${product.slug}`,
    })),
  ]

  const submit = (event) => {
    event.preventDefault()
    const query = term.trim()
    setOpen(false)
    if (query) navigate(`${shopBase}/shop?search=${encodeURIComponent(query)}`)
    else navigate(`${shopBase}/shop`)
  }

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) => Math.min(index + 1, items.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, -1))
    } else if (event.key === 'Enter' && activeIndex >= 0 && items[activeIndex]) {
      event.preventDefault()
      setOpen(false)
      navigate(items[activeIndex].href)
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={containerRef} className={cn('relative w-full', open && 'z-50', className)}>
      <form role="search" onSubmit={submit} className="relative">
        <MagnifyingGlass
          size={compact ? 15 : 18}
          className={cn(
            'pointer-events-none absolute top-1/2 -translate-y-1/2',
            compact ? 'left-2.5' : 'left-3',
            light ? 'text-cream/70' : 'text-muted',
          )}
          aria-hidden="true"
        />
        <input
          type="search"
          value={term}
          autoFocus={autoFocus}
          onChange={(event) => {
            setTerm(event.target.value)
            setOpen(true)
            setActiveIndex(-1)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder ?? 'Search solar panels, inverters, batteries…'}
          aria-label="Search products"
          aria-expanded={open}
          aria-controls="search-suggestions"
          autoComplete="off"
          className={cn(
            'w-full rounded-input border text-small transition-colors focus:outline-none focus:ring-2',
            compact ? 'h-10 pr-[62px] pl-8 text-[13px]' : 'h-11 pr-[76px] pl-9',
            light
              ? 'border-cream/30 bg-cream/10 text-cream placeholder:text-cream/65 focus:border-gold focus:bg-cream/15 focus:ring-gold/25 [&::-webkit-search-cancel-button]:hidden'
              : 'border-line bg-white text-ink placeholder:text-muted/80 focus:border-ink focus:ring-brand/10',
          )}
        />
        {term && (
          <button
            type="button"
            onClick={() => {
              setTerm('')
              setOpen(false)
            }}
            aria-label="Clear search"
            className={cn(
              'absolute top-1/2 -translate-y-1/2 rounded p-1 transition-colors',
              compact ? 'right-[54px]' : 'right-[68px]',
              light ? 'text-cream/70 hover:text-cream' : 'text-muted hover:text-ink',
            )}
          >
            <X size={14} weight="bold" />
          </button>
        )}
        <button
          type="submit"
          className={cn(
            'absolute top-1/2 -translate-y-1/2 rounded-input font-semibold transition-colors',
            compact ? 'right-1 h-8 px-2.5 text-[11.5px]' : 'right-1.5 h-8 px-3.5 text-caption',
            light ? 'bg-gold text-brand-deep hover:bg-gold-soft' : 'bg-brand text-cream hover:bg-brand-dark',
          )}
        >
          Search
        </button>
      </form>

      {open && term.trim().length >= 2 && (
        <div
          id="search-suggestions"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 min-w-[280px] overflow-hidden rounded-card border border-line bg-paper text-ink shadow-dropdown"
        >
          {loading && (
            <div className="flex items-center gap-2 px-4 py-3 text-small text-muted">
              <CircleNotch size={16} className="animate-spin" /> Searching…
            </div>
          )}
          {!loading && items.length === 0 && (
            <p className="px-4 py-3 text-small text-muted">
              No matches for “{term.trim()}”. Try a brand, model or category.
            </p>
          )}
          {!loading && items.length > 0 && (
            <ul className="max-h-[380px] overflow-y-auto py-1" role="listbox">
              {items.map((item, index) => (
                <li key={`${item.type}-${item.key}`} role="option" aria-selected={index === activeIndex}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false)
                      navigate(item.href)
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={cn(
                      'flex w-full items-center gap-3 px-3 py-2 text-left transition-colors',
                      index === activeIndex ? 'bg-mint' : 'hover:bg-cream',
                    )}
                  >
                    {item.type === 'product' ? (
                      <>
                        <ProductImage
                          src={item.product.images?.[0]?.url}
                          alt=""
                          className="h-10 w-10 shrink-0 border border-line bg-surface"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-small font-medium text-ink">{item.label}</span>
                          <span className="block text-caption text-muted">
                            {item.product.brand} · {formatNaira(item.product.price)}
                          </span>
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-line bg-mint text-ink">
                          <MagnifyingGlass size={16} />
                        </span>
                        <span className="min-w-0 flex-1 text-small font-medium text-ink">
                          {item.label}
                          <span className="ml-1.5 text-caption font-normal text-muted">Category</span>
                        </span>
                      </>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-line bg-cream px-3 py-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                navigate(`${shopBase}/shop?search=${encodeURIComponent(term.trim())}`)
              }}
              className="text-caption font-semibold text-brand-dark hover:text-ink hover:underline"
            >
              See all results for “{term.trim()}”
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
