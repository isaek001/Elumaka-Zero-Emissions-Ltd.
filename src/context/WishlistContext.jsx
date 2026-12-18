import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../data'
import { useAuth } from './AuthContext'

const WishlistContext = createContext(null)

export function WishlistProvider({ children }) {
  const { isAuthenticated, user } = useAuth()
  const [ids, setIds] = useState([])
  const [pendingId, setPendingId] = useState(null)

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setIds([])
      return
    }
    try {
      setIds(await api.wishlist.ids())
    } catch {
      setIds([])
    }
  }, [isAuthenticated])

  useEffect(() => {
    refresh()
  }, [refresh, user?.id])

  const toggle = useCallback(async (productId) => {
    setPendingId(productId)
    try {
      const result = await api.wishlist.toggle(productId)
      setIds((current) =>
        result.added ? [...new Set([...current, productId])] : current.filter((id) => id !== productId),
      )
      return result
    } finally {
      setPendingId(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      ids,
      idSet: new Set(ids),
      count: ids.length,
      pendingId,
      toggle,
      refresh,
    }),
    [ids, pendingId, toggle, refresh],
  )

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export function useWishlist() {
  const context = useContext(WishlistContext)
  if (!context) throw new Error('useWishlist must be used inside WishlistProvider')
  return context
}
