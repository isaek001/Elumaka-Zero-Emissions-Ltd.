/**
 * Supabase production backend.
 *
 * Reads use PostgREST with Row Level Security applied to the signed-in user.
 * Every workflow that touches money, stock, shipping batches or collections is
 * executed through a database function or Edge Function so the rules cannot be
 * bypassed from the browser.
 */
import { supabase, SITE_URL, errorMessage } from '../lib/supabase'
import { prepareImageFile } from '../lib/imageUpload'

function fail(error) {
  throw new Error(errorMessage(error))
}

const PRODUCT_SELECT = `
  *,
  category:categories(id,name,slug),
  images:product_images(id,url,alt,sort_order),
  specs:product_specs(label,value,sort_order)
`

function mapProduct(row) {
  if (!row) return null
  const reviews = (row.reviews ?? []).filter((review) => review.status === 'approved')
  const rating =
    reviews.length > 0
      ? Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length) * 10) / 10
      : null
  return {
    ...row,
    category: row.category ?? null,
    category_name: row.category?.name ?? null,
    images: (row.images ?? []).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    specs: (row.specs ?? []).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    rating_average: rating,
    review_count: reviews.length,
    in_stock: (row.stock_quantity ?? 0) > 0,
    low_stock:
      (row.stock_quantity ?? 0) > 0 && (row.stock_quantity ?? 0) <= (row.low_stock_threshold ?? 5),
  }
}

async function currentSession() {
  const { data, error } = await supabase.auth.getSession()
  if (error) fail(error)
  const authUser = data.session?.user
  if (!authUser) return null

  const [{ data: profile, error: profileError }, { data: roleRows, error: roleError }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
    supabase.from('user_roles').select('role').eq('user_id', authUser.id),
  ])
  if (profileError) fail(profileError)
  if (roleError) fail(roleError)

  return {
    user: authUser,
    profile: profile ?? {
      id: authUser.id,
      full_name: authUser.user_metadata?.full_name ?? '',
      email: authUser.email,
      phone: authUser.user_metadata?.phone ?? '',
    },
    roles: (roleRows ?? []).map((row) => row.role),
  }
}

function mapOrder(row) {
  if (!row) return null
  const items = (row.items ?? []).map((item) => {
    const batchItems = item.batch_items ?? []
    const assigned = batchItems.reduce((sum, bi) => sum + (bi.quantity ?? 0), 0)
    const collected = batchItems.reduce(
      (sum, bi) => sum + (bi.collected_quantity ?? 0),
      0,
    )
    return {
      ...item,
      batch_quantity: assigned,
      collected_quantity: collected,
      batches: batchItems,
    }
  })
  return {
    ...row,
    items,
    payments: (row.payments ?? []).sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at),
    ),
  }
}

