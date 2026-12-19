import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { SettingsProvider } from './context/SettingsContext'
import { ToastProvider } from './context/ToastContext'
import { WishlistProvider } from './context/WishlistContext'
import { StoreLayout } from './components/layout/StoreLayout'
import { CustomerLayout } from './components/layout/CustomerLayout'
import { AdminLayout } from './components/layout/AdminLayout'
import { RequireAdmin, RequireAuth, RequireStaff } from './components/layout/AuthLayout'

import Home from './pages/public/Home'
import Shop from './pages/public/Shop'
import CategoryPage from './pages/public/CategoryPage'
import ProductDetail from './pages/public/ProductDetail'
import Services from './pages/public/Services'
import About from './pages/public/About'
import Contact from './pages/public/Contact'
import Cart from './pages/public/Cart'
import Checkout from './pages/public/Checkout'
import PaymentCallback from './pages/public/PaymentCallback'
import PaymentSimulate from './pages/public/PaymentSimulate'
import NotFound from './pages/public/NotFound'

import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'
import VerifyEmail from './pages/auth/VerifyEmail'

import Overview from './pages/customer/Overview'
import Profile from './pages/customer/Profile'
import Orders from './pages/customer/Orders'
import OrderDetail from './pages/customer/OrderDetail'
import Purchases from './pages/customer/Purchases'
import Wishlist from './pages/customer/Wishlist'
import Payments from './pages/customer/Payments'
import Shipping from './pages/customer/Shipping'
import Pickup from './pages/customer/Pickup'
import Notifications from './pages/customer/Notifications'
import Support from './pages/customer/Support'

import Dashboard from './pages/admin/Dashboard'
import AdminCustomers from './pages/admin/Customers'
import CustomerDetail from './pages/admin/CustomerDetail'
import LoginActivity from './pages/admin/LoginActivity'
import AdminProducts from './pages/admin/Products'
import ProductForm from './pages/admin/ProductForm'
import Categories from './pages/admin/Categories'
import Inventory from './pages/admin/Inventory'
import AdminOrders from './pages/admin/Orders'
import AdminOrderDetail from './pages/admin/OrderDetail'
import AdminPayments from './pages/admin/Payments'
import Batches from './pages/admin/Batches'
import BatchDetail from './pages/admin/BatchDetail'
import AdminPickup from './pages/admin/Pickup'
import Collections from './pages/admin/Collections'
import CollectionVerify from './pages/admin/CollectionVerify'
import Reviews from './pages/admin/Reviews'
import AdminNotifications from './pages/admin/Notifications'
import AdminServices from './pages/admin/Services'
import Reports from './pages/admin/Reports'
import ActivityLogs from './pages/admin/ActivityLogs'
import Settings from './pages/admin/Settings'

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <SettingsProvider>
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <Routes>
                  <Route element={<StoreLayout />}>
                    <Route index element={<Home />} />
                    <Route path="shop" element={<Shop />} />
                    <Route path="category/:slug" element={<CategoryPage />} />
                    <Route path="product/:slug" element={<ProductDetail />} />
                    <Route path="services" element={<Services />} />
                    <Route path="about" element={<About />} />
                    <Route path="contact" element={<Contact />} />
                    <Route path="cart" element={<Cart />} />
                    <Route
                      path="checkout"
                      element={
                        <RequireAuth>
                          <Checkout />
                        </RequireAuth>
                      }
                    />
                    <Route path="payment/callback" element={<PaymentCallback />} />
                    <Route path="payment/simulate" element={<PaymentSimulate />} />
                  </Route>

                  <Route path="login" element={<Login />} />
                  <Route path="register" element={<Register />} />
                  <Route path="forgot-password" element={<ForgotPassword />} />
                  <Route path="reset-password" element={<ResetPassword />} />
                  <Route path="verify-email" element={<VerifyEmail />} />

                  <Route
                    path="account"
                    element={
                      <RequireAuth>
                        <CustomerLayout />
                      </RequireAuth>
                    }
                  >
                    <Route index element={<Overview />} />
                    <Route path="shop" element={<Shop />} />
                    <Route path="category/:slug" element={<CategoryPage />} />
                    <Route path="product/:slug" element={<ProductDetail />} />
                    <Route path="cart" element={<Cart />} />
                    <Route path="checkout" element={<Checkout />} />
                    <Route path="profile" element={<Profile />} />
                    <Route path="orders" element={<Orders />} />
                    <Route path="orders/:id" element={<OrderDetail />} />
                    <Route path="purchases" element={<Purchases />} />
                    <Route path="wishlist" element={<Wishlist />} />
                    <Route path="payments" element={<Payments />} />
                    <Route path="shipping" element={<Shipping />} />
                    <Route path="pickup" element={<Pickup />} />
                    <Route path="notifications" element={<Notifications />} />
                    <Route path="support" element={<Support />} />
                  </Route>

                  {/* Pickup and collection desk: administrators and collection officers */}
                  <Route
                    element={
                      <RequireStaff>
                        <AdminLayout />
                      </RequireStaff>
                    }
                  >
                    <Route path="admin/pickup" element={<AdminPickup />} />
                    <Route path="admin/collections" element={<Collections />} />
                    <Route path="admin/collections/verify" element={<CollectionVerify />} />
                  </Route>

                  <Route
                    path="admin"
                    element={
                      <RequireAdmin>
                        <AdminLayout />
                      </RequireAdmin>
                    }
                  >
                    <Route index element={<Dashboard />} />
                    <Route path="customers" element={<AdminCustomers />} />
                    <Route path="customers/:id" element={<CustomerDetail />} />
                    <Route path="login-activity" element={<LoginActivity />} />
                    <Route path="products" element={<AdminProducts />} />
                    <Route path="products/new" element={<ProductForm />} />
                    <Route path="products/:id" element={<ProductForm />} />
                    <Route path="categories" element={<Categories />} />
                    <Route path="inventory" element={<Inventory />} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="orders/:id" element={<AdminOrderDetail />} />
                    <Route path="payments" element={<AdminPayments />} />
                    <Route path="batches" element={<Batches />} />
                    <Route path="batches/:id" element={<BatchDetail />} />
                    <Route path="reviews" element={<Reviews />} />
                    <Route path="notifications" element={<AdminNotifications />} />
                    <Route path="services" element={<AdminServices />} />
                    <Route path="reports" element={<Reports />} />
                    <Route path="activity" element={<ActivityLogs />} />
                    <Route path="settings" element={<Settings />} />
                  </Route>

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </SettingsProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
