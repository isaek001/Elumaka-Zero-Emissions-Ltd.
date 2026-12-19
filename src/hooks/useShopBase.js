import { useLocation } from 'react-router-dom'

/**
 * Customer shopping pages exist both in the public storefront and inside the
 * signed-in account shell. When the current location is inside `/account`,
 * shopping links should stay inside that shell instead of jumping back to the
 * public landing layout.
 */
export function shopBaseFromPath(pathname = '') {
  return pathname === '/account' || pathname.startsWith('/account/') ? '/account' : ''
}

export function withShopBase(pathname, to) {
  if (typeof to !== 'string') return to
  const base = shopBaseFromPath(pathname)
  if (!base || !to.startsWith('/')) return to
  if (to === '/account' || to.startsWith('/account/')) return to
  if (
    to === '/shop' ||
    to.startsWith('/shop?') ||
    to.startsWith('/shop/') ||
    to === '/cart' ||
    to.startsWith('/cart?') ||
    to === '/checkout' ||
    to.startsWith('/checkout?') ||
    to.startsWith('/product/') ||
    to.startsWith('/category/')
  ) {
    return `${base}${to}`
  }
  return to
}

export function useShopBase() {
  const { pathname } = useLocation()
  return shopBaseFromPath(pathname)
}

export function useShopHref() {
  const { pathname } = useLocation()
  return (to) => withShopBase(pathname, to)
}
