import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../data'
import { useAuth } from './AuthContext'

const CartContext = createContext(null)
const EMPTY = { id: null, items: [], subtotal: 0, item_count: 0 }

export function CartProvider({ children }) {
  const { isAuthenticated, user } = useAuth()
  const [cart, setCart] = useState(EMPTY)
  const [loading, setLoading] = useState(false)
  const [pendingId, setPendingId] = useState(null)

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY)
      return EMPTY
    }
    setLoading(true)
    try {
      const next = await api.cart.get()
      setCart(next)
      return next
    } catch {
      setCart(EMPTY)
      return EMPTY
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    refresh()
  }, [refresh, user?.id])

  const add = useCallback(
    async (productId, quantity = 1) => {
      setPendingId(productId)
      try {
        const next = await api.cart.add(productId, quantity)
        setCart(next)
        return next
      } finally {
        setPendingId(null)
      }
    },
    [],
  )

  const update = useCallback(async (itemId, quantity) => {
    const next = await api.cart.setQuantity(itemId, quantity)
    setCart(next)
    return next
  }, [])

  const remove = useCallback(async (itemId) => {
    const next = await api.cart.remove(itemId)
    setCart(next)
    return next
  }, [])

  const clear = useCallback(async () => {
    const next = await api.cart.clear()
    setCart(next)
    return next
  }, [])

  const value = useMemo(
    () => ({
      cart,
      items: cart.items,
      count: cart.item_count,
      subtotal: cart.subtotal,
      loading,
      pendingId,
      add,
      update,
      remove,
      clear,
      refresh,
    }),
    [cart, loading, pendingId, add, update, remove, clear, refresh],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}
