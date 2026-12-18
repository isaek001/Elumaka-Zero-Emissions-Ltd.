// =============================================================================
// Edge Function: payment-verify
//
// Confirms a payment with the provider from the server, then settles it.
// Body: { reference }
// Returns: { status: 'paid', orderId, alreadyProcessed? }
//          { status: 'pending', orderId, message }  (provider has not confirmed)
//          { error } with a 4xx/5xx status otherwise.
//
// The browser's redirect back to the site is never trusted on its own: the
// amount and currency are re-checked against the stored payment and the order
// is only marked paid through settle_payment(), which is idempotent.
// Calling this on an already-paid payment simply returns its status.
// =============================================================================

import { HttpError, json, messageOf, preflight } from '../_shared/http.ts'
import { getAuthedUser, serviceClient, userHasRole } from '../_shared/supabase.ts'
import { logActivity } from '../_shared/activity.ts'
import {
  isProvider,
  monnifyVerify,
  paystackVerify,
  type ProviderVerifyResult,
} from '../_shared/providers.ts'

const AMOUNT_TOLERANCE = 0.5 // Naira; providers report exact amounts, guard rounding only.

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
    const reference = typeof body?.reference === 'string' ? body.reference.trim() : ''
    if (!reference || reference.length > 160) {
      return json({ error: 'A payment reference is required.' }, 400)
    }

    const admin = serviceClient()

    // 1. Authenticate the caller.
    const user = await getAuthedUser(req, admin)
    if (!user) return json({ error: 'Please sign in to continue.' }, 401)

    // 2. Load the payment and its order.
    const { data: payment, error: paymentError } = await admin
      .from('payments')
      .select('id, order_id, user_id, provider, reference, amount, currency, status, provider_reference')
      .eq('reference', reference)
      .maybeSingle()
    if (paymentError) throw new Error(paymentError.message)
    if (!payment) return json({ error: 'Payment reference not found.' }, 404)

    const { data: order, error: orderError } = await admin
      .from('orders')
      .select('id, user_id, order_number, total, payment_status, order_status')
      .eq('id', payment.order_id)
      .maybeSingle()
    if (orderError) throw new Error(orderError.message)
    if (!order) return json({ error: 'Order not found for this payment.' }, 404)

    // 3. Only the customer who owns the payment/order (or an administrator)
    //    may trigger verification.
    const owns = payment.user_id === user.id || order.user_id === user.id
    if (!owns && !(await userHasRole(admin, user.id, 'admin'))) {
      return json({ error: 'You do not have permission to verify this payment.' }, 403)
    }

    // 4. Idempotent outcomes for payments already resolved.
    if (payment.status === 'paid') {
      return json({ status: 'paid', orderId: payment.order_id, alreadyProcessed: true })
    }
    if (payment.status === 'failed') {
      return json({ error: 'This payment failed. Start a new payment attempt.' }, 400)
    }
    if (payment.status === 'refunded') {
      return json({ error: 'This payment has been refunded.' }, 400)
    }
    if (!isProvider(payment.provider)) {
      return json({ error: 'Unsupported payment provider.' }, 400)
    }

    // 5. Ask the provider what actually happened.
    let result: ProviderVerifyResult
    if (payment.provider === 'paystack') {
      result = await paystackVerify(payment.reference)
    } else {
      result = await monnifyVerify(payment.reference, payment.provider_reference ?? null)
    }

    if (result.state === 'pending') {
      return json({
        status: 'pending',
        orderId: payment.order_id,
        message: result.reason || 'The provider has not confirmed this payment yet.',
      })
    }

    if (result.state === 'failed') {
      const reason = result.reason || 'Payment failed at provider'
      const { data: failed, error: failError } = await admin.rpc('fail_payment', {
        p_reference: payment.reference,
        p_reason: reason,
      })
      if (failError) {
        console.error('fail_payment RPC failed:', failError.message)
      }
      // A concurrent webhook may already have settled this payment; never
      // downgrade a paid payment.
      if (failed && !failError && failed.status === 'paid') {
        return json({ status: 'paid', orderId: failed.orderId ?? payment.order_id })
      }
      return json({ error: 'This payment failed. Start a new payment attempt.' }, 400)
    }

    // 6. Provider says paid: verify currency and amount before settling.
    const expectedAmount = Number(payment.amount)
    const currency = (result.currency || 'NGN').toUpperCase()
    const amountMismatch =
      result.amountNaira !== null &&
      Math.abs(Number(result.amountNaira) - expectedAmount) > AMOUNT_TOLERANCE

    if (currency !== 'NGN' || amountMismatch) {
      console.error('payment amount/currency mismatch', {
        reference: payment.reference,
        provider: payment.provider,
        expectedAmount,
        receivedAmount: result.amountNaira,
        currency,
      })
      await logActivity(admin, {
        userId: user.id,
        action: 'payment_verification_mismatch',
        entityType: 'payment',
        entityId: payment.id,
        details: {
          reference: payment.reference,
          provider: payment.provider,
          expected_amount: expectedAmount,
          received_amount: result.amountNaira,
          received_currency: currency,
        },
      })
      return json(
        {
          error:
            'The amount confirmed by the payment provider does not match this order. Please contact support before trying again.',
        },
        409,
      )
    }

    // 7. Settle atomically (marks payment + order paid, adds history,
    //    notification and audit log).
    const { data: settled, error: settleError } = await admin.rpc('settle_payment', {
      p_reference: payment.reference,
      p_provider_reference: result.providerReference ?? payment.provider_reference ?? null,
      p_paid_at: result.paidAt ?? null,
    })
    if (settleError) {
      console.error('settle_payment RPC failed:', settleError.message)
      return json({ error: 'We could not confirm this payment right now. Please try again.' }, 500)
    }
    if (settled?.error) {
      return json({ error: settled.error }, 409)
    }

    return json({
      status: 'paid',
      orderId: settled?.orderId ?? payment.order_id,
      alreadyProcessed: Boolean(settled?.alreadyProcessed),
    })
  } catch (error) {
    if (error instanceof HttpError) {
      return json({ error: error.message }, error.status)
    }
    console.error('payment-verify failed:', error)
    return json(
      { error: messageOf(error, 'We could not verify this payment. Please try again.') },
      500,
    )
  }
})
