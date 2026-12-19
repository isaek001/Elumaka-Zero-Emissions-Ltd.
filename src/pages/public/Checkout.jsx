import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle,
  CreditCard,
  Info,
  MapPin,
  ShieldCheck,
  ShoppingCart,
  Storefront,
  Tag,
  Truck,
  X,
} from '@phosphor-icons/react'
import { api } from '../../data'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useSettings } from '../../context/SettingsContext'
import { useToast } from '../../context/ToastContext'
import { checkoutSchema, validate } from '../../lib/schemas'
import { FULFILMENT_METHODS, NIGERIAN_STATES, PAYMENT_PROVIDERS } from '../../lib/constants'
import { cn, formatNaira } from '../../lib/utils'
import { useShopBase } from '../../hooks/useShopBase'
import { ProductImage } from '../../components/commerce/Primitives'
import { Button } from '../../components/ui/Button'
import { Checkbox, Input, Select, Textarea } from '../../components/ui/Form'
import { EmptyState, InlineNotice } from '../../components/ui/States'

export default function Checkout() {
  const { profile } = useAuth()
  const shopBase = useShopBase()
  const { items, subtotal, count, refresh } = useCart()
  const { settings } = useSettings()
  const toast = useToast()
  const navigate = useNavigate()

  const [values, setValues] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    fulfilmentMethod: 'pickup',
    state: '',
    city: '',
    address: '',
    collectionLocation: '',
    notes: '',
    paymentProvider: 'paystack',
    couponCode: '',
    acceptTerms: false,
  })
  const [prefilled, setPrefilled] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [coupon, setCoupon] = useState(null)
  const [couponError, setCouponError] = useState('')
  const [couponChecking, setCouponChecking] = useState(false)

  useEffect(() => {
    if (prefilled || !profile) return
    setValues((current) => ({
      ...current,
      customerName: profile.full_name ?? '',
      customerEmail: profile.email ?? '',
      customerPhone: profile.phone ?? '',
      state: profile.state || '',
      city: profile.city ?? '',
      address: profile.address ?? '',
    }))
    setPrefilled(true)
  }, [profile, prefilled])

  const update = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const locations = settings.collection_locations ?? []
  const deliveryFee =
    values.fulfilmentMethod === 'delivery' && subtotal < (settings.free_delivery_threshold ?? 0)
      ? Number(settings.delivery_fee ?? 0)
      : 0

  const discount = useMemo(() => {
    if (!coupon) return 0
    if (subtotal < (coupon.min_subtotal ?? 0)) return 0
    let amount = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : Number(coupon.value)
    if (coupon.max_discount) amount = Math.min(amount, Number(coupon.max_discount))
    return Math.min(amount, subtotal)
  }, [coupon, subtotal])

  const total = Math.max(subtotal - discount, 0) + deliveryFee

  const applyCoupon = async () => {
    const code = values.couponCode.trim()
    if (!code) return
    setCouponChecking(true)
    setCouponError('')
    try {
      const result = await api.cart.validateCoupon(code)
      if (subtotal < (result.min_subtotal ?? 0)) {
        setCoupon(null)
        setCouponError(
          `This code applies to orders from ${formatNaira(result.min_subtotal)}. Add more items or remove the code.`,
        )
        return
      }
      setCoupon(result)
      toast.success(`Discount code ${result.code} applied.`)
    } catch (error) {
      setCoupon(null)
      setCouponError(error.message || 'This discount code is not valid.')
    } finally {
      setCouponChecking(false)
    }
  }

  const clearCoupon = () => {
    setCoupon(null)
    setCouponError('')
    setValues((current) => ({ ...current, couponCode: '' }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')
    const payloadForValidation = {
      ...values,
      couponCode: coupon?.code ?? '',
    }
    const result = validate(checkoutSchema, payloadForValidation)
    if (!result.success) {
      setErrors(result.errors)
      const firstError = document.querySelector('[aria-invalid="true"]')
      firstError?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      firstError?.focus?.()
      return
    }
    if (!values.acceptTerms) {
      setErrors({ acceptTerms: 'Please confirm your order details to continue.' })
      return
    }
    setErrors({})
    setSubmitting(true)
    let order
    try {
      order = await api.orders.create({
        ...result.data,
        couponCode: coupon?.code ?? '',
      })
      await refresh()
    } catch (error) {
      setSubmitting(false)
      setFormError(error.message || 'We could not place your order. Please review your cart and try again.')
      return
    }

    try {
      const payment = await api.payments.initialize(order.id, values.paymentProvider)
      const target = payment?.authorization_url
      if (target && /^https?:\/\//i.test(target)) {
        window.location.assign(target)
        return
      }
      if (target) {
        navigate(target, { replace: true })
        return
      }
      navigate(`/account/orders/${order.id}`, { replace: true })
    } catch (error) {
      toast.error(
        error.message || 'Your order was placed, but the payment page could not be opened. Try again from your order.',
      )
      navigate(`/account/orders/${order.id}`, { replace: true })
    }
  }

  if (count === 0) {
    return (
      <div className="page-container py-10">
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          description="Add products to your cart before proceeding to checkout."
          action={
            <Button to={`${shopBase}/shop`} icon={ShoppingCart}>
              Browse products
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="page-container py-6 md:py-10">
      <Link
        to={`${shopBase}/cart`}
        className="mb-5 flex w-fit items-center gap-1.5 text-small font-medium text-body transition-colors hover:text-ink"
      >
        <ArrowLeft size={15} /> Back to cart
      </Link>
      <p className="eyebrow mb-3 inline-flex items-center gap-2.5">
        <span className="h-px w-6 bg-brand-dark" aria-hidden="true" />
        Secure checkout
      </p>
      <h1 className="font-display text-[34px] font-semibold leading-[0.98] tracking-[-0.045em] text-ink md:text-[48px]">
        Checkout
      </h1>
      <p className="mt-2 text-small text-body">
        Confirm your delivery or collection details and choose how you want to pay.
      </p>

      <form onSubmit={submit} noValidate className="mt-5 grid items-start gap-5 lg:grid-cols-[1.45fr_1fr]">
        <div className="space-y-4">
          {formError && (
            <InlineNotice tone="danger" title="We could not complete checkout">
              {formError}
            </InlineNotice>
          )}

          {/* Contact details */}
          <section className="rounded-card border border-line bg-paper p-4 md:p-6">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-caption font-bold text-cream tnum">
                1
              </span>
              <h2 className="font-display text-[19px] font-semibold tracking-[-0.025em] text-ink">Contact details</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                required
                value={values.customerName}
                onChange={update('customerName')}
                error={errors.customerName}
                autoComplete="name"
              />
              <Input
                label="Phone number"
                type="tel"
                required
                value={values.customerPhone}
                onChange={update('customerPhone')}
                error={errors.customerPhone}
                autoComplete="tel"
                placeholder="0803 000 0000"
              />
              <Input
                label="Email address"
                type="email"
                required
                containerClassName="sm:col-span-2"
                value={values.customerEmail}
                onChange={update('customerEmail')}
                error={errors.customerEmail}
                autoComplete="email"
                hint="Order and payment notifications are linked to your account email, not this field."
              />
            </div>
          </section>

          {/* Fulfilment */}
          <section className="rounded-card border border-line bg-paper p-4 md:p-6">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-caption font-bold text-cream tnum">
                2
              </span>
              <h2 className="font-display text-[19px] font-semibold tracking-[-0.025em] text-ink">
                Delivery or collection
              </h2>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Fulfilment method">
              {FULFILMENT_METHODS.map((method) => {
                const active = values.fulfilmentMethod === method.id
                const Icon = method.id === 'pickup' ? Storefront : Truck
                return (
                  <button
                    key={method.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      update('fulfilmentMethod')({ target: { value: method.id } })
                    }}
                    className={cn(
                      'flex items-start gap-2.5 rounded-card border p-3 text-left transition-colors',
                      active ? 'border-brand bg-mint' : 'border-line bg-white hover:border-brand/40',
                    )}
                  >
                    <Icon size={19} weight={active ? 'fill' : 'regular'} className="mt-0.5 shrink-0 text-brand-dark" />
                    <span>
                      <span className="block text-small font-semibold text-ink">{method.label}</span>
                      <span className="mt-0.5 block text-caption text-body">
                        {method.id === 'pickup'
                          ? 'Collect at one of our collection points when your batch is ready.'
                          : 'Delivered to your address. Delivery fee is shown in the summary.'}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Select label="State" required value={values.state} onChange={update('state')} error={errors.state}>
                <option value="">Select your state</option>
                {NIGERIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </Select>
              <Input
                label="City / town"
                required
                value={values.city}
                onChange={update('city')}
                error={errors.city}
                autoComplete="address-level2"
                placeholder="e.g. Ikeja"
              />
            </div>

            {values.fulfilmentMethod === 'delivery' ? (
              <div className="mt-4">
                <Textarea
                  label="Delivery address"
                  required
                  rows={3}
                  value={values.address}
                  onChange={update('address')}
                  error={errors.address}
                  autoComplete="street-address"
                  placeholder="House number, street, area, landmark"
                />
              </div>
            ) : (
              <div className="mt-4">
                <label className="field-label" htmlFor="collectionLocation">
                  Collection location<span className="ml-0.5 text-danger">*</span>
                </label>
                <select
                  id="collectionLocation"
                  value={values.collectionLocation}
                  onChange={update('collectionLocation')}
                  aria-invalid={Boolean(errors.collectionLocation)}
                  className={cn('field', errors.collectionLocation && 'field-error')}
                >
                  <option value="">Choose a collection location</option>
                  {locations.map((location) => (
                    <option key={location.id ?? location.name} value={location.name}>
                      {location.name} — {location.city}, {location.state}
                    </option>
                  ))}
                </select>
                {errors.collectionLocation && <p className="field-message">{errors.collectionLocation}</p>}
                <p className="field-hint">
                  <MapPin size={12} className="mr-1 inline" aria-hidden="true" />
                  The exact address and pickup instructions are confirmed in your notification before you travel.
                </p>
              </div>
            )}

            <div className="mt-4">
              <Textarea
                label="Order notes"
                optional
                rows={2}
                value={values.notes}
                onChange={update('notes')}
                error={errors.notes}
                maxLength={500}
                placeholder="Anything our team should know about this order?"
              />
            </div>
          </section>

          {/* Payment */}
          <section className="rounded-card border border-line bg-paper p-4 md:p-6">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-caption font-bold text-cream tnum">
                3
              </span>
              <h2 className="font-display text-[19px] font-semibold tracking-[-0.025em] text-ink">Payment method</h2>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Payment provider">
              {PAYMENT_PROVIDERS.map((provider) => {
                const active = values.paymentProvider === provider.id
                return (
                  <button
                    key={provider.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => update('paymentProvider')({ target: { value: provider.id } })}
                    className={cn(
                      'flex items-start gap-2.5 rounded-card border p-3 text-left transition-colors',
                      active ? 'border-brand bg-mint' : 'border-line bg-white hover:border-brand/40',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2',
                        active ? 'border-brand' : 'border-line-strong',
                      )}
                      aria-hidden="true"
                    >
                      {active && <span className="h-2 w-2 rounded-full bg-brand" />}
                    </span>
                    <span>
                      <span className="flex items-center gap-1.5 text-small font-semibold text-ink">
                        <CreditCard size={15} className="text-brand-dark" /> {provider.name}
                      </span>
                      <span className="mt-0.5 block text-caption text-body">{provider.description}</span>
                    </span>
                  </button>
                )
              })}
            </div>
            {errors.paymentProvider && <p className="field-message">{errors.paymentProvider}</p>}
            <p className="mt-3 flex items-start gap-1.5 text-caption text-body">
              <ShieldCheck size={15} weight="fill" className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
              You will be redirected to a secure checkout page. Payments are verified on our backend before your
              order is marked as paid. We never see or store your card details.
            </p>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-[150px]">
          <div className="rounded-card border border-line bg-paper p-4 md:p-5">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.025em] text-ink">Order summary</h2>
            <ul className="mt-3 max-h-[260px] space-y-2.5 overflow-y-auto pr-1 scrollbar-thin">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-2.5">
                  <ProductImage
                    src={item.product.images?.[0]?.url}
                    alt={item.product.name}
                    className="h-11 w-11 shrink-0 rounded-md border border-line"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[13px] font-medium leading-snug text-ink">{item.product.name}</p>
                    <p className="text-caption text-muted tnum">
                      {item.quantity} × {formatNaira(item.product.price)}
                    </p>
                  </div>
                  <p className="shrink-0 text-[13px] font-semibold text-ink tnum">{formatNaira(item.line_total)}</p>
                </li>
              ))}
            </ul>

            <div className="mt-4 border-t border-line pt-3">
              {coupon ? (
                <div className="flex items-center justify-between gap-2 rounded-md border border-success/25 bg-success-soft/60 px-2.5 py-2">
                  <p className="flex items-center gap-1.5 text-small font-semibold text-brand-deep">
                    <Tag size={15} weight="fill" /> {coupon.code} applied
                  </p>
                  <button
                    type="button"
                    onClick={clearCoupon}
                    className="rounded p-1 text-body hover:bg-white hover:text-danger"
                    aria-label="Remove discount code"
                  >
                    <X size={14} weight="bold" />
                  </button>
                </div>
              ) : (
                <div>
                  <label htmlFor="couponCode" className="mb-1.5 block text-small font-medium text-ink">
                    Discount code
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="couponCode"
                      value={values.couponCode}
                      onChange={(event) => {
                        setValues((current) => ({ ...current, couponCode: event.target.value.toUpperCase() }))
                        setCouponError('')
                      }}
                      placeholder="Enter code"
                      className={cn('field h-10 py-2 uppercase', couponError && 'field-error')}
                      autoComplete="off"
                    />
                    <Button variant="secondary" onClick={applyCoupon} loading={couponChecking} className="shrink-0">
                      Apply
                    </Button>
                  </div>
                  {couponError && <p className="field-message">{couponError}</p>}
                  <p className="mt-1 text-[11px] text-muted">
                    New here? Use <button type="button" onClick={() => setValues((c) => ({ ...c, couponCode: 'WELCOME5' }))} className="font-semibold text-brand-dark hover:underline">WELCOME5</button> for 5% off orders from {formatNaira(200000)} (max {formatNaira(50000)}).
                  </p>
                </div>
              )}
            </div>

            <dl className="mt-4 space-y-2 border-t border-line pt-3 text-small">
              <div className="flex justify-between gap-2">
                <dt className="text-body">Subtotal ({count} item{count === 1 ? '' : 's'})</dt>
                <dd className="font-medium text-ink tnum">{formatNaira(subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between gap-2">
                  <dt className="text-body">Discount</dt>
                  <dd className="font-medium text-success tnum">−{formatNaira(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <dt className="text-body">Delivery</dt>
                <dd className="text-ink">
                  {values.fulfilmentMethod === 'pickup' ? (
                    <span className="font-medium text-success">Collection — free</span>
                  ) : deliveryFee === 0 ? (
                    <span className="font-medium text-success">Free</span>
                  ) : (
                    <span className="font-medium tnum">{formatNaira(deliveryFee)}</span>
                  )}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2 border-t border-line pt-2.5">
                <dt className="font-display text-[17px] font-semibold text-ink">Total</dt>
                <dd className="font-display text-[24px] font-semibold tracking-[-0.02em] text-ink tnum">
                  {formatNaira(total)}
                </dd>
              </div>
            </dl>

            <div className="mt-3">
              <Checkbox
                id="acceptTerms"
                checked={values.acceptTerms}
                onChange={update('acceptTerms')}
                label="I have reviewed my order and accept the terms of sale."
                error={errors.acceptTerms}
              />
            </div>

            <Button type="submit" fullWidth size="lg" className="mt-4" loading={submitting} icon={ShieldCheck}>
              {submitting ? 'Placing order…' : 'Place order & pay'}
            </Button>

            <div className="mt-3 space-y-1.5 text-[11px] text-body">
              <p className="flex items-center gap-1.5">
                <CheckCircle size={13} weight="fill" className="text-brand" /> Stock is checked and reserved when
                you place the order.
              </p>
              <p className="flex items-center gap-1.5">
                <Info size={13} className="text-muted" /> Every order is reviewed by our team before shipping.
              </p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  )
}
