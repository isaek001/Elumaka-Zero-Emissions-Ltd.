import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../lib/supabase'

/** Adds a product to the cart, guiding guests to sign in first. */
export function useAddToCart() {
  const { isAuthenticated } = useAuth()
  const { add, pendingId } = useCart()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const addToCart = useCallback(
    async (product, quantity = 1) => {
      if (!product) return false
      if (!isAuthenticated) {
        toast.info('Sign in to add products to your cart.', { title: 'Account required' })
        navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`)
        return false
      }
      if (product.stock_quantity < quantity) {
        toast.error(`Only ${product.stock_quantity} unit(s) of ${product.name} are available.`)
        return false
      }
      try {
        await add(product.id, quantity)
        toast.success(`${quantity} × ${product.name} added to your cart.`)
        return true
      } catch (error) {
        toast.error(errorMessage(error, 'Could not add this product to your cart.'))
        return false
      }
    },
    [isAuthenticated, add, toast, navigate, location],
  )

  return { addToCart, pendingId }
}
