/* Shared domain constants, status maps and formatting helpers. */

export const ROLES = {
  CUSTOMER: 'customer',
  ADMIN: 'admin',
  COLLECTION_OFFICER: 'collection_officer',
}

export const ROLE_LABELS = {
  customer: 'Customer',
  admin: 'Administrator',
  collection_officer: 'Collection officer',
}

export const PAYMENT_PROVIDERS = [
  { id: 'paystack', name: 'Paystack', description: 'Cards, bank transfer and USSD via Paystack.' },
  { id: 'monnify', name: 'Monnify', description: 'Cards and bank transfer via Monnify.' },
]

export const PAYMENT_STATUS = {
  pending: { label: 'Payment pending', tone: 'warning' },
  paid: { label: 'Paid', tone: 'success' },
  failed: { label: 'Payment failed', tone: 'danger' },
  abandoned: { label: 'Abandoned', tone: 'neutral' },
  refunded: { label: 'Refunded', tone: 'info' },
  partially_refunded: { label: 'Partially refunded', tone: 'info' },
}

export const APPROVAL_STATUS = {
  pending: { label: 'Awaiting approval', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  partially_approved: { label: 'Partially approved', tone: 'info' },
}

export const ORDER_STATUS = {
  pending_payment: { label: 'Pending payment', tone: 'warning' },
  placed: { label: 'Order placed', tone: 'info' },
  processing: { label: 'Processing', tone: 'info' },
  in_transit: { label: 'In transit', tone: 'info' },
  ready_for_pickup: { label: 'Ready for pickup', tone: 'success' },
  completed: { label: 'Completed', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
}

export const BATCH_STATUS = {
  preparing: { label: 'Preparing', tone: 'neutral' },
  ready_for_shipment: { label: 'Ready for shipment', tone: 'info' },
  shipped: { label: 'Shipped', tone: 'info' },
  arrived: { label: 'Arrived', tone: 'warning' },
  ready_for_pickup: { label: 'Ready for pickup', tone: 'success' },
  completed: { label: 'Completed', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
}

export const BATCH_FLOW = [
  'preparing',
  'ready_for_shipment',
  'shipped',
  'arrived',
  'ready_for_pickup',
  'completed',
]

export const ITEM_STAGES = [
  { key: 'placed', label: 'Order Placed', short: 'Placed' },
  { key: 'approved', label: 'Purchase Approved', short: 'Approved' },
  { key: 'assigned', label: 'Assigned to Shipping Batch', short: 'Assigned' },
  { key: 'shipped', label: 'Shipped', short: 'Shipped' },
  { key: 'arrived', label: 'Arrived at Collection Location', short: 'Arrived' },
  { key: 'ready_for_pickup', label: 'Ready for Pickup', short: 'Ready' },
  { key: 'collected', label: 'Collected', short: 'Collected' },
]

export const ITEM_STAGE_INDEX = ITEM_STAGES.reduce((acc, stage, index) => {
  acc[stage.key] = index
  return acc
}, {})

export const ORDER_ITEM_STATUS = {
  placed: { label: 'Order placed', tone: 'neutral' },
  approved: { label: 'Approved', tone: 'success' },
  assigned: { label: 'Assigned to batch', tone: 'info' },
  shipped: { label: 'Shipped', tone: 'info' },
  arrived: { label: 'Arrived', tone: 'warning' },
  ready_for_pickup: { label: 'Ready for pickup', tone: 'success' },
  collected: { label: 'Collected', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
}

export const NOTIFICATION_TYPES = {
  order_placed: { label: 'Order placed', tone: 'info' },
  payment_confirmed: { label: 'Payment confirmed', tone: 'success' },
  payment_failed: { label: 'Payment failed', tone: 'danger' },
  order_approved: { label: 'Order approved', tone: 'success' },
  order_rejected: { label: 'Order rejected', tone: 'danger' },
  batch_assigned: { label: 'Assigned to batch', tone: 'info' },
  batch_shipped: { label: 'Batch shipped', tone: 'info' },
  batch_arrived: { label: 'Batch arrived', tone: 'warning' },
  ready_for_pickup: { label: 'Ready for pickup', tone: 'success' },
  collected: { label: 'Collected', tone: 'success' },
  refund: { label: 'Refund update', tone: 'info' },
  system: { label: 'System', tone: 'neutral' },
}

export const FULFILMENT_METHODS = [
  { id: 'pickup', label: 'Collect from a collection location' },
  { id: 'delivery', label: 'Deliver to my address' },
]

export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT - Abuja', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
  'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
  'Taraba', 'Yobe', 'Zamfara',
]

export const PRODUCT_SORT_OPTIONS = [
  { id: 'popularity', label: 'Popularity' },
  { id: 'newest', label: 'Newest' },
  { id: 'price_asc', label: 'Price: low to high' },
  { id: 'price_desc', label: 'Price: high to low' },
  { id: 'rating', label: 'Customer rating' },
]

export const DATE_RANGE_OPTIONS = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: 'year', label: 'This year' },
  { id: 'custom', label: 'Custom range' },
]

export const TONE_CLASSES = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-[#92400e]',
  danger: 'bg-danger-soft text-[#991b1b]',
  info: 'bg-info-soft text-[#1e40af]',
  neutral: 'bg-surface text-ink',
  brand: 'bg-soft text-brand-dark',
}

export const ADMIN_NAV = [
  {
    group: 'Overview',
    items: [{ to: '/admin', label: 'Dashboard', icon: 'ChartLineUp', end: true }],
  },
  {
    group: 'Catalogue',
    items: [
      { to: '/admin/products', label: 'Products', icon: 'Package' },
      { to: '/admin/categories', label: 'Categories', icon: 'SquaresFour' },
      { to: '/admin/inventory', label: 'Inventory', icon: 'Warehouse' },
    ],
  },
  {
    group: 'Commerce',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: 'ClipboardText' },
      { to: '/admin/payments', label: 'Payments', icon: 'Wallet' },
      { to: '/admin/customers', label: 'Customers', icon: 'Users' },
      { to: '/admin/login-activity', label: 'Login activity', icon: 'SignIn' },
    ],
  },
  {
    group: 'Logistics',
    items: [
      { to: '/admin/batches', label: 'Shipping batches', icon: 'Truck' },
      { to: '/admin/pickup', label: 'Ready for pickup', icon: 'MapPin', staff: true },
      { to: '/admin/collections/verify', label: 'Verify collection', icon: 'ShieldCheck', staff: true },
      { to: '/admin/collections', label: 'Collection records', icon: 'PackageCheck', staff: true },
    ],
  },
  {
    group: 'Engagement',
    items: [
      { to: '/admin/reviews', label: 'Reviews', icon: 'Star' },
      { to: '/admin/notifications', label: 'Notifications', icon: 'Bell' },
      { to: '/admin/services', label: 'Services', icon: 'Wrench' },
    ],
  },
  {
    group: 'Insights',
    items: [
      { to: '/admin/reports', label: 'Reports', icon: 'ChartBar' },
      { to: '/admin/activity', label: 'Activity logs', icon: 'Scroll' },
    ],
  },
  {
    group: 'Configuration',
    items: [{ to: '/admin/settings', label: 'Settings', icon: 'Gear' }],
  },
]

export const CUSTOMER_NAV = [
  { to: '/account', label: 'Overview', icon: 'House', end: true },
  { to: '/account/orders', label: 'My Orders', icon: 'ClipboardText' },
  { to: '/account/purchases', label: 'My Purchases', icon: 'Package' },
  { to: '/account/pickup', label: 'Ready for Pickup', icon: 'MapPin' },
  { to: '/account/wishlist', label: 'Wishlist', icon: 'Heart' },
  { to: '/account/payments', label: 'Payments', icon: 'Wallet' },
  { to: '/account/shipping', label: 'Shipping & Tracking', icon: 'Truck' },
  { to: '/account/notifications', label: 'Notifications', icon: 'Bell' },
  { to: '/account/profile', label: 'My Profile', icon: 'UserCircle' },
  { to: '/account/support', label: 'Customer Support', icon: 'Headset' },
]

export function statusMeta(map, key) {
  return map[key] ?? { label: key ? String(key).replace(/_/g, ' ') : 'Unknown', tone: 'neutral' }
}
