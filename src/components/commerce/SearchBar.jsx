import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MagnifyingGlass, X, CircleNotch } from '@phosphor-icons/react'
import { api } from '../../data'
import { cn, formatNaira } from '../../lib/utils'
import { ProductImage } from './Primitives'

export function SearchBar({ className, initialValue = '', autoFocus = false, placeholder }) {
  const [term, setTerm] = useState(initialValue)
  const [suggestions, setSuggestions] = useState({ products: [], categories: [] })
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const containerRef = useRef(null)
  const navigate = useNavigate()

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
      href: `/category/${category.slug}`,
    })),
    ...suggestions.products.map((product) => ({
      type: 'product',
      key: product.id,
      label: product.name,
      product,
      href: `/product/${product.slug}`,
    })),
  ]

  const submit = (event) => {
    event.preventDefault()
    const query = term.trim()
    setOpen(false)
    if (query) navigate(`/shop?search=${encodeURIComponent(query)}`)
    else navigate('/shop')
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
    <div ref={containerRef} className={cn('relative w-full', className)}>
      <form role="search" onSubmit={submit} className="relative">
        <MagnifyingGlass
          size={18}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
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
          className="h-11 w-full rounded-input border border-line bg-white pl-9 pr-20 text-small text-ink placeholder:text-muted/80 transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
        />
        {term && (
          <button
            type="button"
            onClick={() => {
              setTerm('')
              setOpen(false)
            }}
            aria-label="Clear search"
            className="absolute right-[74px] top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
          >
            <X size={14} weight="bold" />
          </button>
        )}
        <button
          type="submit"
          className="absolute right-1.5 top-1/2 h-8 -translate-y-1/2 rounded-[6px] bg-brand px-3 text-nav font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          Search
        </button>
      </form>

      {open && term.trim().length >= 2 && (
        <div
          id="search-suggestions"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-card border border-line bg-white shadow-dropdown"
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
                      index === activeIndex ? 'bg-mint' : 'hover:bg-surface',
                    )}
                  >
                    {item.type === 'product' ? (
                      <>
                        <ProductImage
                          src={item.product.images?.[0]?.url}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-md border border-line"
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
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-mint text-brand-dark">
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
          <div className="border-t border-line bg-surface px-3 py-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                navigate(`/shop?search=${encodeURIComponent(term.trim())}`)
              }}
              className="text-caption font-semibold text-brand-dark hover:underline"
            >
              See all results for “{term.trim()}”
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