export const supabaseBackend = {
  mode: 'supabase',

  auth: {
    async getSession() {
      return currentSession()
    },

    async signIn({ email, password }) {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) fail(error)
      await supabase.rpc('record_login_activity', { p_status: 'success' }).catch(() => {})
      return currentSession()
    },

    async signUp({ fullName, email, phone, password }) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim(), phone: phone.trim() },
          emailRedirectTo: `${SITE_URL}/verify-email`,
        },
      })
      if (error) fail(error)
      if (data.session) return currentSession()
      return { pendingVerification: true, email: email.trim() }
    },

    async signOut() {
      const { error } = await supabase.auth.signOut()
      if (error) fail(error)
    },

    async resetPassword(email) {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${SITE_URL}/reset-password`,
      })
      if (error) fail(error)
      return { sent: true }
    },

    async updatePassword(password) {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) fail(error)
      return { updated: true }
    },

    async updateProfile(patch) {
      const session = await currentSession()
      if (!session) throw new Error('Please sign in to continue.')
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: patch.fullName,
          phone: patch.phone,
          address: patch.address || null,
          city: patch.city || null,
          state: patch.state || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', session.user.id)
      if (error) fail(error)
      return currentSession()
    },

    async resendVerification(email) {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: `${SITE_URL}/verify-email` },
      })
      if (error) fail(error)
      return { sent: true }
    },

    onAuthStateChange(callback) {
      const { data } = supabase.auth.onAuthStateChange(() => {
        currentSession().then(callback)
      })
      return () => data.subscription.unsubscribe()
    },
  },

  catalog: {
    async listCategories() {
      const { data, error } = await supabase
        .from('categories')
        .select('*, products(count)')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
      if (error) fail(error)
      return (data ?? []).map((row) => ({
        ...row,
        product_count: row.products?.[0]?.count ?? 0,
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

      let query = supabase.from('products').select(PRODUCT_SELECT, { count: 'exact' })
      if (!includeInactive) query = query.eq('is_active', true)
      if (ids) query = query.in('id', ids)
      if (category) {
        const { data: cat } = await supabase
          .from('categories')
          .select('id')
          .or(`slug.eq.${category},id.eq.${category}`)
          .maybeSingle()
        if (cat) query = query.eq('category_id', cat.id)
      }
      if (search) {
        const term = search.replace(/[%_]/g, '')
        query = query.or(
          `name.ilike.%${term}%,brand.ilike.%${term}%,model.ilike.%${term}%,sku.ilike.%${term}%,description.ilike.%${term}%,short_description.ilike.%${term}%`,
        )
      }
      if (brands.length) query = query.in('brand', brands)
      if (minPrice !== null && minPrice !== '') query = query.gte('price', Number(minPrice))
      if (maxPrice !== null && maxPrice !== '') query = query.lte('price', Number(maxPrice))
      if (inStock) query = query.gt('stock_quantity', 0)
      if (featured) query = query.eq('is_featured', true)
      if (onOffer) query = query.gt('compare_at_price', 0)

      const sortMap = {
        price_asc: ['price', true],
        price_desc: ['price', false],
        newest: ['created_at', false],
        rating: ['rating_average', false],
        popularity: ['sold_count', false],
      }
      const [column, ascending] = sortMap[newArrivals ? 'newest' : bestSellers ? 'popularity' : sort] ?? sortMap.popularity
      query = query.order(column, { ascending, nullsFirst: false })

      const from = (Number(page) - 1) * Number(pageSize)
      query = query.range(from, from + Number(pageSize) - 1)
      const { data, error, count } = await query
      if (error) fail(error)

      let items = (data ?? []).map(mapProduct)
      if (minRating) items = items.filter((p) => (p.rating_average ?? 0) >= Number(minRating))
      return { items, total: count ?? items.length, page: Number(page), pageSize: Number(pageSize) }
    },

    async getProduct(slugOrId) {
      const isUuid = /^[0-9a-f-]{36}$/i.test(slugOrId)
      const { data, error } = await supabase
        .from('products')
        .select(`${PRODUCT_SELECT}, reviews:product_reviews(rating,status)`)
        .eq(isUuid ? 'id' : 'slug', slugOrId)
        .maybeSingle()
      if (error) fail(error)
      return mapProduct(data)
    },

    async getRelated(product, limit = 4) {
      const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_SELECT)
        .eq('is_active', true)
        .neq('id', product.id)
        .eq('category_id', product.category_id)
        .limit(limit)
      if (error) fail(error)
      return (data ?? []).map(mapProduct)
    },

    async getFilterOptions() {
      const { data, error } = await supabase
        .from('products')
        .select('brand,price')
        .eq('is_active', true)
      if (error) fail(error)
      const prices = (data ?? []).map((row) => Number(row.price))
      return {
        brands: [...new Set((data ?? []).map((row) => row.brand))].sort(),
        minPrice: prices.length ? Math.min(...prices) : 0,
        maxPrice: prices.length ? Math.max(...prices) : 0,
      }
    },

    async listServices() {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('is_active', true)
        .order('sort_order')
      if (error) fail(error)
      return data ?? []
    },

    async getSettings() {
      const { data, error } = await supabase
        .from('site_settings')
        .select('key,value')
      if (error) fail(error)
      return Object.fromEntries((data ?? []).map((row) => [row.key, row.value]))
    },

    async submitContact(payload) {
      const { data, error } = await supabase.functions.invoke('contact-message', {
        body: {
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          subject: payload.subject,
          message: payload.message,
          kind: payload.kind ?? 'contact',
        },
      })
      if (error) {
        let detail = ''
        try {
          const body = await error.context?.json?.()
          detail = body?.error || ''
        } catch {
          // Use the generic Supabase client error when no JSON body is available.
        }
        throw new Error(detail || errorMessage(error))
      }
      if (data?.error) throw new Error(data.error)
      return { received: true, emailed: Boolean(data?.emailed) }
    },

    async searchSuggestions(term, limit = 6) {
      if (!term || term.trim().length < 2) return { products: [], categories: [] }
      const safe = term.replace(/[%_]/g, '')
      const [{ data: products, error: pError }, { data: categories, error: cError }] = await Promise.all([
        supabase
          .from('products')
          .select(PRODUCT_SELECT)
          .eq('is_active', true)
          .or(`name.ilike.%${safe}%,brand.ilike.%${safe}%,model.ilike.%${safe}%`)
          .limit(limit),
        supabase.from('categories').select('*').eq('is_active', true).ilike('name', `%${safe}%`).limit(3),
      ])
      if (pError) fail(pError)
      if (cError) fail(cError)
      return { products: (products ?? []).map(mapProduct), categories: categories ?? [] }
    },
  },

  cart: {
    async get() {
      const session = await currentSession()
      if (!session) throw new Error('Please sign in to continue.')
      let { data: cart } = await supabase
        .from('carts')
        .select('id')
        .eq('user_id', session.user.id)
        .maybeSingle()
      if (!cart) {
        const { data: created, error } = await supabase
          .from('carts')
          .insert({ user_id: session.user.id })
          .select('id')
          .single()
        if (error) fail(error)
        cart = created
      }
      const { data, error } = await supabase
        .from('cart_items')
        .select(`id,quantity,product_id,created_at,product:products(${PRODUCT_SELECT})`)
        .eq('cart_id', cart.id)
        .order('created_at')
      if (error) fail(error)
      const items = (data ?? [])
        .filter((row) => row.product)
        .map((row) => ({
          ...row,
          product: mapProduct(row.product),
          line_total: Number(row.product.price) * row.quantity,
        }))
      return {
        id: cart.id,
        items,
        subtotal: items.reduce((sum, item) => sum + item.line_total, 0),
        item_count: items.reduce((sum, item) => sum + item.quantity, 0),
      }
    },

    async add(productId, quantity = 1) {
      const session = await currentSession()
      if (!session) throw new Error('Please sign in to continue.')
      const { data: product, error: productError } = await supabase
        .from('products')
        .select('id,stock_quantity,is_active')
        .eq('id', productId)
        .single()
      if (productError) fail(productError)
      if (!product.is_active) throw new Error('This product is no longer available.')
      if (product.stock_quantity < quantity) throw new Error('Requested quantity exceeds available stock.')

      const { data: cart } = await supabase
        .from('carts')
        .select('id')
        .eq('user_id', session.user.id)
        .maybeSingle()
      let cartId = cart?.id
      if (!cartId) {
        const { data: created, error } = await supabase
          .from('carts')
          .insert({ user_id: session.user.id })
          .select('id')
          .single()
        if (error) fail(error)
        cartId = created.id
      }
      const { data: existing } = await supabase
        .from('cart_items')
        .select('id,quantity')
        .eq('cart_id', cartId)
        .eq('product_id', productId)
        .maybeSingle()
      if (existing) {
        const next = existing.quantity + quantity
        if (next > product.stock_quantity) throw new Error(`Only ${product.stock_quantity} units are available.`)
        const { error } = await supabase.from('cart_items').update({ quantity: next }).eq('id', existing.id)
        if (error) fail(error)
      } else {
        const { error } = await supabase
          .from('cart_items')
          .insert({ cart_id: cartId, product_id: productId, quantity })
        if (error) fail(error)
      }
      await supabase.rpc('log_activity', {
        p_action: 'cart_item_added',
        p_entity_type: 'product',
        p_entity_id: productId,
        p_details: { quantity },
      }).catch(() => {})
      return this.get()
    },

    async setQuantity(itemId, quantity) {
      const session = await currentSession()
      if (!session) throw new Error('Please sign in to continue.')
      if (quantity <= 0) return this.remove(itemId)
      const { data: item, error } = await supabase
        .from('cart_items')
        .select('id,product_id,quantity')
        .eq('id', itemId)
        .single()
      if (error) fail(error)
      const { data: product } = await supabase
        .from('products')
        .select('stock_quantity')
        .eq('id', item.product_id)
        .single()
      if (product && quantity > product.stock_quantity)
        throw new Error(`Only ${product.stock_quantity} units are available.`)
      const { error: updateError } = await supabase
        .from('cart_items')
        .update({ quantity })
        .eq('id', itemId)
      if (updateError) fail(updateError)
      return this.get()
    },

    async remove(itemId) {
      const { error } = await supabase.from('cart_items').delete().eq('id', itemId)
      if (error) fail(error)
      return this.get()
    },

    async clear() {
      const session = await currentSession()
      if (!session) throw new Error('Please sign in to continue.')
      const { data: cart } = await supabase
        .from('carts')
        .select('id')
        .eq('user_id', session.user.id)
        .maybeSingle()
      if (cart) {
        const { error } = await supabase.from('cart_items').delete().eq('cart_id', cart.id)
        if (error) fail(error)
      }
      return this.get()
    },

    async validateCoupon(code) {
      const { data, error } = await supabase.rpc('validate_coupon', { p_code: code.trim() })
      if (error) fail(error)
      if (!data) throw new Error('This discount code is not valid.')
      return data
    },
  },

  wishlist: {
    async list() {
      const session = await currentSession()
      if (!session) throw new Error('Please sign in to continue.')
      const { data, error } = await supabase
        .from('wishlist_items')
        .select(`id,product_id,created_at,product:products(${PRODUCT_SELECT})`)
        .eq('user_id', session.user.id)
      if (error) fail(error)
      return (data ?? []).filter((row) => row.product).map((row) => mapProduct(row.product))
    },

    async toggle(productId) {
      const session = await currentSession()
      if (!session) throw new Error('Please sign in to continue.')
      const { data: existing } = await supabase
        .from('wishlist_items')
        .select('id')
        .eq('user_id', session.user.id)
        .eq('product_id', productId)
        .maybeSingle()
      if (existing) {
        const { error } = await supabase.from('wishlist_items').delete().eq('id', existing.id)
        if (error) fail(error)
        return { added: false }
      }
      const { error } = await supabase
        .from('wishlist_items')
        .insert({ user_id: session.user.id, product_id: productId })
      if (error) fail(error)
      return { added: true }
    },

    async ids() {
      const session = await currentSession()
      if (!session) return []
      const { data } = await supabase
        .from('wishlist_items')
        .select('product_id')
        .eq('user_id', session.user.id)
      return (data ?? []).map((row) => row.product_id)
    },
  },

  reviews: {
    async listForProduct(productId) {
      const { data, error } = await supabase
        .from('product_reviews')
        .select('*')
        .eq('product_id', productId)
        .eq('status', 'approved')
        .order('created_at', { ascending: false })
      if (error) fail(error)
      return data ?? []
    },

    async canReview(productId) {
      const session = await currentSession()
      if (!session) return { allowed: false, reason: 'Sign in to review this product.' }
      const { data, error } = await supabase.rpc('can_review_product', { p_product_id: productId })
      if (error) fail(error)
      return data ?? { allowed: false, reason: 'Reviews are limited to verified purchasers.' }
    },

    async create({ productId, rating, title, body }) {
      const { error } = await supabase.from('product_reviews').insert({
        product_id: productId,
        rating: Number(rating),
        title: title || null,
        body,
      })
      if (error) fail(error)
      return { created: true }
    },

    async listAll({ status = 'all', search = '' } = {}) {
      let query = supabase
        .from('product_reviews')
        .select('*, product:products(id,name,slug)')
        .order('created_at', { ascending: false })
      if (status !== 'all') query = query.eq('status', status)
      if (search) query = query.or(`user_name.ilike.%${search}%,body.ilike.%${search}%`)
      const { data, error } = await query
      if (error) fail(error)
      return data ?? []
    },

    async moderate(id, status) {
      const { error } = await supabase
        .from('product_reviews')
        .update({ status, moderated_at: new Date().toISOString() })
        .eq('id', id)
      if (error) fail(error)
      return { updated: true }
    },
  },

  orders: {
    async create(payload) {
      const { data, error } = await supabase.rpc('place_order', {
        p_customer: {
          customer_name: payload.customerName,
          customer_email: payload.customerEmail,
          customer_phone: payload.customerPhone,
          fulfilment_method: payload.fulfilmentMethod,
          delivery_address: payload.address || null,
          state: payload.state,
          city: payload.city,
          collection_location: payload.collectionLocation || null,
          delivery_notes: payload.notes || null,
          coupon_code: payload.couponCode || null,
        },
      })
      if (error) fail(error)
      return this.getMine(data)
    },

    async listMine() {
      const session = await currentSession()
      if (!session) throw new Error('Please sign in to continue.')
      const { data, error } = await supabase
        .from('orders')
        .select('*, items:order_items(*, batch_items:shipping_batch_items(*)), payments(*)')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
      if (error) fail(error)
      return (data ?? []).map(mapOrder)
    },

    async getMine(id) {
      const { data, error } = await supabase
        .from('orders')
        .select('*, items:order_items(*, batch_items:shipping_batch_items(*)), payments(*)')
        .eq('id', id)
        .maybeSingle()
      if (error) fail(error)
      return mapOrder(data)
    },

    async getByNumber(orderNumber) {
      const { data, error } = await supabase
        .from('orders')
        .select('*, items:order_items(*, batch_items:shipping_batch_items(*)), payments(*)')
        .eq('order_number', orderNumber)
        .maybeSingle()
      if (error) fail(error)
      return mapOrder(data)
    },

    async cancel(id) {
      const { error } = await supabase.rpc('cancel_order', { p_order_id: id })
      if (error) fail(error)
      return this.getMine(id)
    },

    async statsForCustomer() {
      const orders = await this.listMine()
      const items = orders.flatMap((order) => order.items ?? [])
      const purchases = await this.myPurchases()
      return {
        totalOrders: orders.length,
        pendingOrders: orders.filter((o) => o.approval_status === 'pending' && o.payment_status === 'paid').length,
        approvedOrders: orders.filter((o) => o.approval_status === 'approved').length,
        shippedItems: purchases.filter((p) => ['shipped', 'arrived', 'ready_for_pickup'].includes(p.stage)).length,
        readyForPickup: purchases.filter((p) => p.stage === 'ready_for_pickup').length,
        completedPurchases: purchases.filter((p) => p.stage === 'collected').length,
        unpaidOrders: orders.filter((o) => o.payment_status === 'pending').length,
        itemCount: items.length,
      }
    },

    async myPurchases() {
      const session = await currentSession()
      if (!session) throw new Error('Please sign in to continue.')
      const { data, error } = await supabase
        .from('order_items')
        .select(
          '*, order:orders!inner(id,order_number,user_id,placed_at,created_at,payment_status,approval_status,approved_at), batch_items:shipping_batch_items(*, collections:collection_records(collected_at), batch:shipping_batches(id,batch_number,status,collection_location,collection_instructions,shipped_at,actual_arrival_date,ready_for_pickup_at))',
        )
        .eq('order.user_id', session.user.id)
        .order('created_at', { ascending: false })
      if (error) fail(error)

      return (data ?? []).map((item) => {
        const batches = (item.batch_items ?? [])
          .filter((bi) => bi.batch)
          .map((bi) => ({
            id: bi.batch.id,
            batch_number: bi.batch.batch_number,
            status: bi.batch.status,
            collection_location: bi.batch.collection_location,
            collection_instructions: bi.batch.collection_instructions,
            shipped_at: bi.batch.shipped_at,
            actual_arrival_date: bi.batch.actual_arrival_date,
            ready_for_pickup_at: bi.batch.ready_for_pickup_at,
            quantity: bi.quantity,
            assigned_at: bi.assigned_at,
          }))
          .sort((a, b) => new Date(a.assigned_at) - new Date(b.assigned_at))
        const statuses = batches.map((b) => b.status)
        const collected = (item.batch_items ?? []).reduce(
          (sum, bi) => sum + (bi.collected_quantity ?? 0),
          0,
        )
        const collectedAt =
          (item.batch_items ?? [])
            .flatMap((bi) => bi.collections ?? [])
            .map((record) => record.collected_at)
            .filter(Boolean)
            .sort()
            .pop() ?? null
        let stage = 'placed'
        if (item.approval_status === 'rejected') stage = 'rejected'
        else if (collected >= item.quantity) stage = 'collected'
        else if (statuses.includes('ready_for_pickup')) stage = 'ready_for_pickup'
        else if (statuses.includes('arrived')) stage = 'arrived'
        else if (statuses.includes('shipped')) stage = 'shipped'
        else if (statuses.includes('preparing') || statuses.includes('ready_for_shipment')) stage = 'assigned'
        else if (item.approval_status === 'approved') stage = 'approved'

        return {
          id: item.id,
          order_id: item.order?.id,
          order_number: item.order?.order_number,
          order_date: item.order?.placed_at ?? item.order?.created_at,
          product_id: item.product_id,
          product_name: item.product_name,
          product_image: item.product_image,
          quantity: item.quantity,
          unit_price: item.unit_price,
          line_total: item.line_total,
          approval_status: item.approval_status,
          stage,
          batches,
          timeline: {
            placed: item.order?.placed_at ?? item.order?.created_at,
            approved: item.approval_status === 'approved' ? item.order?.approved_at ?? null : null,
            assigned: batches[0]?.assigned_at ?? null,
            shipped: batches.map((b) => b.shipped_at).filter(Boolean).sort()[0] ?? null,
            arrived: batches.map((b) => b.actual_arrival_date).filter(Boolean).sort()[0] ?? null,
            ready_for_pickup: batches.map((b) => b.ready_for_pickup_at).filter(Boolean).sort()[0] ?? null,
            collected: collectedAt,
          },
          collected_quantity: collected,
          remaining_quantity: Math.max(item.quantity - collected, 0),
        }
      })
    },

    async readyForPickup() {
      const purchases = await this.myPurchases()
      return purchases
        .filter((p) => p.stage === 'ready_for_pickup')
        .map((p) => ({
          ...p,
          batch: p.batches.find((b) => b.status === 'ready_for_pickup') ?? p.batches[0],
        }))
    },

    async listAdmin({ status = 'all', search = '', paymentStatus = 'all', page = 1, pageSize = 20 } = {}) {
      let query = supabase
        .from('orders')
        .select('*, items:order_items(*), payments(*)', { count: 'exact' })
        .order('created_at', { ascending: false })
      if (status !== 'all') query = query.eq('approval_status', status)
      if (paymentStatus !== 'all') query = query.eq('payment_status', paymentStatus)
      if (search) {
        const term = search.replace(/[%_]/g, '')
        query = query.or(
          `order_number.ilike.%${term}%,customer_name.ilike.%${term}%,customer_email.ilike.%${term}%,customer_phone.ilike.%${term}%`,
        )
      }
      const from = (Number(page) - 1) * Number(pageSize)
      query = query.range(from, from + Number(pageSize) - 1)
      const { data, error, count } = await query
      if (error) fail(error)

      const { data: counts } = await supabase.rpc('order_status_counts')
      return {
        items: (data ?? []).map(mapOrder),
        total: count ?? 0,
        page: Number(page),
        pageSize: Number(pageSize),
        counts: counts ?? { all: count ?? 0, pending: 0, approved: 0, rejected: 0 },
      }
    },

    async getAdmin(id) {
      const { data, error } = await supabase
        .from('orders')
        .select(
          '*, items:order_items(*), payments(*), customer:profiles(id,full_name,email,phone), history:order_status_history(*)',
        )
        .eq('id', id)
        .maybeSingle()
      if (error) fail(error)
      return mapOrder(data)
    },

    async approve(id, { itemIds = null } = {}) {
      const { error } = await supabase.rpc('approve_order', {
        p_order_id: id,
        p_item_ids: itemIds,
      })
      if (error) fail(error)
      return { approved: true }
    },

    async reject(id, reason) {
      const { error } = await supabase.rpc('reject_order', {
        p_order_id: id,
        p_reason: reason,
      })
      if (error) fail(error)
      return { rejected: true }
    },
  },

  payments: {
    async initialize(orderId, provider) {
      const { data, error } = await supabase.functions.invoke('payment-initialize', {
        body: {
          orderId,
          provider,
          callbackUrl: `${SITE_URL}/payment/callback`,
        },
      })
      if (error) fail(error)
      if (data?.error) throw new Error(data.error)
      return data
    },

    async getByReference(reference) {
      const { data, error } = await supabase
        .from('payments')
        .select('*, order:orders(*, items:order_items(*))')
        .eq('reference', reference)
        .maybeSingle()
      if (error) fail(error)
      return data
    },

    async verify(reference) {
      const { data, error } = await supabase.functions.invoke('payment-verify', {
        body: { reference },
      })
      if (error) fail(error)
      if (data?.error) throw new Error(data.error)
      return data
    },

    async simulateOutcome() {
      throw new Error('Simulated payments are only available with the local development backend.')
    },

    async listMine() {
      const session = await currentSession()
      if (!session) throw new Error('Please sign in to continue.')
      const { data, error } = await supabase
        .from('payments')
        .select('*, order:orders(id,order_number,total,payment_status)')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
      if (error) fail(error)
      return data ?? []
    },

    async listAdmin({ status = 'all', search = '' } = {}) {
      let query = supabase
        .from('payments')
        .select('*, order:orders(order_number,customer_name,total)')
        .order('created_at', { ascending: false })
        .limit(200)
      if (status !== 'all') query = query.eq('status', status)
      if (search) query = query.ilike('reference', `%${search}%`)
      const { data, error } = await query
      if (error) fail(error)
      return (data ?? []).map((row) => ({
        ...row,
        order_number: row.order?.order_number,
        customer_name: row.order?.customer_name,
      }))
    },
  },

  batches: {
    async list({ status = 'all', search = '' } = {}) {
      let query = supabase
        .from('shipping_batches')
        .select('*, items:shipping_batch_items(quantity)')
        .order('created_at', { ascending: false })
      if (status !== 'all') query = query.eq('status', status)
      if (search) query = query.or(`batch_number.ilike.%${search}%,name.ilike.%${search}%,destination.ilike.%${search}%`)
      const { data, error } = await query
      if (error) fail(error)
      return (data ?? []).map((row) => {
        const assigned = (row.items ?? []).reduce((sum, item) => sum + item.quantity, 0)
        return {
          ...row,
          assigned_quantity: assigned,
          remaining_capacity: Math.max((row.max_capacity ?? 0) - assigned, 0),
        }
      })
    },

    async get(id) {
      const { data, error } = await supabase
        .from('shipping_batches')
        .select(
          `*,
           items:shipping_batch_items(*,
             order_item:order_items(*,
               order:orders(id,order_number,user_id,customer_name,customer_phone,customer_email)
             )
           ),
           history:batch_status_history(*)`,
        )
        .eq('id', id)
        .maybeSingle()
      if (error) fail(error)
      if (!data) return null
      const items = (data.items ?? []).map((bi) => ({
        ...bi,
        product_id: bi.order_item?.product_id,
        product_name: bi.order_item?.product_name,
        product_image: bi.order_item?.product_image,
        unit_price: bi.order_item?.unit_price,
        purchased_quantity: bi.order_item?.quantity,
        order_id: bi.order_item?.order?.id,
        order_number: bi.order_item?.order?.order_number,
        customer_id: bi.order_item?.order?.user_id,
        customer_name: bi.order_item?.order?.customer_name,
        customer_phone: bi.order_item?.order?.customer_phone,
        customer_email: bi.order_item?.order?.customer_email,
        remaining_quantity: Math.max((bi.quantity ?? 0) - (bi.collected_quantity ?? 0), 0),
      }))
      const assigned = items.reduce((sum, item) => sum + item.quantity, 0)
      return {
        ...data,
        items,
        assigned_quantity: assigned,
        remaining_capacity: Math.max((data.max_capacity ?? 0) - assigned, 0),
        customer_count: new Set(items.map((i) => i.customer_id)).size,
        order_count: new Set(items.map((i) => i.order_id)).size,
        history: (data.history ?? []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
      }
    },

    async create(payload) {
      const { data, error } = await supabase
        .from('shipping_batches')
        .insert({
          name: payload.name,
          shipping_date: payload.shippingDate,
          expected_arrival_date: payload.expectedArrivalDate,
          origin: payload.origin,
          destination: payload.destination,
          collection_location: payload.collectionLocation,
          collection_instructions: payload.collectionInstructions || null,
          max_capacity: Number(payload.maxCapacity),
          notes: payload.notes || null,
          status: 'preparing',
        })
        .select('id')
        .single()
      if (error) fail(error)
      return this.get(data.id)
    },

    async update(id, patch) {
      const { error } = await supabase
        .from('shipping_batches')
        .update({
          name: patch.name,
          shipping_date: patch.shippingDate,
          expected_arrival_date: patch.expectedArrivalDate,
          origin: patch.origin,
          destination: patch.destination,
          collection_location: patch.collectionLocation,
          collection_instructions: patch.collectionInstructions || null,
          max_capacity: Number(patch.maxCapacity),
          notes: patch.notes || null,
        })
        .eq('id', id)
      if (error) fail(error)
      return this.get(id)
    },

    async eligibleItems({ search = '' } = {}) {
      const { data, error } = await supabase
        .from('order_items')
        .select(
          '*, order:orders!inner(id,order_number,user_id,customer_name,customer_phone,approval_status), batch_items:shipping_batch_items(quantity)',
        )
        .eq('approval_status', 'approved')
      if (error) fail(error)
      const rows = (data ?? [])
        .map((item) => {
          const assigned = (item.batch_items ?? []).reduce((sum, bi) => sum + bi.quantity, 0)
          return {
            id: item.id,
            order_id: item.order?.id,
            order_number: item.order?.order_number,
            customer_id: item.order?.user_id,
            customer_name: item.order?.customer_name,
            customer_phone: item.order?.customer_phone,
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
      if (!search) return rows
      const q = search.toLowerCase()
      return rows.filter((row) =>
        `${row.order_number} ${row.customer_name} ${row.product_name}`.toLowerCase().includes(q),
      )
    },

    async assign(batchId, items) {
      const { error } = await supabase.rpc('assign_batch_items', {
        p_batch_id: batchId,
        p_items: items.map((item) => ({
          order_item_id: item.order_item_id,
          quantity: Number(item.quantity),
        })),
      })
      if (error) fail(error)
      return this.get(batchId)
    },

    async removeItem(batchItemId) {
      const { data: batchItem, error: fetchError } = await supabase
        .from('shipping_batch_items')
        .select('batch_id')
        .eq('id', batchItemId)
        .single()
      if (fetchError) fail(fetchError)
      const { error } = await supabase.rpc('remove_batch_item', { p_batch_item_id: batchItemId })
      if (error) fail(error)
      return this.get(batchItem.batch_id)
    },

    async setStatus(id, action) {
      const { error } = await supabase.rpc('transition_batch', {
        p_batch_id: id,
        p_action: action,
      })
      if (error) fail(error)
      return this.get(id)
    },

    async pickupQueue() {
      const { data, error } = await supabase
        .from('shipping_batch_items')
        .select(
          '*, batch:shipping_batches!inner(batch_number,status,collection_location,ready_for_pickup_at), order_item:order_items(*, order:orders(id,order_number,user_id,customer_name,customer_phone))',
        )
        .in('batch.status', ['arrived', 'ready_for_pickup'])
      if (error) fail(error)
      return (data ?? [])
        .map((bi) => ({
          id: bi.id,
          batch_id: bi.batch_id,
          batch_number: bi.batch.batch_number,
          batch_status: bi.batch.status,
          collection_location: bi.batch.collection_location,
          ready_for_pickup_at: bi.batch.ready_for_pickup_at,
          quantity: bi.quantity,
          collected_quantity: bi.collected_quantity ?? 0,
          remaining_quantity: Math.max((bi.quantity ?? 0) - (bi.collected_quantity ?? 0), 0),
          product_id: bi.order_item?.product_id,
          product_name: bi.order_item?.product_name,
          product_image: bi.order_item?.product_image,
          order_id: bi.order_item?.order?.id,
          order_number: bi.order_item?.order?.order_number,
          customer_id: bi.order_item?.order?.user_id,
          customer_name: bi.order_item?.order?.customer_name,
          customer_phone: bi.order_item?.order?.customer_phone,
        }))
        .filter((row) => row.remaining_quantity > 0)
    },

    async lookupForCollection(query) {
      const term = String(query ?? '').replace(/[%_]/g, '').trim()
      if (term.length < 2) return []
      const { data, error } = await supabase.rpc('collection_lookup', { p_query: term })
      if (error) fail(error)
      return data ?? []
    },
  },

  collections: {
    async list({ search = '' } = {}) {
      let query = supabase
        .from('collection_records')
        .select(
          '*, batch:shipping_batches(batch_number), order_item:order_items(product_name, order:orders(order_number, customer_name))',
        )
        .order('collected_at', { ascending: false })
        .limit(200)
      if (search) query = query.or(`collected_by.ilike.%${search}%,collection_reference.ilike.%${search}%`)
      const { data, error } = await query
      if (error) fail(error)
      return (data ?? []).map((row) => ({
        ...row,
        batch_number: row.batch?.batch_number,
        product_name: row.order_item?.product_name,
        order_number: row.order_item?.order?.order_number,
        customer_name: row.order_item?.order?.customer_name,
      }))
    },

    async record(payload) {
      const { data, error } = await supabase.rpc('record_collection', {
        p_batch_item_id: payload.batchItemId,
        p_quantity: Number(payload.quantity),
        p_collected_by: payload.collectedBy,
        p_id_type: payload.idType || null,
        p_id_number: payload.idNumber || null,
        p_authorised_by: payload.authorisedBy,
        p_notes: payload.notes || null,
      })
      if (error) fail(error)
      return data
    },

    async myCollections() {
      const session = await currentSession()
      if (!session) throw new Error('Please sign in to continue.')
      const { data, error } = await supabase
        .from('collection_records')
        .select('*, batch:shipping_batches(batch_number), order_item:order_items(product_name, order:orders(order_number, user_id))')
        .order('collected_at', { ascending: false })
      if (error) fail(error)
      return (data ?? [])
        .filter((row) => row.order_item?.order?.user_id === session.user.id)
        .map((row) => ({
          ...row,
          batch_number: row.batch?.batch_number,
          product_name: row.order_item?.product_name,
          order_number: row.order_item?.order?.order_number,
        }))
    },
  },

  notifications: {
    async listMine() {
      const session = await currentSession()
      if (!session) throw new Error('Please sign in to continue.')
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(100)
      if (error) fail(error)
      return data ?? []
    },

    async unreadCount() {
      const session = await currentSession()
      if (!session) return 0
      const { count, error } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', session.user.id)
        .eq('is_read', false)
      if (error) return 0
      return count ?? 0
    },

    async markRead(id) {
      const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id)
      if (error) fail(error)
      return { updated: true }
    },

    async markAllRead() {
      const session = await currentSession()
      if (!session) throw new Error('Please sign in to continue.')
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', session.user.id)
        .eq('is_read', false)
      if (error) fail(error)
      return { updated: true }
    },

    async listAdmin() {
      const { data, error } = await supabase
        .from('notifications')
        .select('*, customer:profiles(full_name,email)')
        .order('created_at', { ascending: false })
        .limit(200)
      if (error) fail(error)
      return (data ?? []).map((row) => ({
        ...row,
        customer_name: row.customer?.full_name,
        customer_email: row.customer?.email,
      }))
    },
  },

  admin: {
    /**
     * Upload a photo picked from the admin's device into the public
     * `product-images` Storage bucket. The image is validated and resized
     * client-side first. Storage RLS only lets admins write to the bucket.
     */
    async uploadImage(file) {
      const prepared = await prepareImageFile(file)
      const path = `products/${globalThis.crypto?.randomUUID?.() ?? Date.now()}-${Math.random().toString(36).slice(2, 8)}.${prepared.extension}`
      const bucket = supabase.storage.from('product-images')
      const { error } = await bucket.upload(path, prepared.blob, {
        contentType: prepared.contentType,
        cacheControl: '31536000',
        upsert: false,
      })
      if (error) fail(error)
      const { data } = bucket.getPublicUrl(path)
      if (!data?.publicUrl) throw new Error('The image was uploaded but its address could not be resolved.')
      return { url: data.publicUrl, path }
    },

    async dashboard(range = {}) {
      const { data, error } = await supabase.rpc('admin_dashboard', {
        p_from: range.from ?? null,
        p_to: range.to ?? null,
      })
      if (error) fail(error)
      return data
    },

    async customers({ search = '' } = {}) {
      let query = supabase
        .from('profiles')
        .select('*, roles:user_roles(role), orders(count)')
        .order('created_at', { ascending: false })
        .limit(300)
      if (search) query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`)
      const { data, error } = await query
      if (error) fail(error)
      return (data ?? []).map((row) => ({
        ...row,
        roles: (row.roles ?? []).map((r) => r.role),
        order_count: row.orders?.[0]?.count ?? 0,
      }))
    },

    async customer(id) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*, roles:user_roles(role), orders(*, items:order_items(*), payments(*))')
        .eq('id', id)
        .maybeSingle()
      if (error) fail(error)
      if (!data) return null
      return {
        ...data,
        roles: (data.roles ?? []).map((r) => r.role),
        orders: (data.orders ?? []).map(mapOrder),
        payments: (data.orders ?? []).flatMap((order) => order.payments ?? []),
      }
    },

    async setRole(userId, role) {
      const { error } = await supabase.functions.invoke('admin-set-role', {
        body: { userId, role },
      })
      if (error) fail(error)
      return { updated: true }
    },

    async loginActivity({ search = '' } = {}) {
      let query = supabase
        .from('login_activities')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200)
      if (search) query = query.or(`email.ilike.%${search}%,status.ilike.%${search}%`)
      const { data, error } = await query
      if (error) fail(error)
      return data ?? []
    },

    async inventory({ search = '', filter = 'all' } = {}) {
      let query = supabase.from('products').select(PRODUCT_SELECT).order('stock_quantity')
      if (search) query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%,brand.ilike.%${search}%`)
      if (filter === 'out') query = query.lte('stock_quantity', 0)
      if (filter === 'low') query = query.gt('stock_quantity', 0).lte('stock_quantity', 10)
      const { data, error } = await query
      if (error) fail(error)
      return (data ?? []).map(mapProduct)
    },

    async adjustStock({ productId, quantity, reason }) {
      const { data, error } = await supabase.rpc('adjust_stock', {
        p_product_id: productId,
        p_change: Number(quantity),
        p_reason: reason || 'manual_adjustment',
      })
      if (error) fail(error)
      return mapProduct(data)
    },

    async stockMovements(productId) {
      let query = supabase
        .from('inventory_movements')
        .select('*, product:products(name)')
        .order('created_at', { ascending: false })
        .limit(200)
      if (productId) query = query.eq('product_id', productId)
      const { data, error } = await query
      if (error) fail(error)
      return (data ?? []).map((row) => ({ ...row, product_name: row.product?.name }))
    },

    async products({ search = '', status = 'all', page = 1, pageSize = 20 } = {}) {
      let query = supabase.from('products').select(PRODUCT_SELECT, { count: 'exact' })
      if (search) query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%,brand.ilike.%${search}%`)
      if (status === 'active') query = query.eq('is_active', true)
      if (status === 'inactive') query = query.eq('is_active', false)
      if (status === 'out') query = query.lte('stock_quantity', 0)
      if (status === 'low') query = query.gt('stock_quantity', 0).lte('stock_quantity', 10)
      const from = (Number(page) - 1) * Number(pageSize)
      query = query.order('created_at', { ascending: false }).range(from, from + Number(pageSize) - 1)
      const { data, error, count } = await query
      if (error) fail(error)
      return {
        items: (data ?? []).map(mapProduct),
        total: count ?? 0,
        page: Number(page),
        pageSize: Number(pageSize),
      }
    },

    async saveProduct(payload) {
      const { data, error } = await supabase.rpc('save_product', {
        p_product: {
          id: payload.id || null,
          name: payload.name,
          category_id: payload.categoryId,
          brand: payload.brand,
          model: payload.model || null,
          sku: payload.sku,
          price: Number(payload.price),
          compare_at_price: Number(payload.compareAtPrice || 0),
          stock_quantity: Number(payload.stockQuantity),
          low_stock_threshold: Number(payload.lowStockThreshold ?? 5),
          warranty: payload.warranty || null,
          short_description: payload.shortDescription || null,
          description: payload.description,
          is_active: payload.isActive ?? true,
          is_featured: payload.isFeatured ?? false,
          specs: payload.specs ?? [],
          images: payload.images ?? [],
        },
      })
      if (error) fail(error)
      return this.getProductById(data)
    },

    async getProductById(id) {
      const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_SELECT)
        .eq('id', id)
        .maybeSingle()
      if (error) fail(error)
      return mapProduct(data)
    },

    async archiveProduct(id) {
      const { data: product, error: fetchError } = await supabase
        .from('products')
        .select('is_active')
        .eq('id', id)
        .single()
      if (fetchError) fail(fetchError)
      const { data, error } = await supabase
        .from('products')
        .update({ is_active: !product.is_active })
        .eq('id', id)
        .select(PRODUCT_SELECT)
        .single()
      if (error) fail(error)
      return mapProduct(data)
    },

    async deleteProduct(id) {
      const { error } = await supabase.from('products').delete().eq('id', id)
      if (error) fail(error)
      return { deleted: true }
    },

    async categories() {
      const { data, error } = await supabase
        .from('categories')
        .select('*, products(count)')
        .order('sort_order')
      if (error) fail(error)
      return (data ?? []).map((row) => ({ ...row, product_count: row.products?.[0]?.count ?? 0 }))
    },

    async saveCategory(payload) {
      const values = {
        name: payload.name,
        description: payload.description || null,
        parent_id: payload.parentId || null,
        image_url: payload.imageUrl || null,
        sort_order: Number(payload.sortOrder ?? 0),
        is_active: payload.isActive ?? true,
        slug: payload.name
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .trim()
          .replace(/\s+/g, '-'),
      }
      const query = payload.id
        ? supabase.from('categories').update(values).eq('id', payload.id)
        : supabase.from('categories').insert(values)
      const { data, error } = await query.select().single()
      if (error) fail(error)
      return data
    },

    async deleteCategory(id) {
      const { error } = await supabase.from('categories').delete().eq('id', id)
      if (error) fail(error)
      return { deleted: true }
    },

    async services() {
      const { data, error } = await supabase.from('services').select('*').order('sort_order')
      if (error) fail(error)
      return data ?? []
    },

    async saveService(payload) {
      const values = {
        title: payload.title,
        summary: payload.summary,
        description: payload.description,
        price_from: Number(payload.priceFrom ?? 0),
        is_active: payload.isActive ?? true,
      }
      const query = payload.id
        ? supabase.from('services').update(values).eq('id', payload.id)
        : supabase.from('services').insert(values)
      const { data, error } = await query.select().single()
      if (error) fail(error)
      return data
    },

    async deleteService(id) {
      const { error } = await supabase.from('services').delete().eq('id', id)
      if (error) fail(error)
      return { deleted: true }
    },

    async settings() {
      const { data, error } = await supabase.from('site_settings').select('key,value')
      if (error) fail(error)
      return Object.fromEntries((data ?? []).map((row) => [row.key, row.value]))
    },

    async saveSettings(patch) {
      const rows = Object.entries(patch).map(([key, value]) => ({ key, value }))
      const { error } = await supabase
        .from('site_settings')
        .upsert(rows, { onConflict: 'key' })
      if (error) fail(error)
      return patch
    },

    async activity({ search = '', page = 1, pageSize = 30 } = {}) {
      let query = supabase
        .from('activity_logs')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
      if (search) query = query.or(`action.ilike.%${search}%,entity_type.ilike.%${search}%`)
      const from = (Number(page) - 1) * Number(pageSize)
      query = query.range(from, from + Number(pageSize) - 1)
      const { data, error, count } = await query
      if (error) fail(error)
      return { items: data ?? [], total: count ?? 0, page: Number(page), pageSize: Number(pageSize) }
    },

    async report(type, range = {}) {
      const { data, error } = await supabase.rpc('admin_report', {
        p_type: type,
        p_from: range.from ?? null,
        p_to: range.to ?? null,
      })
      if (error) fail(error)
      return data ?? []
    },

    async resetDemoData() {
      throw new Error('Demo reset is only available with the local development backend.')
    },
  },

  realtime: {
    subscribe(userId, callback) {
      // Each subscriber gets its own channel topic. Supabase returns an
      // existing channel for a repeated topic, and calling `.on()` on an
      // already-subscribed channel throws ("cannot add postgres_changes
      // callbacks ... after subscribe()"). A unique suffix also keeps React
      // StrictMode's mount → cleanup → mount cycle from reusing a stale one.
      const unique = Math.random().toString(36).slice(2, 10)
      const channel = supabase
        .channel(`notifications:${userId}:${unique}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
          () => callback(),
        )
        .subscribe()
      return () => {
        supabase.removeChannel(channel)
      }
    },
  },
}
