// =============================================================================
// Edge Function: payment-initialize
//
// Starts (or retries) a payment for one of the caller's own unpaid orders.
// Body: { orderId, provider: 'paystack' | 'monnify', callbackUrl }
// Returns: { reference, provider, amount, authorization_url, mode: 'live' }
//
// The caller's Supabase JWT is verified first. The order and amount are read
// from the database (never trusted from the browser). The provider checkout is
// initialised with the server-side secret key and a fresh payment row is saved
// as 'pending'. The order is only marked paid after server-side verification
// in payment-verify or a signed webhook (see settle_payment).
// =============================================================================

import {
  env,
  HttpError,
  json,
  messageOf,
  preflight,
} from '../_shared/http.ts'
import { getAuthedUser, serviceClient } from '../_shared/supabase.ts'
import { logActivity } from '../_shared/activity.ts'
import {
  isProvider,
  monnifyInitialize,
  paystackInitialize,
  providerConfigured,
} from '../_shared/providers.ts'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function randomSuffix(): string {
  const bytes = new Uint8Array(5)
  crypto.getRandomValues(bytes)
  return Array.from(bytes)
    .map((byte) => byte.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 8)
    .toUpperCase()
}

function resolveCallbackUrl(value: unknown): string {
  const supplied = typeof value === 'string' ? value.trim() : ''
  const fallbackBase = (env('SITE_URL') || env('APP_URL')).replace(/\/+$/, '')
  const candidate = supplied || (fallbackBase ? `${fallbackBase}/payment/callback` : '')
  if (!candidate) throw new HttpError('A payment callback URL is required.', 400)
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('unsupported protocol')
    return url.toString()
  } catch {
    throw new HttpError('The payment callback URL is not valid.', 400)
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)

  try {
    let body: any
    try {
      body = JSON.parse(await req.text())
    } catch {
      return json({ error: 'Invalid request body.' }, 400)
    }
    if (!body || typeof body !== 'object') {
      return json({ error: 'Invalid request body.' }, 400)
    }

    const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : ''
    const provider = body.provider
    if (!isProvider(provider)) {
      return json({ error: 'Choose a payment provider: paystack or monnify.' }, 400)
    }
    if (!UUID_RE.test(orderId)) {
      return json({ error: 'Order not found.' }, 404)
    }
    const callbackUrl = resolveCallbackUrl(body.callbackUrl)

    const admin = serviceClient()

    // 1. Authenticate the caller from their Supabase access token.
    const user = await getAuthedUser(req, admin)
    if (!user) return json({ error: 'Please sign in to continue.' }, 401)

    // 2. Load the order and make sure it belongs to the caller and is payable.
    const { data: order, error: orderError } = await admin
      .from('orders')
      .select('id, order_number, user_id, customer_name, customer_email, total, payment_status, order_status')
      .eq('id', orderId)
      .maybeSingle()
    if (orderError) throw new Error(orderError.message)
    if (!order || order.user_id !== user.id) {
      return json({ error: 'Order not found.' }, 404)
    }
    if (order.payment_status === 'paid') {
      return json({ error: 'This order has already been paid.' }, 400)
    }
    if (order.payment_status === 'refunded') {
      return json({ error: 'This payment has been refunded.' }, 400)
    }
    if (['cancelled', 'rejected'].includes(order.order_status)) {
      return json({ error: 'This order has been cancelled and can no longer be paid.' }, 400)
    }

    const amount = Number(order.total)
    if (!Number.isFinite(amount) || amount <= 0) {
      return json({ error: 'This order has no payable amount.' }, 400)
    }

    // 3. Make sure the provider is configured on the server.
    if (!providerConfigured(provider)) {
      return json(
        {
          error:
            provider === 'paystack'
              ? 'Paystack is not configured on the server yet.'
              : 'Monnify is not configured on the server yet.',
        },
        500,
      )
    }

    const customerEmail = String(order.customer_email || user.email || '').trim()
    if (!customerEmail) {
      return json({ error: 'The order does not have a customer email address.' }, 400)
    }

    // 4. Create a fresh reference for this attempt. Previous failed/pending
    //    attempts stay on record; settle_payment credits the order once.
    const reference = `ELM-${provider.toUpperCase()}-${Date.now()}-${randomSuffix()}`

    const input = {
      reference,
      amountNaira: amount,
      customerEmail,
      customerName: String(order.customer_name || 'Elumaka customer'),
      callbackUrl,
      description: `Order ${order.order_number}`,
      metadata: { order_id: order.id, order_number: order.order_number, user_id: user.id },
    }

    const initialized =
      provider === 'paystack'
        ? await paystackInitialize(input)
        : await monnifyInitialize(input)

    // 5. Persist the pending payment. Only the service role can write to
    //    public.payments.
    const { data: payment, error: insertError } = await admin
      .from('payments')
      .insert({
        order_id: order.id,
        user_id: user.id,
        provider,
        reference,
        amount,
        currency: 'NGN',
        status: 'pending',
        provider_reference: initialized.providerReference,
      })
      .select('id')
      .single()
    if (insertError || !payment) {
      console.error('payment insert failed:', insertError?.message)
      return json({ error: 'Could not save the payment attempt. Please try again.' }, 500)
    }

    await logActivity(admin, {
      userId: user.id,
      action: 'payment_initialized',
      entityType: 'payment',
      entityId: payment.id,
      details: { provider, reference, amount, order_id: order.id },
    })

    return json({
      reference,
      provider,
      amount,
      authorization_url: initialized.authorizationUrl,
      mode: 'live',
    })
  } catch (error) {
    if (error instanceof HttpError) {
      return json({ error: error.message }, error.status)
    }
    console.error('payment-initialize failed:', error)
    return json(
      { error: messageOf(error, 'We could not start the payment. Please try again.') },
      500,
    )
  }
})
