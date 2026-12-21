/**
 * Local development backend.
 *
 * Implements the same API contract as the Supabase backend against a
 * localStorage-persisted relational store. It exists so the complete
 * customer → payment → approval → shipping batch → collection workflow can be
 * demonstrated and tested without cloud credentials. Production deployments
 * use the Supabase implementation in `supabaseBackend.js`.
 */
import { seedCategories, seedProducts, seedServices, seedSettings, seedCoupons } from './seed'
import { discountPercent } from '../lib/utils'
import { blobToDataUrl, prepareImageFile } from '../lib/imageUpload'

const STORAGE_KEY = 'elumaka.local.v2'
const SESSION_KEY = 'elumaka.session.v1'
const CHANGE_EVENT = 'elumaka:local-change'

const nowIso = () => new Date().toISOString()
const uid = (prefix = 'id') =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2, 12)}`

const DEMO_PASSWORD = 'Password123!'

const demoUsers = [
  {
    id: 'user-admin',
    email: 'admin@elumaka.ng',
    password: DEMO_PASSWORD,
    full_name: 'Elumaka Administrator',
    phone: '08030000001',
    email_verified: true,
    created_at: '2026-01-05T08:00:00.000Z',
  },
  {
    id: 'user-customer',
    email: 'customer@elumaka.ng',
    password: DEMO_PASSWORD,
    full_name: 'Ada Customer',
    phone: '08030000002',
    email_verified: true,
    created_at: '2026-02-11T09:30:00.000Z',
  },
  {
    id: 'user-customer-2',
    email: 'customer2@elumaka.ng',
    password: DEMO_PASSWORD,
    full_name: 'Tunde Buyer',
    phone: '08030000003',
    email_verified: true,
    created_at: '2026-03-02T11:15:00.000Z',
  },
  {
    id: 'user-officer',
    email: 'officer@elumaka.ng',
    password: DEMO_PASSWORD,
    full_name: 'Collection Officer',
    phone: '08030000004',
    email_verified: true,
    created_at: '2026-01-20T10:00:00.000Z',
  },
]

const demoRoles = [
  { id: 'role-1', user_id: 'user-admin', role: 'admin' },
  { id: 'role-2', user_id: 'user-customer', role: 'customer' },
  { id: 'role-3', user_id: 'user-customer-2', role: 'customer' },
  { id: 'role-4', user_id: 'user-officer', role: 'collection_officer' },
]

function freshStore() {
  const products = seedProducts.map((product) => ({
    ...product,
    specs: product.specs.map((spec) => ({ ...spec })),
    images: product.images.map((image) => ({ ...image, id: uid('img') })),
    created_at: new Date(Date.now() - Math.random() * 30 * 86400000).toISOString(),
  }))

  return {
    meta: { orderSeq: 0, batchSeq: 0, initialized_at: nowIso() },
    users: demoUsers.map((user) => ({ ...user })),
    roles: demoRoles.map((role) => ({ ...role })),
    categories: seedCategories.map((c) => ({ ...c })),
    products,
    reviews: [],
    carts: [],
    cart_items: [],
    wishlist_items: [],
    coupons: seedCoupons.map((c) => ({ ...c })),
    orders: [],
    order_items: [],
    payments: [],
    order_status_history: [],
    batches: [],
    batch_items: [],
    batch_history: [],
    collection_records: [],
    notifications: [],
    activity_logs: [],
    login_activities: [],
    inventory_movements: [],
    services: seedServices.map((s) => ({ ...s })),
    settings: JSON.parse(JSON.stringify(seedSettings)),
    contact_messages: [],
  }
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const store = freshStore()
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
      return store
    }
    const parsed = JSON.parse(raw)
    // Merge newly shipped settings keys without losing operator edits.
    parsed.settings = { ...JSON.parse(JSON.stringify(seedSettings)), ...(parsed.settings ?? {}) }
    return parsed
  } catch {
    const store = freshStore()
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
    } catch {
      /* storage unavailable */
    }
    return store
  }
}

let store = loadStore()

function persist({ silent = false } = {}) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    /* storage may be unavailable (private mode) */
  }
  if (!silent) {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT))
    try {
      localStorage.setItem('elumaka.ping', String(Date.now()))
    } catch {
      /* ignore */
    }
  }
}

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeSession(session) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent('elumaka:auth-change'))
}

function currentUser() {
  const session = readSession()
  if (!session?.userId) return null
  return store.users.find((u) => u.id === session.userId) ?? null
}

function requireUser() {
  const user = currentUser()
  if (!user) throw new Error('Please sign in to continue.')
  return user
}

function rolesFor(userId) {
  return store.roles.filter((r) => r.user_id === userId).map((r) => r.role)
}

function requireRole(role) {
  const user = requireUser()
  const roles = rolesFor(user.id)
  if (role === 'admin' && !roles.includes('admin')) throw new Error('Administrator access is required.')
  if (role === 'staff' && !roles.includes('admin') && !roles.includes('collection_officer'))
    throw new Error('Authorised staff access is required.')
  return user
}

function logActivity(user, action, entityType, entityId, details = {}) {
  store.activity_logs.unshift({
    id: uid('log'),
    user_id: user?.id ?? null,
    user_name: user?.full_name ?? 'System',
    action,
    entity_type: entityType,
    entity_id: entityId ?? null,
    details,
    created_at: nowIso(),
  })
  store.activity_logs = store.activity_logs.slice(0, 800)
}

function notify(userId, type, title, body, extra = {}) {
  const dedupe = extra.dedupe_key
  if (dedupe && store.notifications.some((n) => n.dedupe_key === dedupe)) return
  store.notifications.unshift({
    id: uid('ntf'),
    user_id: userId,
    type,
    title,
    body,
    link: extra.link ?? null,
    order_id: extra.order_id ?? null,
    batch_id: extra.batch_id ?? null,
    dedupe_key: dedupe ?? null,
    is_read: false,
    created_at: nowIso(),
  })
}

function ensureCart(userId) {
  let cart = store.carts.find((c) => c.user_id === userId)
  if (!cart) {
    cart = { id: uid('cart'), user_id: userId, created_at: nowIso() }
    store.carts.push(cart)
  }
  return cart
}

function ratingFor(productId) {
  const reviews = store.reviews.filter((r) => r.product_id === productId && r.status === 'approved')
  if (!reviews.length) return { rating_average: null, review_count: 0 }
  const total = reviews.reduce((sum, review) => sum + review.rating, 0)
  return { rating_average: Math.round((total / reviews.length) * 10) / 10, review_count: reviews.length }
}

function productView(product, { withCategory = true } = {}) {
  if (!product) return null
  const category = withCategory ? store.categories.find((c) => c.id === product.category_id) : null
  return {
    ...product,
    specs: (product.specs ?? []).map((spec, index) => ({ ...spec, sort_order: index })),
    images: (product.images ?? []).map((image, index) => ({
      ...image,
      sort_order: image.sort_order ?? index,
      alt: image.alt || product.name,
    })),
    category: category ? { id: category.id, name: category.name, slug: category.slug } : null,
    category_name: category?.name ?? null,
    ...ratingFor(product.id),
    discount_percent: discountPercent(product.price, product.compare_at_price),
    in_stock: product.stock_quantity > 0,
    low_stock: product.stock_quantity > 0 && product.stock_quantity <= (product.low_stock_threshold ?? 5),
  }
}

function orderView(order) {
  if (!order) return null
  const items = store.order_items
    .filter((item) => item.order_id === order.id)
    .map((item) => {
      const batchQty = store.batch_items
        .filter((bi) => bi.order_item_id === item.id)
        .reduce((sum, bi) => sum + bi.quantity, 0)
      const collectedQty = store.collection_records
        .filter((record) => record.order_item_id === item.id)
        .reduce((sum, record) => sum + record.quantity, 0)
      return { ...item, batch_quantity: batchQty, collected_quantity: collectedQty }
    })
  const payments = store.payments
    .filter((p) => p.order_id === order.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  return { ...order, items, payments }
}

function batchItemView(batchItem) {
  const orderItem = store.order_items.find((oi) => oi.id === batchItem.order_item_id)
  const order = orderItem ? store.orders.find((o) => o.id === orderItem.order_id) : null
  const collected = store.collection_records
    .filter((r) => r.batch_item_id === batchItem.id)
    .reduce((sum, r) => sum + r.quantity, 0)
  return {
    ...batchItem,
    order_item_id: batchItem.order_item_id,
    product_id: orderItem?.product_id ?? null,
    product_name: orderItem?.product_name ?? 'Product removed',
    product_image: orderItem?.product_image ?? null,
    unit_price: orderItem?.unit_price ?? 0,
    purchased_quantity: orderItem?.quantity ?? 0,
    order_id: order?.id ?? null,
    order_number: order?.order_number ?? '—',
    customer_id: order?.user_id ?? null,
    customer_name: order?.customer_name ?? '—',
    customer_phone: order?.customer_phone ?? '',
    customer_email: order?.customer_email ?? '',
    collected_quantity: collected,
    remaining_quantity: Math.max(batchItem.quantity - collected, 0),
  }
}

function batchView(batch) {
  if (!batch) return null
  const items = store.batch_items
    .filter((bi) => bi.batch_id === batch.id)
    .map(batchItemView)
  const assigned = items.reduce((sum, item) => sum + item.quantity, 0)
  return {
    ...batch,
    items,
    assigned_quantity: assigned,
    remaining_capacity: Math.max((batch.max_capacity ?? 0) - assigned, 0),
    customer_count: new Set(items.map((i) => i.customer_id)).size,
    order_count: new Set(items.map((i) => i.order_id)).size,
    history: store.batch_history
      .filter((h) => h.batch_id === batch.id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
  }
}

function computeTotals(userId, couponCode) {
  const cart = ensureCart(userId)
  const lines = store.cart_items
    .filter((item) => item.cart_id === cart.id)
    .map((item) => {
      const product = store.products.find((p) => p.id === item.product_id)
      return { item, product }
    })
    .filter(({ product }) => product && product.is_active)

  const subtotal = lines.reduce((sum, { item, product }) => sum + product.price * item.quantity, 0)
  let discount = 0
  let coupon = null
  if (couponCode) {
    coupon = store.coupons.find((c) => c.code.toUpperCase() === couponCode.toUpperCase() && c.is_active)
    if (coupon && subtotal >= (coupon.min_subtotal ?? 0) && (!coupon.expires_at || new Date(coupon.expires_at) > new Date())) {
      discount = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value
      if (coupon.max_discount) discount = Math.min(discount, coupon.max_discount)
    } else {
      coupon = null
    }
  }
  return { lines, subtotal, discount, coupon, deliveryFee: 0, total: subtotal - discount }
}

function cartView(userId) {
  const cart = ensureCart(userId)
  const items = store.cart_items
    .filter((item) => item.cart_id === cart.id)
    .map((item) => {
      const product = store.products.find((p) => p.id === item.product_id)
      return product
        ? { ...item, product: productView(product), line_total: product.price * item.quantity }
        : null
    })
    .filter(Boolean)
  const subtotal = items.reduce((sum, item) => sum + item.line_total, 0)
  return { id: cart.id, items, subtotal, item_count: items.reduce((n, i) => n + i.quantity, 0) }
}

function itemStage(item) {
  if (item.approval_status === 'rejected') return 'rejected'
  if (item.quantity > 0 && item.collected_quantity >= item.quantity) return 'collected'
  const batchItems = store.batch_items.filter((bi) => bi.order_item_id === item.id)
  if (batchItems.length) {
    const statuses = batchItems
      .map((bi) => store.batches.find((b) => b.id === bi.batch_id)?.status)
      .filter(Boolean)
    if (statuses.includes('ready_for_pickup')) return 'ready_for_pickup'
    if (statuses.includes('arrived')) return 'arrived'
    if (statuses.includes('shipped')) return 'shipped'
    if (statuses.includes('ready_for_shipment') || statuses.includes('preparing')) return 'assigned'
  }
  if (item.approval_status === 'approved') return 'approved'
  return 'placed'
}

function purchaseView(orderItem) {
  const order = store.orders.find((o) => o.id === orderItem.order_id)
  const product = store.products.find((p) => p.id === orderItem.product_id)
  // Collection totals are always derived from the collection records (the
  // same way the Supabase `my_purchases` function derives them) so partial
  // handovers across several batches are reflected immediately.
  const collectedQuantity = store.collection_records
    .filter((record) => record.order_item_id === orderItem.id)
    .reduce((sum, record) => sum + Number(record.quantity || 0), 0)
  const stage = itemStage({ ...orderItem, collected_quantity: collectedQuantity })
  const rawBatchItems = store.batch_items.filter((bi) => bi.order_item_id === orderItem.id)
  const relatedBatches = rawBatchItems
    .map((bi) => store.batches.find((b) => b.id === bi.batch_id))
    .filter(Boolean)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  const first = (field) =>
    relatedBatches.map((batch) => batch[field]).filter(Boolean).sort()[0] ?? null
  const assignedAt = rawBatchItems
    .map((bi) => bi.assigned_at)
    .filter(Boolean)
    .sort()[0] ?? null
  const collectedRecord = store.collection_records
    .filter((record) => record.order_item_id === orderItem.id)
    .sort((a, b) => new Date(b.collected_at) - new Date(a.collected_at))[0]

  const batchItems = rawBatchItems
    .map((bi) => {
      const batch = store.batches.find((b) => b.id === bi.batch_id)
      return batch
        ? {
            id: batch.id,
            batch_number: batch.batch_number,
            status: batch.status,
            collection_location: batch.collection_location,
            collection_instructions: batch.collection_instructions,
            shipped_at: batch.shipped_at,
            actual_arrival_date: batch.actual_arrival_date,
            ready_for_pickup_at: batch.ready_for_pickup_at,
            quantity: bi.quantity,
          }
        : null
    })
    .filter(Boolean)
  return {
    id: orderItem.id,
    order_id: order?.id,
    order_number: order?.order_number,
    order_date: order?.placed_at,
    product_id: orderItem.product_id,
    product_name: orderItem.product_name,
    product_image: orderItem.product_image ?? product?.images?.[0]?.url ?? null,
    quantity: orderItem.quantity,
    unit_price: orderItem.unit_price,
    line_total: orderItem.line_total,
    approval_status: orderItem.approval_status,
    stage,
    batches: batchItems,
    timeline: {
      placed: order?.placed_at ?? orderItem.created_at,
      approved: order?.approval_status === 'approved' || orderItem.approval_status === 'approved' ? order?.approved_at ?? null : null,
      assigned: assignedAt,
      shipped: first('shipped_at'),
      arrived: first('actual_arrival_date'),
      ready_for_pickup: first('ready_for_pickup_at'),
      collected: collectedRecord?.collected_at ?? null,
    },
    collected_quantity: collectedQuantity,
    remaining_quantity: Math.max(orderItem.quantity - collectedQuantity, 0),
  }
}

/* -------------------------------------------------------------------------- */
/* Public API                                                                  */
/* -------------------------------------------------------------------------- */

export const localBackend = {
  mode: 'local',

  auth: {
    async getSession() {
      const user = currentUser()
      if (!user) return null
      return {
        user: { id: user.id, email: user.email, email_confirmed_at: user.email_verified ? nowIso() : null },
        profile: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          phone: user.phone,
          address: user.address ?? '',
          city: user.city ?? '',
          state: user.state ?? '',
          avatar_url: user.avatar_url ?? null,
          created_at: user.created_at,
        },
        roles: rolesFor(user.id),
      }
    },

    async signIn({ email, password }) {
      const user = store.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
      const record = {
        id: uid('login'),
        user_id: user?.id ?? null,
        email: email.trim().toLowerCase(),
        status: user && user.password === password ? 'success' : 'failed',
        user_agent: navigator.userAgent,
        created_at: nowIso(),
      }
      store.login_activities.unshift(record)
      store.login_activities = store.login_activities.slice(0, 400)
      if (!user || user.password !== password) {
        persist()
        throw new Error('Email or password is incorrect.')
      }
      if (!user.email_verified) {
        persist()
        throw new Error('Please verify your email address before signing in.')
      }
      writeSession({ userId: user.id, created_at: nowIso() })
      logActivity(user, 'login', 'auth', user.id)
      persist()
      return this.getSession()
    },

    async signUp({ fullName, email, phone, password }) {
      const exists = store.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())
      if (exists) throw new Error('An account with this email already exists.')
      const user = {
        id: uid('user'),
        email: email.trim().toLowerCase(),
        password,
        full_name: fullName.trim(),
        phone: phone.trim(),
        email_verified: true,
        created_at: nowIso(),
      }
      store.users.push(user)
      store.roles.push({ id: uid('role'), user_id: user.id, role: 'customer' })
      logActivity(user, 'register', 'auth', user.id)
      notify(user.id, 'system', 'Welcome to Elumaka', 'Your account is ready. Browse solar products and track every order from payment to collection.', { link: '/shop' })
      writeSession({ userId: user.id, created_at: nowIso() })
      persist()
      return this.getSession()
    },

    async signOut() {
      const user = currentUser()
      if (user) logActivity(user, 'logout', 'auth', user.id)
      writeSession(null)
      persist()
    },

    async resetPassword(email) {
      const user = store.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
      if (!user) return { sent: true }
      return { sent: true }
    },

    async updatePassword(password) {
      const user = requireUser()
      user.password = password
      logActivity(user, 'password_changed', 'auth', user.id)
      persist()
      return { updated: true }
    },

    async updateProfile(patch) {
      const user = requireUser()
      Object.assign(user, {
        full_name: patch.fullName ?? user.full_name,
        phone: patch.phone ?? user.phone,
        address: patch.address ?? user.address,
        city: patch.city ?? user.city,
        state: patch.state ?? user.state,
        avatar_url: patch.avatarUrl ?? user.avatar_url,
      })
      logActivity(user, 'profile_updated', 'profile', user.id)
      persist()
      return this.getSession()
    },

    async resendVerification() {
      return { sent: true }
    },

    onAuthStateChange(callback) {
      const handler = () => {
        this.getSession().then(callback)
      }
      window.addEventListener('elumaka:auth-change', handler)
      window.addEventListener('storage', handler)
      return () => {
        window.removeEventListener('elumaka:auth-change', handler)
        window.removeEventListener('storage', handler)
      }
    },
  },

  catalog: {
    async listCategories() {
      return store.categories
        .filter((c) => c.is_active)
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .map((category) => ({
          ...category,
          product_count: store.products.filter((p) => p.category_id === category.id && p.is_active).length,
        }))
    },

    async listProducts(params = {}) {
      const {
        search = '',
        category = '',
        brands = [],
        minPrice = null,
        maxPrice = null,
        inStock = false,
        minRating = 0,
        sort = 'popularity',
        page = 1,
        pageSize = 12,
        featured = false,
        onOffer = false,
        newArrivals = false,
        bestSellers = false,
        includeInactive = false,
        ids = null,
      } = params

      let items = store.products.filter((p) => (includeInactive ? true : p.is_active))
      if (ids) items = items.filter((p) => ids.includes(p.id))
      if (category) {
        const cat = store.categories.find((c) => c.slug === category || c.id === category)
        items = cat ? items.filter((p) => p.category_id === cat.id) : items
      }
      if (search) {
        const term = search.trim().toLowerCase()
        items = items.filter((p) => {
          const categoryName = store.categories.find((c) => c.id === p.category_id)?.name ?? ''
          const specs = (p.specs ?? []).map((s) => `${s.label} ${s.value}`).join(' ')
          return [p.name, p.brand, p.model, p.sku, p.description, p.short_description, categoryName, specs]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(term)
        })
      }
      if (brands.length) items = items.filter((p) => brands.includes(p.brand))
      if (minPrice !== null && minPrice !== '') items = items.filter((p) => p.price >= Number(minPrice))
      if (maxPrice !== null && maxPrice !== '') items = items.filter((p) => p.price <= Number(maxPrice))
      if (inStock) items = items.filter((p) => p.stock_quantity > 0)
      if (featured) items = items.filter((p) => p.is_featured)
      if (onOffer) items = items.filter((p) => p.compare_at_price > p.price)
      if (newArrivals) items = [...items].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      if (bestSellers) items = [...items].sort((a, b) => b.sold_count - a.sold_count)

      const withRating = items.map((p) => ({ ...p, ...ratingFor(p.id) }))
      const filtered = minRating
        ? withRating.filter((p) => (p.rating_average ?? 0) >= Number(minRating))
        : withRating

      const sorters = {
        price_asc: (a, b) => a.price - b.price,
        price_desc: (a, b) => b.price - a.price,
        newest: (a, b) => new Date(b.created_at) - new Date(a.created_at),
        rating: (a, b) => (b.rating_average ?? 0) - (a.rating_average ?? 0),
        popularity: (a, b) => b.sold_count - a.sold_count || b.stock_quantity - a.stock_quantity,
      }
      filtered.sort(sorters[sort] ?? sorters.popularity)

      const total = filtered.length
      const start = (Number(page) - 1) * Number(pageSize)
      const paged = filtered.slice(start, start + Number(pageSize))
      return { items: paged.map((p) => productView(p)), total, page: Number(page), pageSize: Number(pageSize) }
    },

    async getProduct(slugOrId) {
      const product = store.products.find((p) => p.slug === slugOrId || p.id === slugOrId)
      if (!product) return null
      return productView(product)
    },

    async getRelated(product, limit = 4) {
      const items = store.products.filter(
        (p) => p.id !== product.id && p.is_active && (p.category_id === product.category_id || p.brand === product.brand),
      )
      return items.slice(0, limit).map((p) => productView(p))
    },

    async getFilterOptions() {
      const active = store.products.filter((p) => p.is_active)
      const prices = active.map((p) => p.price)
      return {
        brands: [...new Set(active.map((p) => p.brand))].sort(),
        minPrice: prices.length ? Math.min(...prices) : 0,
        maxPrice: prices.length ? Math.max(...prices) : 0,
      }
    },

    async listServices() {
      return store.services
        .filter((s) => s.is_active)
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    },

    async getSettings() {
      return JSON.parse(JSON.stringify(store.settings))
    },

    async submitContact(payload) {
      store.contact_messages.unshift({ id: uid('msg'), ...payload, created_at: nowIso() })
      const admin = store.users.find((u) => rolesFor(u.id).includes('admin'))
      if (admin) {
        notify(admin.id, 'system', 'New contact message', `${payload.name}: ${payload.subject}`, { link: '/admin/settings' })
      }
      persist()
      return { received: true }
    },

    async searchSuggestions(term, limit = 6) {
      if (!term || term.trim().length < 2) return { products: [], categories: [] }
      const q = term.trim().toLowerCase()
      const products = store.products
        .filter((p) => p.is_active && `${p.name} ${p.brand} ${p.model ?? ''}`.toLowerCase().includes(q))
        .slice(0, limit)
        .map((p) => productView(p))
      const categories = store.categories
        .filter((c) => c.is_active && c.name.toLowerCase().includes(q))
        .slice(0, 3)
      return { products, categories }
    },
  },

  cart: {
    async get() {
      const user = requireUser()
      return cartView(user.id)
    },

    async add(productId, quantity = 1) {
      const user = requireUser()
      const product = store.products.find((p) => p.id === productId && p.is_active)
      if (!product) throw new Error('This product is no longer available.')
      if (product.stock_quantity < quantity) throw new Error('Requested quantity exceeds available stock.')
      const cart = ensureCart(user.id)
      const existing = store.cart_items.find((i) => i.cart_id === cart.id && i.product_id === productId)
      if (existing) {
        const next = existing.quantity + quantity
        if (next > product.stock_quantity) throw new Error(`Only ${product.stock_quantity} units are available.`)
        existing.quantity = next
      } else {
        store.cart_items.push({ id: uid('ci'), cart_id: cart.id, product_id: productId, quantity, created_at: nowIso() })
      }
      logActivity(user, 'cart_item_added', 'cart', productId, { quantity })
      persist()
      return cartView(user.id)
    },

    async setQuantity(itemId, quantity) {
      const user = requireUser()
      const cart = ensureCart(user.id)
      const item = store.cart_items.find((i) => i.id === itemId && i.cart_id === cart.id)
      if (!item) throw new Error('Cart item not found.')
      if (quantity <= 0) {
        store.cart_items = store.cart_items.filter((i) => i.id !== itemId)
      } else {
        const product = store.products.find((p) => p.id === item.product_id)
        if (product && quantity > product.stock_quantity)
          throw new Error(`Only ${product.stock_quantity} units are available.`)
        item.quantity = quantity
      }
      logActivity(user, 'cart_updated', 'cart', itemId, { quantity })
      persist()
      return cartView(user.id)
    },

    async remove(itemId) {
      const user = requireUser()
      store.cart_items = store.cart_items.filter((i) => i.id !== itemId)
      logActivity(user, 'cart_item_removed', 'cart', itemId)
      persist()
      return cartView(user.id)
    },

    async clear() {
      const user = requireUser()
      const cart = ensureCart(user.id)
      store.cart_items = store.cart_items.filter((i) => i.cart_id !== cart.id)
      persist()
      return cartView(user.id)
    },

    async validateCoupon(code) {
      requireUser()
      const coupon = store.coupons.find(
        (c) => c.code.toUpperCase() === code.trim().toUpperCase() && c.is_active,
      )
      if (!coupon) throw new Error('This discount code is not valid.')
      if (coupon.expires_at && new Date(coupon.expires_at) < new Date())
        throw new Error('This discount code has expired.')
      return coupon
    },
  },

  wishlist: {
    async list() {
      const user = requireUser()
      const rows = store.wishlist_items.filter((w) => w.user_id === user.id)
      return rows
        .map((row) => store.products.find((p) => p.id === row.product_id))
        .filter(Boolean)
        .map((p) => productView(p))
    },

    async toggle(productId) {
      const user = requireUser()
      const existing = store.wishlist_items.find((w) => w.user_id === user.id && w.product_id === productId)
      if (existing) {
        store.wishlist_items = store.wishlist_items.filter((w) => w.id !== existing.id)
        logActivity(user, 'wishlist_removed', 'wishlist', productId)
        persist()
        return { added: false }
      }
      store.wishlist_items.push({ id: uid('wl'), user_id: user.id, product_id: productId, created_at: nowIso() })
      logActivity(user, 'wishlist_added', 'wishlist', productId)
      persist()
      return { added: true }
    },

    async ids() {
      const user = currentUser()
      if (!user) return []
      return store.wishlist_items.filter((w) => w.user_id === user.id).map((w) => w.product_id)
    },
  },

  reviews: {
    async listForProduct(productId) {
      return store.reviews
        .filter((r) => r.product_id === productId && r.status === 'approved')
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map((r) => ({ ...r, user_name: r.user_name }))
    },

    async canReview(productId) {
      const user = currentUser()
      if (!user) return { allowed: false, reason: 'Sign in to review this product.' }
      const purchased = store.orders.some((order) => {
        if (order.user_id !== user.id || order.payment_status !== 'paid') return false
        return store.order_items.some(
          (item) =>
            item.order_id === order.id &&
            item.product_id === productId &&
            item.approval_status !== 'rejected',
        )
      })
      if (!purchased) return { allowed: false, reason: 'Reviews are limited to verified purchasers.' }
      const existing = store.reviews.find((r) => r.product_id === productId && r.user_id === user.id)
      if (existing) return { allowed: false, reason: 'You have already reviewed this product.' }
      return { allowed: true }
    },

    async create({ productId, rating, title, body }) {
      const user = requireUser()
      const check = await this.canReview(productId)
      if (!check.allowed) throw new Error(check.reason)
      store.reviews.unshift({
        id: uid('rev'),
        product_id: productId,
        user_id: user.id,
        user_name: user.full_name,
        rating: Number(rating),
        title: title || null,
        body,
        is_verified_purchase: true,
        status: 'approved',
        created_at: nowIso(),
      })
      logActivity(user, 'review_created', 'product', productId, { rating })
      persist()
      return { created: true }
    },

    async listAll({ status = 'all', search = '' } = {}) {
      requireRole('admin')
      let rows = [...store.reviews]
      if (status !== 'all') rows = rows.filter((r) => r.status === status)
      if (search) {
        const q = search.toLowerCase()
        rows = rows.filter((r) => `${r.user_name} ${r.body} ${r.title ?? ''}`.toLowerCase().includes(q))
      }
      return rows
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map((r) => ({
          ...r,
          product: productView(store.products.find((p) => p.id === r.product_id)),
        }))
    },

    async moderate(id, status) {
      const admin = requireRole('admin')
      const review = store.reviews.find((r) => r.id === id)
      if (!review) throw new Error('Review not found.')
      review.status = status
      logActivity(admin, `review_${status}`, 'review', id)
      persist()
      return { updated: true }
    },
  },

  orders: {
    async create(payload) {
      const user = requireUser()
      const cart = cartView(user.id)
      if (!cart.items.length) throw new Error('Your cart is empty.')

      for (const line of cart.items) {
        const product = store.products.find((p) => p.id === line.product_id)
        if (!product || !product.is_active) throw new Error(`${line.product.name} is no longer available.`)
        if (product.stock_quantity < line.quantity)
          throw new Error(`Only ${product.stock_quantity} units of ${product.name} are available.`)
      }

      const { subtotal, discount, coupon } = computeTotals(user.id, payload.couponCode)
      const settings = store.settings
      const deliveryFee =
        payload.fulfilmentMethod === 'delivery' && subtotal - discount < (settings.free_delivery_threshold ?? 0)
          ? Number(settings.delivery_fee ?? 0)
          : 0
      const total = subtotal - discount + deliveryFee

      store.meta.orderSeq += 1
      const orderNumber = `ELM-${new Date().getFullYear()}-${String(store.meta.orderSeq).padStart(4, '0')}`
      const order = {
        id: uid('ord'),
        order_number: orderNumber,
        user_id: user.id,
        customer_name: payload.customerName,
        customer_email: payload.customerEmail,
        customer_phone: payload.customerPhone,
        fulfilment_method: payload.fulfilmentMethod,
        delivery_address: payload.address || null,
        state: payload.state,
        city: payload.city,
        collection_location: payload.collectionLocation || null,
        delivery_notes: payload.notes || null,
        subtotal,
        discount_total: discount,
        delivery_fee: deliveryFee,
        total,
        coupon_code: coupon?.code ?? null,
        payment_status: 'pending',
        approval_status: 'pending',
        order_status: 'pending_payment',
        rejection_reason: null,
        placed_at: nowIso(),
        created_at: nowIso(),
      }
      store.orders.unshift(order)

      for (const line of cart.items) {
        const product = store.products.find((p) => p.id === line.product_id)
        store.order_items.push({
          id: uid('oi'),
          order_id: order.id,
          product_id: product.id,
          product_name: product.name,
          product_brand: product.brand,
          product_image: product.images?.[0]?.url ?? null,
          unit_price: product.price,
          quantity: line.quantity,
          line_total: product.price * line.quantity,
          approval_status: 'pending',
          rejection_reason: null,
          created_at: nowIso(),
        })
        product.stock_quantity -= line.quantity
        store.inventory_movements.unshift({
          id: uid('mov'),
          product_id: product.id,
          change: -line.quantity,
          reason: 'reserved_for_order',
          reference: orderNumber,
          created_by: user.id,
          created_at: nowIso(),
        })
      }

      store.order_status_history.push({
        id: uid('osh'),
        order_id: order.id,
        status: 'pending_payment',
        note: 'Order placed, awaiting payment',
        created_by: user.id,
        created_at: nowIso(),
      })

      store.cart_items = store.cart_items.filter((i) => i.cart_id !== cart.id)
      notify(user.id, 'order_placed', 'Order placed', `Order ${orderNumber} has been created. Complete payment to have it reviewed.`, {
        link: `/account/orders/${order.id}`,
        order_id: order.id,
      })
      logActivity(user, 'order_placed', 'order', order.id, { total, items: cart.items.length })
      persist()
      return orderView(order)
    },

    async listMine() {
      const user = requireUser()
      return store.orders
        .filter((o) => o.user_id === user.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map(orderView)
    },

    async getMine(id) {
      const user = requireUser()
      const order = store.orders.find((o) => o.id === id && o.user_id === user.id)
      return orderView(order)
    },

    async getByNumber(orderNumber) {
      const user = requireUser()
      const order = store.orders.find((o) => o.order_number === orderNumber && o.user_id === user.id)
      return orderView(order)
    },

    async cancel(id) {
      const user = requireUser()
      const order = store.orders.find((o) => o.id === id && o.user_id === user.id)
      if (!order) throw new Error('Order not found.')
      if (order.payment_status === 'paid')
        throw new Error('Paid orders cannot be cancelled here. Please contact support.')
      if (!['pending_payment', 'placed'].includes(order.order_status))
        throw new Error('This order can no longer be cancelled.')
      order.order_status = 'cancelled'
      order.approval_status = 'rejected'
      order.rejection_reason = 'Cancelled by customer'
      for (const item of store.order_items.filter((i) => i.order_id === order.id)) {
        item.approval_status = 'rejected'
        const product = store.products.find((p) => p.id === item.product_id)
        if (product) {
          product.stock_quantity += item.quantity
          store.inventory_movements.unshift({
            id: uid('mov'),
            product_id: product.id,
            change: item.quantity,
            reason: 'order_cancelled',
            reference: order.order_number,
            created_by: user.id,
            created_at: nowIso(),
          })
        }
      }
      store.order_status_history.push({
        id: uid('osh'),
        order_id: order.id,
        status: 'cancelled',
        note: 'Cancelled by customer',
        created_by: user.id,
        created_at: nowIso(),
      })
      logActivity(user, 'order_cancelled', 'order', order.id)
      persist()
      return orderView(order)
    },

    async statsForCustomer() {
      const user = requireUser()
      const orders = store.orders.filter((o) => o.user_id === user.id)
      const items = store.order_items.filter((oi) => orders.some((o) => o.id === oi.order_id))
      const purchases = items.map(purchaseView)
      return {
        totalOrders: orders.length,
        pendingOrders: orders.filter((o) => o.approval_status === 'pending' && o.payment_status === 'paid').length,
        approvedOrders: orders.filter((o) => o.approval_status === 'approved').length,
        shippedItems: purchases.filter((p) => ['shipped', 'arrived', 'ready_for_pickup'].includes(p.stage)).length,
        readyForPickup: purchases.filter((p) => p.stage === 'ready_for_pickup').length,
        completedPurchases: purchases.filter((p) => p.stage === 'collected').length,
        unpaidOrders: orders.filter((o) => o.payment_status === 'pending').length,
      }
    },

    async myPurchases() {
      const user = requireUser()
      const orders = store.orders.filter((o) => o.user_id === user.id && o.payment_status !== 'failed')
      const items = store.order_items.filter((oi) => orders.some((o) => o.id === oi.order_id))
      return items.map(purchaseView).sort((a, b) => new Date(b.order_date) - new Date(a.order_date))
    },

    async readyForPickup() {
      const user = requireUser()
      const purchases = await this.myPurchases()
      return purchases
        .filter((p) => p.stage === 'ready_for_pickup')
        .map((p) => {
          const batch = p.batches.find((b) => b.status === 'ready_for_pickup') ?? p.batches[0]
          return { ...p, batch }
        })
    },

    async listAdmin({ status = 'all', search = '', paymentStatus = 'all', page = 1, pageSize = 20 } = {}) {
      requireRole('admin')
      let rows = [...store.orders]
      if (status !== 'all') rows = rows.filter((o) => o.approval_status === status)
      if (paymentStatus !== 'all') rows = rows.filter((o) => o.payment_status === paymentStatus)
      if (search) {
        const q = search.toLowerCase()
        rows = rows.filter((o) =>
          `${o.order_number} ${o.customer_name} ${o.customer_email} ${o.customer_phone}`.toLowerCase().includes(q),
        )
      }
      rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      const total = rows.length
      const start = (Number(page) - 1) * Number(pageSize)
      return {
        items: rows.slice(start, start + Number(pageSize)).map(orderView),
        total,
        page: Number(page),
        pageSize: Number(pageSize),
        counts: {
          all: store.orders.length,
          pending: store.orders.filter((o) => o.approval_status === 'pending').length,
          approved: store.orders.filter((o) => o.approval_status === 'approved').length,
          rejected: store.orders.filter((o) => o.approval_status === 'rejected').length,
        },
      }
    },

    async getAdmin(id) {
      requireRole('admin')
      const order = store.orders.find((o) => o.id === id)
      if (!order) return null
      const customer = store.users.find((u) => u.id === order.user_id)
      return {
        ...orderView(order),
        customer: customer
          ? { id: customer.id, full_name: customer.full_name, email: customer.email, phone: customer.phone }
          : null,
        history: store.order_status_history
          .filter((h) => h.order_id === id)
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
      }
    },

    async approve(id, { itemIds = null } = {}) {
      const admin = requireRole('admin')
      const order = store.orders.find((o) => o.id === id)
      if (!order) throw new Error('Order not found.')
      if (order.payment_status !== 'paid')
        throw new Error('Payment must be verified before an order can be approved.')
      if (order.approval_status === 'approved') return orderView(order)
      const items = store.order_items.filter(
        (i) => i.order_id === id && (!itemIds || itemIds.includes(i.id)),
      )
      if (!items.length) throw new Error('No eligible items to approve.')
      for (const item of items) item.approval_status = 'approved'
      const remaining = store.order_items.filter((i) => i.order_id === id && i.approval_status === 'pending')
      order.approval_status = remaining.length ? 'partially_approved' : 'approved'
      order.order_status = 'processing'
      order.approved_at = nowIso()
      store.order_status_history.push({
        id: uid('osh'),
        order_id: id,
        status: 'approved',
        note: remaining.length ? 'Partially approved' : 'Order approved',
        created_by: admin.id,
        created_at: nowIso(),
      })
      notify(order.user_id, 'order_approved', 'Order approved', `Order ${order.order_number} has been approved and will be assigned to a shipping batch.`, {
        link: `/account/orders/${order.id}`,
        order_id: order.id,
        dedupe_key: `approved:${order.id}`,
      })
      logActivity(admin, 'order_approved', 'order', id)
      persist()
      return orderView(order)
    },

    async reject(id, reason) {
      const admin = requireRole('admin')
      const order = store.orders.find((o) => o.id === id)
      if (!order) throw new Error('Order not found.')
      if (!reason || reason.trim().length < 5) throw new Error('Provide a rejection reason.')
      if (['shipped', 'completed'].includes(order.order_status))
        throw new Error('An order that has shipped cannot be rejected.')
      order.approval_status = 'rejected'
      order.order_status = 'rejected'
      order.rejection_reason = reason.trim()
      for (const item of store.order_items.filter((i) => i.order_id === id)) {
        if (item.approval_status === 'approved') continue
        item.approval_status = 'rejected'
        item.rejection_reason = reason.trim()
        const product = store.products.find((p) => p.id === item.product_id)
        if (product) {
          product.stock_quantity += item.quantity
          store.inventory_movements.unshift({
            id: uid('mov'),
            product_id: product.id,
            change: item.quantity,
            reason: 'order_rejected',
            reference: order.order_number,
            created_by: admin.id,
            created_at: nowIso(),
          })
        }
      }
      store.order_status_history.push({
        id: uid('osh'),
        order_id: id,
        status: 'rejected',
        note: reason.trim(),
        created_by: admin.id,
        created_at: nowIso(),
      })
      notify(order.user_id, 'order_rejected', 'Order rejected', `Order ${order.order_number} was rejected. Reason: ${reason.trim()}`, {
        link: `/account/orders/${order.id}`,
        order_id: order.id,
        dedupe_key: `rejected:${order.id}`,
      })
      logActivity(admin, 'order_rejected', 'order', id, { reason })
      persist()
      return orderView(order)
    },
  },

  payments: {
    async initialize(orderId, provider) {
      const user = requireUser()
      const order = store.orders.find((o) => o.id === orderId && o.user_id === user.id)
      if (!order) throw new Error('Order not found.')
      if (order.payment_status === 'paid') throw new Error('This order has already been paid.')
      if (provider !== 'paystack') throw new Error('Paystack is the only supported payment provider.')
      let payment = store.payments.find((p) => p.order_id === orderId && p.status === 'pending')
      const reference = payment?.reference ?? `ELM-${provider.toUpperCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
      if (!payment) {
        payment = {
          id: uid('pay'),
          order_id: orderId,
          user_id: user.id,
          provider,
          reference,
          amount: order.total,
          currency: 'NGN',
          status: 'pending',
          paid_at: null,
          provider_reference: null,
          created_at: nowIso(),
        }
        store.payments.unshift(payment)
      } else {
        payment.provider = provider
        payment.amount = order.total
      }
      logActivity(user, 'payment_initialized', 'payment', payment.id, { provider, reference })
      persist()
      return {
        reference,
        provider,
        amount: payment.amount,
        authorization_url: `/payment/simulate?reference=${encodeURIComponent(reference)}`,
        mode: 'local',
      }
    },

    async getByReference(reference) {
      const user = requireUser()
      const payment = store.payments.find((p) => p.reference === reference)
      if (!payment) return null
      const order = store.orders.find((o) => o.id === payment.order_id)
      if (payment.user_id !== user.id && !rolesFor(user.id).includes('admin')) return null
      return { ...payment, order: orderView(order) }
    },

    async verify(reference) {
      const payment = store.payments.find((p) => p.reference === reference)
      if (!payment) throw new Error('Payment reference not found.')
      const order = store.orders.find((o) => o.id === payment.order_id)
      if (!order) throw new Error('Order not found for this payment.')

      if (payment.status === 'paid') return { status: 'paid', orderId: order.id, alreadyProcessed: true }
      if (payment.status === 'failed') throw new Error('This payment failed. Start a new payment attempt.')

      payment.status = 'paid'
      payment.paid_at = nowIso()
      payment.provider_reference = `SIM-${payment.reference}`
      order.payment_status = 'paid'
      order.order_status = 'placed'
      order.paid_at = nowIso()
      store.order_status_history.push({
        id: uid('osh'),
        order_id: order.id,
        status: 'paid',
        note: `${payment.provider} payment verified`,
        created_by: null,
        created_at: nowIso(),
      })
      for (const item of store.order_items.filter((i) => i.order_id === order.id)) {
        const product = store.products.find((p) => p.id === item.product_id)
        if (product) product.sold_count += item.quantity
      }
      notify(order.user_id, 'payment_confirmed', 'Payment confirmed', `We received ${payment.provider} payment for order ${order.order_number}. Our team will review it for approval.`, {
        link: `/account/orders/${order.id}`,
        order_id: order.id,
        dedupe_key: `paid:${payment.id}`,
      })
      logActivity(null, 'payment_verified', 'payment', payment.id, { reference, provider: payment.provider, amount: payment.amount })
      persist()
      return { status: 'paid', orderId: order.id }
    },

    async simulateOutcome(reference, outcome) {
      const payment = store.payments.find((p) => p.reference === reference)
      if (!payment) throw new Error('Payment reference not found.')
      if (outcome === 'success') return this.verify(reference)
      payment.status = 'failed'
      const order = store.orders.find((o) => o.id === payment.order_id)
      if (order) {
        order.payment_status = 'failed'
        store.order_status_history.push({
          id: uid('osh'),
          order_id: order.id,
          status: 'payment_failed',
          note: 'Payment failed at provider',
          created_by: null,
          created_at: nowIso(),
        })
        notify(order.user_id, 'payment_failed', 'Payment failed', `Payment for order ${order.order_number} did not go through. You can try again from your order page.`, {
          link: `/account/orders/${order.id}`,
          order_id: order.id,
        })
      }
      logActivity(null, 'payment_failed', 'payment', payment.id, { reference })
      persist()
      return { status: 'failed' }
    },

    async listMine() {
      const user = requireUser()
      return store.payments
        .filter((p) => p.user_id === user.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map((p) => ({ ...p, order: orderView(store.orders.find((o) => o.id === p.order_id)) }))
    },

    async listAdmin({ status = 'all', search = '' } = {}) {
      requireRole('admin')
      let rows = [...store.payments]
      if (status !== 'all') rows = rows.filter((p) => p.status === status)
      if (search) {
        const q = search.toLowerCase()
        rows = rows.filter((p) => `${p.reference} ${p.provider}`.toLowerCase().includes(q))
      }
      return rows
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map((p) => {
          const order = store.orders.find((o) => o.id === p.order_id)
          return { ...p, order_number: order?.order_number, customer_name: order?.customer_name }
        })
    },
  },

  batches: {
    async list({ status = 'all', search = '' } = {}) {
      requireRole('admin')
      let rows = [...store.batches]
      if (status !== 'all') rows = rows.filter((b) => b.status === status)
      if (search) {
        const q = search.toLowerCase()
        rows = rows.filter((b) => `${b.batch_number} ${b.name} ${b.destination}`.toLowerCase().includes(q))
      }
      return rows
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map(batchView)
    },

    async get(id) {
      requireRole('admin')
      return batchView(store.batches.find((b) => b.id === id))
    },

    async create(payload) {
      const admin = requireRole('admin')
      store.meta.batchSeq += 1
      const batch = {
        id: uid('bat'),
        batch_number: `BATCH-${String(store.meta.batchSeq).padStart(3, '0')}`,
        name: payload.name,
        status: 'preparing',
        shipping_date: payload.shippingDate,
        expected_arrival_date: payload.expectedArrivalDate,
        actual_arrival_date: null,
        origin: payload.origin,
        destination: payload.destination,
        collection_location: payload.collectionLocation,
        collection_instructions: payload.collectionInstructions || '',
        max_capacity: Number(payload.maxCapacity),
        notes: payload.notes || '',
        shipped_at: null,
        ready_for_pickup_at: null,
        completed_at: null,
        created_by: admin.id,
        created_at: nowIso(),
      }
      store.batches.unshift(batch)
      store.batch_history.push({
        id: uid('bh'),
        batch_id: batch.id,
        status: 'preparing',
        note: 'Batch created',
        created_by: admin.id,
        created_at: nowIso(),
      })
      logActivity(admin, 'batch_created', 'batch', batch.id, { batch_number: batch.batch_number })
      persist()
      return batchView(batch)
    },

    async update(id, patch) {
      const admin = requireRole('admin')
      const batch = store.batches.find((b) => b.id === id)
      if (!batch) throw new Error('Batch not found.')
      if (['shipped', 'arrived', 'ready_for_pickup', 'completed'].includes(batch.status))
        throw new Error('A shipped batch can no longer be edited.')
      Object.assign(batch, {
        name: patch.name ?? batch.name,
        shipping_date: patch.shippingDate ?? batch.shipping_date,
        expected_arrival_date: patch.expectedArrivalDate ?? batch.expected_arrival_date,
        origin: patch.origin ?? batch.origin,
        destination: patch.destination ?? batch.destination,
        collection_location: patch.collectionLocation ?? batch.collection_location,
        collection_instructions: patch.collectionInstructions ?? batch.collection_instructions,
        max_capacity: patch.maxCapacity ? Number(patch.maxCapacity) : batch.max_capacity,
        notes: patch.notes ?? batch.notes,
      })
      logActivity(admin, 'batch_updated', 'batch', id)
      persist()
      return batchView(batch)
    },

    async eligibleItems({ search = '' } = {}) {
      requireRole('admin')
      const rows = store.order_items
        .filter((item) => item.approval_status === 'approved')
        .map((item) => {
          const order = store.orders.find((o) => o.id === item.order_id)
          const assigned = store.batch_items
            .filter((bi) => bi.order_item_id === item.id)
            .reduce((sum, bi) => sum + bi.quantity, 0)
          return {
            id: item.id,
            order_id: order?.id,
            order_number: order?.order_number,
            customer_id: order?.user_id,
            customer_name: order?.customer_name,
            customer_phone: order?.customer_phone,
            product_id: item.product_id,
            product_name: item.product_name,
            product_image: item.product_image,
            unit_price: item.unit_price,
            purchased_quantity: item.quantity,
            assigned_quantity: assigned,
            remaining_quantity: Math.max(item.quantity - assigned, 0),
          }
        })
        .filter((row) => row.remaining_quantity > 0)
      const q = search.toLowerCase()
      return q
        ? rows.filter((row) =>
            `${row.order_number} ${row.customer_name} ${row.product_name}`.toLowerCase().includes(q),
          )
        : rows
    },

    async assign(batchId, items) {
      const admin = requireRole('admin')
      const batch = store.batches.find((b) => b.id === batchId)
      if (!batch) throw new Error('Batch not found.')
      if (!['preparing', 'ready_for_shipment'].includes(batch.status))
        throw new Error('Products can only be assigned to a batch that has not shipped.')
      if (!items.length) throw new Error('Select at least one product to assign.')

      const currentAssigned = store.batch_items
        .filter((bi) => bi.batch_id === batchId)
        .reduce((sum, bi) => sum + bi.quantity, 0)
      const incoming = items.reduce((sum, item) => sum + Number(item.quantity), 0)
      if (currentAssigned + incoming > batch.max_capacity)
        throw new Error(`This batch has ${batch.max_capacity - currentAssigned} units of remaining capacity.`)

      for (const row of items) {
        const quantity = Number(row.quantity)
        if (!Number.isInteger(quantity) || quantity <= 0) throw new Error('Quantities must be positive whole numbers.')
        const orderItem = store.order_items.find((oi) => oi.id === row.order_item_id)
        if (!orderItem) throw new Error('Order item not found.')
        if (orderItem.approval_status !== 'approved')
          throw new Error(`${orderItem.product_name} is not approved for shipping.`)
        const alreadyAssigned = store.batch_items
          .filter((bi) => bi.order_item_id === orderItem.id)
          .reduce((sum, bi) => sum + bi.quantity, 0)
        if (alreadyAssigned + quantity > orderItem.quantity)
          throw new Error(`Cannot assign ${quantity} of ${orderItem.product_name}: only ${orderItem.quantity - alreadyAssigned} units remain unassigned.`)
        const duplicate = store.batch_items.find(
          (bi) => bi.batch_id === batchId && bi.order_item_id === orderItem.id,
        )
        if (duplicate) {
          duplicate.quantity += quantity
        } else {
          store.batch_items.push({
            id: uid('bi'),
            batch_id: batchId,
            order_item_id: orderItem.id,
            quantity,
            assigned_at: nowIso(),
            created_at: nowIso(),
          })
        }
        const order = store.orders.find((o) => o.id === orderItem.order_id)
        if (order) {
          notify(order.user_id, 'batch_assigned', 'Assigned to a shipping batch', `${quantity} × ${orderItem.product_name} from order ${order.order_number} has been assigned to ${batch.batch_number}.`, {
            link: `/account/purchases`,
            order_id: order.id,
            batch_id: batchId,
            dedupe_key: `assigned:${batchId}:${orderItem.id}`,
          })
        }
      }
      if (batch.status === 'ready_for_shipment') batch.status = 'preparing'
      store.batch_history.push({
        id: uid('bh'),
        batch_id: batchId,
        status: batch.status,
        note: `${incoming} unit(s) assigned`,
        created_by: admin.id,
        created_at: nowIso(),
      })
      logActivity(admin, 'batch_items_assigned', 'batch', batchId, { quantity: incoming })
      persist()
      return batchView(batch)
    },

    async removeItem(batchItemId) {
      const admin = requireRole('admin')
      const batchItem = store.batch_items.find((bi) => bi.id === batchItemId)
      if (!batchItem) throw new Error('Batch assignment not found.')
      const batch = store.batches.find((b) => b.id === batchItem.batch_id)
      if (!batch || !['preparing', 'ready_for_shipment'].includes(batch.status))
        throw new Error('Assignments cannot be removed after a batch has shipped.')
      if (store.collection_records.some((r) => r.batch_item_id === batchItemId))
        throw new Error('Collected units cannot be removed from a batch.')
      store.batch_items = store.batch_items.filter((bi) => bi.id !== batchItemId)
      store.batch_history.push({
        id: uid('bh'),
        batch_id: batch.id,
        status: batch.status,
        note: `${batchItem.quantity} unit(s) removed from the batch`,
        created_by: admin.id,
        created_at: nowIso(),
      })
      logActivity(admin, 'batch_item_removed', 'batch', batch.id, { quantity: batchItem.quantity })
      persist()
      return batchView(batch)
    },

    async setStatus(id, action) {
      const admin = requireRole('admin')
      const batch = store.batches.find((b) => b.id === id)
      if (!batch) throw new Error('Batch not found.')
      const items = store.batch_items.filter((bi) => bi.batch_id === id)
      const transitions = {
        ready: { from: ['preparing'], to: 'ready_for_shipment', note: 'Marked ready for shipment' },
        ship: { from: ['preparing', 'ready_for_shipment'], to: 'shipped', note: 'Batch shipped' },
        arrive: { from: ['shipped'], to: 'arrived', note: 'Batch arrived at destination' },
        pickup: { from: ['arrived'], to: 'ready_for_pickup', note: 'Products ready for pickup' },
        complete: { from: ['ready_for_pickup'], to: 'completed', note: 'Batch completed' },
      }
      const transition = transitions[action]
      if (!transition) throw new Error('Unknown batch action.')
      if (!transition.from.includes(batch.status))
        throw new Error(`This batch cannot move from ${batch.status.replace(/_/g, ' ')} to ${transition.to.replace(/_/g, ' ')}.`)
      if (action !== 'complete' && !items.length) throw new Error('Add products to this batch before changing its status.')

      if (action === 'complete') {
        const outstanding = items.some(
          (bi) =>
            store.collection_records
              .filter((r) => r.batch_item_id === bi.id)
              .reduce((sum, r) => sum + r.quantity, 0) < bi.quantity,
        )
        if (outstanding) throw new Error('All assigned units must be collected before the batch can be completed.')
      }

      batch.status = transition.to
      if (action === 'ship') batch.shipped_at = nowIso()
      if (action === 'arrive') batch.actual_arrival_date = nowIso()
      if (action === 'pickup') batch.ready_for_pickup_at = nowIso()
      if (action === 'complete') batch.completed_at = nowIso()

      store.batch_history.push({
        id: uid('bh'),
        batch_id: id,
        status: transition.to,
        note: transition.note,
        created_by: admin.id,
        created_at: nowIso(),
      })

      const orderIds = [...new Set(items.map((bi) => store.order_items.find((oi) => oi.id === bi.order_item_id)?.order_id).filter(Boolean))]
      for (const orderId of orderIds) {
        const order = store.orders.find((o) => o.id === orderId)
        if (!order) continue
        const orderItems = items
          .filter((bi) => store.order_items.find((oi) => oi.id === bi.order_item_id)?.order_id === orderId)
          .map((bi) => {
            const oi = store.order_items.find((x) => x.id === bi.order_item_id)
            return `${bi.quantity} × ${oi?.product_name ?? 'product'}`
          })
          .join(', ')
        const messages = {
          ship: {
            type: 'batch_shipped',
            title: 'Your products have shipped',
            body: `Order ${order.order_number}: ${orderItems} left on ${batch.batch_number}. We will notify you when it arrives at ${batch.collection_location}.`,
          },
          arrive: {
            type: 'batch_arrived',
            title: 'Batch arrived',
            body: `Order ${order.order_number}: ${orderItems} arrived at ${batch.collection_location} on ${batch.batch_number}. We will confirm when it is ready for pickup.`,
          },
          pickup: {
            type: 'ready_for_pickup',
            title: 'Ready for pickup',
            body: `Order ${order.order_number}: ${orderItems} is ready for collection at ${batch.collection_location}. ${batch.collection_instructions || 'Bring your order number and a valid ID.'}`,
          },
        }
        const message = messages[action]
        if (message) {
          notify(order.user_id, message.type, message.title, message.body, {
            link: action === 'pickup' ? '/account/pickup' : '/account/purchases',
            order_id: order.id,
            batch_id: batch.id,
            dedupe_key: `${action}:${batch.id}:${order.id}`,
          })
        }
        if (action === 'ship') order.order_status = 'in_transit'
        if (action === 'pickup') order.order_status = 'ready_for_pickup'
        if (action === 'complete') order.order_status = 'completed'
      }

      logActivity(admin, `batch_${action}`, 'batch', id, { batch_number: batch.batch_number })
      persist()
      return batchView(batch)
    },

    async pickupQueue() {
      requireRole('staff')
      return store.batch_items
        .map(batchItemView)
        .filter((item) => {
          const batch = store.batches.find((b) => b.id === item.batch_id)
          return ['arrived', 'ready_for_pickup'].includes(batch?.status) && item.remaining_quantity > 0
        })
        .map((item) => ({
          ...item,
          batch_number: store.batches.find((b) => b.id === item.batch_id)?.batch_number,
          batch_status: store.batches.find((b) => b.id === item.batch_id)?.status,
          collection_location: store.batches.find((b) => b.id === item.batch_id)?.collection_location,
          ready_for_pickup_at: store.batches.find((b) => b.id === item.batch_id)?.ready_for_pickup_at,
        }))
    },

    async lookupForCollection(query) {
      requireRole('staff')
      const q = String(query ?? '').trim().toLowerCase()
      if (q.length < 2) return []
      return store.batch_items
        .map(batchItemView)
        .filter((item) => {
          const batch = store.batches.find((b) => b.id === item.batch_id)
          if (!['arrived', 'ready_for_pickup'].includes(batch?.status)) return false
          if (item.remaining_quantity <= 0) return false
          return `${item.order_number} ${item.customer_name} ${item.customer_phone} ${item.product_name}`
            .toLowerCase()
            .includes(q)
        })
        .map((item) => {
          const batch = store.batches.find((b) => b.id === item.batch_id)
          return {
            ...item,
            batch_number: batch?.batch_number,
            batch_status: batch?.status,
            collection_location: batch?.collection_location,
            collection_instructions: batch?.collection_instructions,
          }
        })
    },
  },

  collections: {
    async list({ search = '' } = {}) {
      requireRole('staff')
      const q = search.toLowerCase()
      return store.collection_records
        .map((record) => {
          const batchItem = store.batch_items.find((bi) => bi.id === record.batch_item_id)
          const item = batchItem ? batchItemView(batchItem) : null
          const batch = store.batches.find((b) => b.id === record.batch_id)
          return {
            ...record,
            batch_number: batch?.batch_number,
            order_number: item?.order_number,
            order_id: item?.order_id ?? null,
            customer_name: item?.customer_name,
            product_name: item?.product_name,
          }
        })
        .filter((record) =>
          q ? `${record.order_number} ${record.customer_name} ${record.product_name} ${record.collected_by}`.toLowerCase().includes(q) : true,
        )
        .sort((a, b) => new Date(b.collected_at) - new Date(a.collected_at))
    },

    async record({ batchItemId, quantity, collectedBy, idType, idNumber, authorisedBy, notes }) {
      const staff = requireRole('staff')
      const batchItem = store.batch_items.find((bi) => bi.id === batchItemId)
      if (!batchItem) throw new Error('Batch assignment not found.')
      const batch = store.batches.find((b) => b.id === batchItem.batch_id)
      if (!batch || !['arrived', 'ready_for_pickup'].includes(batch.status))
        throw new Error('This product is not available for collection yet.')
      const collected = store.collection_records
        .filter((r) => r.batch_item_id === batchItemId)
        .reduce((sum, r) => sum + r.quantity, 0)
      const remaining = batchItem.quantity - collected
      const qty = Number(quantity)
      if (qty < 1) throw new Error('Enter a quantity of at least 1.')
      if (qty > remaining) throw new Error(`Only ${remaining} unit(s) remain to be collected.`)

      const record = {
        id: uid('col'),
        collection_reference: `COL-${Date.now().toString(36).toUpperCase()}`,
        batch_item_id: batchItemId,
        batch_id: batch.id,
        order_item_id: batchItem.order_item_id,
        quantity: qty,
        collected_by: collectedBy,
        id_type: idType || null,
        id_number: idNumber || null,
        authorised_by: authorisedBy,
        collected_by_staff: staff.id,
        notes: notes || null,
        collected_at: nowIso(),
        created_at: nowIso(),
      }
      store.collection_records.unshift(record)

      const item = batchItemView(batchItem)
      notify(item.customer_id, 'collected', 'Collection recorded', `${qty} × ${item.product_name} from order ${item.order_number} was collected. Collection reference ${record.collection_reference}.`, {
        link: '/account/purchases',
        order_id: item.order_id,
        batch_id: batch.id,
        dedupe_key: `collected:${record.id}`,
      })
      logActivity(staff, 'collection_recorded', 'collection', record.id, { quantity: qty, batch: batch.batch_number })
      persist()
      return { ...record, batch_number: batch.batch_number, order_number: item.order_number, product_name: item.product_name }
    },

    async myCollections() {
      const user = requireUser()
      const orders = store.orders.filter((o) => o.user_id === user.id)
      const orderIds = orders.map((o) => o.id)
      return store.collection_records
        .filter((record) => {
          const oi = store.order_items.find((i) => i.id === record.order_item_id)
          return oi && orderIds.includes(oi.order_id)
        })
        .map((record) => {
          const batch = store.batches.find((b) => b.id === record.batch_id)
          const oi = store.order_items.find((i) => i.id === record.order_item_id)
          const order = store.orders.find((o) => o.id === oi?.order_id)
          return {
            ...record,
            batch_number: batch?.batch_number,
            product_name: oi?.product_name,
            order_number: order?.order_number,
          }
        })
        .sort((a, b) => new Date(b.collected_at) - new Date(a.collected_at))
    },
  },

  notifications: {
    async listMine() {
      const user = requireUser()
      return store.notifications
        .filter((n) => n.user_id === user.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    },

    async unreadCount() {
      const user = currentUser()
      if (!user) return 0
      return store.notifications.filter((n) => n.user_id === user.id && !n.is_read).length
    },

    async markRead(id) {
      const user = requireUser()
      const notification = store.notifications.find((n) => n.id === id && n.user_id === user.id)
      if (notification) notification.is_read = true
      persist()
      return { updated: true }
    },

    async markAllRead() {
      const user = requireUser()
      store.notifications.forEach((n) => {
        if (n.user_id === user.id) n.is_read = true
      })
      persist()
      return { updated: true }
    },

    async listAdmin() {
      requireRole('admin')
      return store.notifications
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map((n) => {
          const user = store.users.find((u) => u.id === n.user_id)
          return { ...n, customer_name: user?.full_name, customer_email: user?.email }
        })
    },
  },

  admin: {
    async dashboard(range = { from: null, to: null }) {
      requireRole('admin')
      const from = range.from ? new Date(range.from) : null
      const to = range.to ? new Date(range.to) : null
      const inRange = (date) => {
        if (!date) return false
        const value = new Date(date)
        if (from && value < from) return false
        if (to && value > to) return false
        return true
      }

      const ordersInRange = store.orders.filter((o) => inRange(o.created_at))
      const paidInRange = store.payments.filter((p) => p.status === 'paid' && inRange(p.paid_at))
      const approvedOrders = ordersInRange.filter((o) => o.approval_status === 'approved')
      const batches = store.batches
      const activeProducts = store.products.filter((p) => p.is_active)

      const metrics = {
        customers: store.users.filter((u) => rolesFor(u.id).includes('customer')).length,
        newCustomers: store.users.filter((u) => rolesFor(u.id).includes('customer') && inRange(u.created_at)).length,
        activeCustomers: new Set(
          store.orders.filter((o) => inRange(o.created_at)).map((o) => o.user_id),
        ).size,
        orders: ordersInRange.length,
        pendingOrders: ordersInRange.filter((o) => o.approval_status === 'pending').length,
        approvedOrders: approvedOrders.length,
        rejectedOrders: ordersInRange.filter((o) => o.approval_status === 'rejected').length,
        totalSales: paidInRange.reduce((sum, p) => sum + Number(p.amount), 0),
        verifiedRevenue: paidInRange.reduce((sum, p) => sum + Number(p.amount), 0),
        pendingPayments: store.payments.filter((p) => p.status === 'pending').length,
        successfulPayments: paidInRange.length,
        failedPayments: store.payments.filter((p) => p.status === 'failed' && inRange(p.created_at)).length,
        products: activeProducts.length,
        lowStock: activeProducts.filter((p) => p.stock_quantity > 0 && p.stock_quantity <= (p.low_stock_threshold ?? 5)).length,
        outOfStock: activeProducts.filter((p) => p.stock_quantity <= 0).length,
        batches: batches.length,
        preparingBatches: batches.filter((b) => ['preparing', 'ready_for_shipment'].includes(b.status)).length,
        shippedBatches: batches.filter((b) => b.status === 'shipped').length,
        inTransitBatches: batches.filter((b) => b.status === 'shipped').length,
        arrivedBatches: batches.filter((b) => b.status === 'arrived').length,
        readyBatches: batches.filter((b) => b.status === 'ready_for_pickup').length,
        completedBatches: batches.filter((b) => b.status === 'completed').length,
        awaitingCollection: store.batch_items.reduce((sum, bi) => {
          const batch = store.batches.find((b) => b.id === bi.batch_id)
          if (!['arrived', 'ready_for_pickup'].includes(batch?.status)) return sum
          const collected = store.collection_records
            .filter((r) => r.batch_item_id === bi.id)
            .reduce((s, r) => s + r.quantity, 0)
          return sum + Math.max(bi.quantity - collected, 0)
        }, 0),
        collected: store.collection_records.reduce((sum, r) => sum + r.quantity, 0),
      }

      const days = []
      const start = from ? new Date(from) : new Date(Date.now() - 29 * 86400000)
      const end = to ? new Date(to) : new Date()
      const cursor = new Date(start)
      cursor.setHours(0, 0, 0, 0)
      while (cursor <= end && days.length < 120) {
        const key = cursor.toISOString().slice(0, 10)
        days.push(key)
        cursor.setDate(cursor.getDate() + 1)
      }
      const dayKey = (value) => new Date(value).toISOString().slice(0, 10)

      const salesSeries = days.map((date) => {
        const payments = store.payments.filter((p) => p.status === 'paid' && p.paid_at && dayKey(p.paid_at) === date)
        return {
          date,
          revenue: payments.reduce((sum, p) => sum + Number(p.amount), 0),
          orders: store.orders.filter((o) => dayKey(o.created_at) === date).length,
        }
      })

      const registrationSeries = days.map((date) => ({
        date,
        count: store.users.filter((u) => rolesFor(u.id).includes('customer') && dayKey(u.created_at) === date).length,
      }))

      const productStats = new Map()
      for (const order of store.orders.filter((o) => o.payment_status === 'paid' && inRange(o.created_at))) {
        for (const item of store.order_items.filter((oi) => oi.order_id === order.id)) {
          const current = productStats.get(item.product_id) ?? { name: item.product_name, units: 0, revenue: 0 }
          current.units += item.quantity
          current.revenue += item.line_total
          productStats.set(item.product_id, current)
        }
      }
      const topProducts = [...productStats.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 6)

      const categoryPerformance = store.categories.map((category) => {
        const products = store.products.filter((p) => p.category_id === category.id).map((p) => p.id)
        let revenue = 0
        let units = 0
        for (const stat of productStats.entries()) {
          if (products.includes(stat[0])) {
            revenue += stat[1].revenue
            units += stat[1].units
          }
        }
        return { name: category.name, revenue, units }
      })

      const providerMap = new Map()
      for (const payment of paidInRange) {
        const current = providerMap.get(payment.provider) ?? { provider: payment.provider, amount: 0, count: 0 }
        current.amount += Number(payment.amount)
        current.count += 1
        providerMap.set(payment.provider, current)
      }

      const collectionSeries = days.map((date) => ({
        date,
        count: store.collection_records.filter((r) => dayKey(r.collected_at) === date).reduce((sum, r) => sum + r.quantity, 0),
      }))

      return {
        metrics,
        salesSeries,
        registrationSeries,
        topProducts,
        categoryPerformance,
        providerBreakdown: [...providerMap.values()],
        inventoryStatus: [
          { name: 'In stock', value: activeProducts.filter((p) => p.stock_quantity > (p.low_stock_threshold ?? 5)).length },
          { name: 'Low stock', value: activeProducts.filter((p) => p.stock_quantity > 0 && p.stock_quantity <= (p.low_stock_threshold ?? 5)).length },
          { name: 'Out of stock', value: activeProducts.filter((p) => p.stock_quantity <= 0).length },
        ],
        batchPerformance: Object.entries(
          store.batches.reduce((acc, batch) => {
            acc[batch.status] = (acc[batch.status] ?? 0) + 1
            return acc
          }, {}),
        ).map(([status, count]) => ({ status, count })),
        collectionSeries,
        recentOrders: [...store.orders]
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          .slice(0, 6)
          .map(orderView),
      }
    },

    async customers({ search = '' } = {}) {
      requireRole('admin')
      const q = search.toLowerCase()
      const customers = store.users.filter((u) => rolesFor(u.id).includes('customer'))
      return customers
        .filter((u) => (q ? `${u.full_name} ${u.email} ${u.phone}`.toLowerCase().includes(q) : true))
        .map((u) => {
          const orders = store.orders.filter((o) => o.user_id === u.id)
          const paid = store.payments.filter((p) => p.user_id === u.id && p.status === 'paid')
          return {
            id: u.id,
            full_name: u.full_name,
            email: u.email,
            phone: u.phone,
            created_at: u.created_at,
            email_verified: u.email_verified,
            roles: rolesFor(u.id),
            order_count: orders.length,
            total_spent: paid.reduce((sum, p) => sum + Number(p.amount), 0),
            last_order_at: orders[0]?.created_at ?? null,
          }
        })
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    },

    async customer(id) {
      requireRole('admin')
      const user = store.users.find((u) => u.id === id)
      if (!user) return null
      return {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        address: user.address ?? '',
        city: user.city ?? '',
        state: user.state ?? '',
        created_at: user.created_at,
        roles: rolesFor(user.id),
        orders: store.orders.filter((o) => o.user_id === id).map(orderView),
        payments: store.payments.filter((p) => p.user_id === id),
      }
    },

    async setRole(userId, role) {
      const admin = requireRole('admin')
      if (!['customer', 'admin', 'collection_officer'].includes(role)) throw new Error('Unknown role.')
      if (userId === admin.id && role !== 'admin') throw new Error('You cannot remove your own administrator access.')
      store.roles = store.roles.filter((r) => r.user_id !== userId)
      store.roles.push({ id: uid('role'), user_id: userId, role })
      logActivity(admin, 'role_changed', 'user', userId, { role })
      persist()
      return { updated: true }
    },

    async loginActivity({ search = '' } = {}) {
      requireRole('admin')
      const q = search.toLowerCase()
      return store.login_activities
        .filter((row) => (q ? `${row.email} ${row.status}`.toLowerCase().includes(q) : true))
        .slice(0, 200)
    },

    async inventory({ search = '', filter = 'all' } = {}) {
      requireRole('admin')
      const q = search.toLowerCase()
      return store.products
        .map((p) => productView(p))
        .filter((p) => (q ? `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(q) : true))
        .filter((p) => {
          if (filter === 'low') return p.stock_quantity > 0 && p.stock_quantity <= (p.low_stock_threshold ?? 5)
          if (filter === 'out') return p.stock_quantity <= 0
          if (filter === 'in') return p.stock_quantity > (p.low_stock_threshold ?? 5)
          return true
        })
        .sort((a, b) => a.stock_quantity - b.stock_quantity)
    },

    async adjustStock({ productId, quantity, reason }) {
      const admin = requireRole('admin')
      const product = store.products.find((p) => p.id === productId)
      if (!product) throw new Error('Product not found.')
      const change = Number(quantity)
      if (!Number.isInteger(change) || change === 0) throw new Error('Enter a non-zero whole number.')
      if (product.stock_quantity + change < 0) throw new Error('Stock cannot go below zero.')
      product.stock_quantity += change
      store.inventory_movements.unshift({
        id: uid('mov'),
        product_id: productId,
        change,
        reason: reason || 'manual_adjustment',
        reference: null,
        created_by: admin.id,
        created_at: nowIso(),
      })
      logActivity(admin, 'inventory_adjusted', 'product', productId, { change, reason })
      persist()
      return productView(product)
    },

    async stockMovements(productId) {
      requireRole('admin')
      return store.inventory_movements
        .filter((m) => !productId || m.product_id === productId)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 200)
        .map((m) => ({
          ...m,
          product_name: store.products.find((p) => p.id === m.product_id)?.name,
        }))
    },

    async products({ search = '', status = 'all', page = 1, pageSize = 20 } = {}) {
      requireRole('admin')
      const q = search.toLowerCase()
      let rows = store.products.map((p) => productView(p))
      if (q) rows = rows.filter((p) => `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(q))
      if (status === 'active') rows = rows.filter((p) => p.is_active)
      if (status === 'inactive') rows = rows.filter((p) => !p.is_active)
      if (status === 'low') rows = rows.filter((p) => p.stock_quantity > 0 && p.stock_quantity <= (p.low_stock_threshold ?? 5))
      if (status === 'out') rows = rows.filter((p) => p.stock_quantity <= 0)
      rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      const total = rows.length
      const start = (Number(page) - 1) * Number(pageSize)
      return { items: rows.slice(start, start + Number(pageSize)), total, page: Number(page), pageSize: Number(pageSize) }
    },

    async uploadImage(file) {
      requireRole('admin')
      const prepared = await prepareImageFile(file)
      const dataUrl = await blobToDataUrl(prepared.blob)
      if (dataUrl.length > 1_500_000) {
        throw new Error('That photo is too large to keep in the local browser store. Use a smaller image.')
      }
      return { url: dataUrl }
    },

    async saveProduct(payload) {
      const admin = requireRole('admin')
      const slugBase = payload.name
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
      if (payload.id) {
        const product = store.products.find((p) => p.id === payload.id)
        if (!product) throw new Error('Product not found.')
        Object.assign(product, {
          name: payload.name,
          slug: slugBase,
          category_id: payload.categoryId,
          brand: payload.brand,
          model: payload.model,
          sku: payload.sku,
          price: Number(payload.price),
          compare_at_price: Number(payload.compareAtPrice || 0),
          stock_quantity: Number(payload.stockQuantity),
          low_stock_threshold: Number(payload.lowStockThreshold ?? 5),
          warranty: payload.warranty,
          short_description: payload.shortDescription,
          description: payload.description,
          is_active: payload.isActive,
          is_featured: payload.isFeatured,
          specs: payload.specs ?? product.specs,
          images: payload.images ?? product.images,
        })
        logActivity(admin, 'product_updated', 'product', product.id, { name: product.name })
        persist()
        return productView(product)
      }
      const product = {
        id: uid('prod'),
        category_id: payload.categoryId,
        name: payload.name,
        slug: slugBase,
        brand: payload.brand,
        model: payload.model,
        sku: payload.sku,
        short_description: payload.shortDescription,
        description: payload.description,
        price: Number(payload.price),
        compare_at_price: Number(payload.compareAtPrice || 0),
        stock_quantity: Number(payload.stockQuantity),
        low_stock_threshold: Number(payload.lowStockThreshold ?? 5),
        warranty: payload.warranty,
        is_active: payload.isActive ?? true,
        is_featured: payload.isFeatured ?? false,
        sold_count: 0,
        specs: payload.specs ?? [],
        images: payload.images ?? [],
        created_at: nowIso(),
      }
      store.products.unshift(product)
      store.inventory_movements.unshift({
        id: uid('mov'),
        product_id: product.id,
        change: product.stock_quantity,
        reason: 'initial_stock',
        reference: null,
        created_by: admin.id,
        created_at: nowIso(),
      })
      logActivity(admin, 'product_created', 'product', product.id, { name: product.name })
      persist()
      return productView(product)
    },

    async getProductById(id) {
      requireRole('admin')
      const product = store.products.find((p) => p.id === id)
      return product ? productView(product) : null
    },

    async archiveProduct(id) {
      const admin = requireRole('admin')
      const product = store.products.find((p) => p.id === id)
      if (!product) throw new Error('Product not found.')
      product.is_active = !product.is_active
      logActivity(admin, product.is_active ? 'product_restored' : 'product_archived', 'product', id)
      persist()
      return productView(product)
    },

    async deleteProduct(id) {
      const admin = requireRole('admin')
      const used = store.order_items.some((oi) => oi.product_id === id)
      if (used) throw new Error('This product appears in existing orders. Archive it instead of deleting.')
      store.products = store.products.filter((p) => p.id !== id)
      logActivity(admin, 'product_deleted', 'product', id)
      persist()
      return { deleted: true }
    },

    async categories() {
      requireRole('admin')
      return store.categories
        .map((c) => ({
          ...c,
          product_count: store.products.filter((p) => p.category_id === c.id).length,
        }))
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    },

    async saveCategory(payload) {
      const admin = requireRole('admin')
      const slug = payload.name.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-')
      if (payload.id) {
        const category = store.categories.find((c) => c.id === payload.id)
        if (!category) throw new Error('Category not found.')
        Object.assign(category, {
          name: payload.name,
          slug,
          description: payload.description,
          parent_id: payload.parentId || null,
          image_url: payload.imageUrl,
          sort_order: Number(payload.sortOrder ?? 0),
          is_active: payload.isActive ?? true,
        })
        logActivity(admin, 'category_updated', 'category', category.id)
        persist()
        return category
      }
      const category = {
        id: uid('cat'),
        name: payload.name,
        slug,
        description: payload.description,
        parent_id: payload.parentId || null,
        image_url: payload.imageUrl,
        sort_order: Number(payload.sortOrder ?? 0),
        is_active: payload.isActive ?? true,
        created_at: nowIso(),
      }
      store.categories.push(category)
      logActivity(admin, 'category_created', 'category', category.id)
      persist()
      return category
    },

    async deleteCategory(id) {
      const admin = requireRole('admin')
      if (store.products.some((p) => p.category_id === id))
        throw new Error('Move or archive products in this category before deleting it.')
      store.categories = store.categories.filter((c) => c.id !== id)
      logActivity(admin, 'category_deleted', 'category', id)
      persist()
      return { deleted: true }
    },

    async services() {
      requireRole('admin')
      return [...store.services].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    },

    async saveService(payload) {
      const admin = requireRole('admin')
      if (payload.id) {
        const service = store.services.find((s) => s.id === payload.id)
        if (!service) throw new Error('Service not found.')
        Object.assign(service, {
          title: payload.title,
          summary: payload.summary,
          description: payload.description,
          price_from: Number(payload.priceFrom ?? 0),
          is_active: payload.isActive ?? true,
        })
        logActivity(admin, 'service_updated', 'service', service.id)
        persist()
        return service
      }
      const service = {
        id: uid('svc'),
        title: payload.title,
        summary: payload.summary,
        description: payload.description,
        price_from: Number(payload.priceFrom ?? 0),
        is_active: payload.isActive ?? true,
        sort_order: store.services.length + 1,
      }
      store.services.push(service)
      logActivity(admin, 'service_created', 'service', service.id)
      persist()
      return service
    },

    async deleteService(id) {
      const admin = requireRole('admin')
      store.services = store.services.filter((s) => s.id !== id)
      logActivity(admin, 'service_deleted', 'service', id)
      persist()
      return { deleted: true }
    },

    async settings() {
      requireRole('admin')
      return JSON.parse(JSON.stringify(store.settings))
    },

    async saveSettings(patch) {
      const admin = requireRole('admin')
      store.settings = { ...store.settings, ...patch }
      logActivity(admin, 'settings_updated', 'settings', 'general')
      persist()
      return store.settings
    },

    async activity({ search = '', page = 1, pageSize = 30 } = {}) {
      requireRole('admin')
      const q = search.toLowerCase()
      const rows = store.activity_logs.filter((row) =>
        q ? `${row.user_name} ${row.action} ${row.entity_type}`.toLowerCase().includes(q) : true,
      )
      const start = (Number(page) - 1) * Number(pageSize)
      return {
        items: rows.slice(start, start + Number(pageSize)),
        total: rows.length,
        page: Number(page),
        pageSize: Number(pageSize),
      }
    },

    async report(type, range = {}) {
      requireRole('admin')
      const from = range.from ? new Date(range.from) : null
      const to = range.to ? new Date(range.to) : null
      const within = (date) => {
        if (!date) return false
        const value = new Date(date)
        if (from && value < from) return false
        if (to && value > to) return false
        return true
      }
      const orders = store.orders.filter((o) => within(o.created_at))
      switch (type) {
        case 'sales':
        case 'revenue':
          return store.payments
            .filter((p) => p.status === 'paid' && within(p.paid_at))
            .map((p) => {
              const order = store.orders.find((o) => o.id === p.order_id)
              return {
                reference: p.reference,
                order_number: order?.order_number,
                customer: order?.customer_name,
                provider: p.provider,
                amount: p.amount,
                status: p.status,
                date: p.paid_at,
              }
            })
        case 'orders':
          return orders.map((o) => ({
            order_number: o.order_number,
            customer: o.customer_name,
            phone: o.customer_phone,
            total: o.total,
            payment_status: o.payment_status,
            approval_status: o.approval_status,
            date: o.created_at,
          }))
        case 'customers':
          return store.users
            .filter((u) => rolesFor(u.id).includes('customer'))
            .map((u) => ({
              name: u.full_name,
              email: u.email,
              phone: u.phone,
              registered: u.created_at,
              orders: store.orders.filter((o) => o.user_id === u.id).length,
              spent: store.payments.filter((p) => p.user_id === u.id && p.status === 'paid').reduce((s, p) => s + Number(p.amount), 0),
            }))
        case 'payments':
          return store.payments.map((p) => ({
            reference: p.reference,
            provider: p.provider,
            amount: p.amount,
            status: p.status,
            date: p.created_at,
          }))
        case 'inventory':
          return store.products.map((p) => ({
            sku: p.sku,
            product: p.name,
            brand: p.brand,
            stock: p.stock_quantity,
            threshold: p.low_stock_threshold,
            price: p.price,
            value: p.price * p.stock_quantity,
          }))
        case 'batches':
          return store.batches.map((b) => {
            const view = batchView(b)
            return {
              batch_number: b.batch_number,
              name: b.name,
              status: b.status,
              destination: b.destination,
              assigned: view.assigned_quantity,
              capacity: b.max_capacity,
              customers: view.customer_count,
              shipping_date: b.shipping_date,
              expected_arrival: b.expected_arrival_date,
            }
          })
        case 'pickup':
          return (await this.dashboard(range)).metrics.awaitingCollection !== undefined
            ? store.batch_items
                .map(batchItemView)
                .filter((i) => {
                  const batch = store.batches.find((b) => b.id === i.batch_id)
                  return ['arrived', 'ready_for_pickup'].includes(batch?.status) && i.remaining_quantity > 0
                })
                .map((i) => ({
                  order_number: i.order_number,
                  customer: i.customer_name,
                  phone: i.customer_phone,
                  product: i.product_name,
                  quantity: i.remaining_quantity,
                  batch: store.batches.find((b) => b.id === i.batch_id)?.batch_number,
                  location: store.batches.find((b) => b.id === i.batch_id)?.collection_location,
                }))
            : []
        case 'collections':
          return store.collection_records.map((r) => {
            const item = batchItemView(store.batch_items.find((bi) => bi.id === r.batch_item_id))
            return {
              reference: r.collection_reference,
              order_number: item?.order_number,
              customer: item?.customer_name,
              product: item?.product_name,
              quantity: r.quantity,
              collected_by: r.collected_by,
              authorised_by: r.authorised_by,
              date: r.collected_at,
            }
          })
        default:
          return []
      }
    },

    async resetDemoData() {
      store = freshStore()
      writeSession(null)
      persist()
      return { reset: true }
    },
  },

  realtime: {
    subscribe(_channel, callback) {
      const handler = () => callback()
      window.addEventListener(CHANGE_EVENT, handler)
      window.addEventListener('storage', handler)
      return () => {
        window.removeEventListener(CHANGE_EVENT, handler)
        window.removeEventListener('storage', handler)
      }
    },
  },
}
