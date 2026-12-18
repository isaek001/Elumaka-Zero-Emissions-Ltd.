// =============================================================================
// Edge Function: payment-webhook
//
// Receives Paystack and Monnify webhook events.
// Deploy with JWT verification disabled (providers do not send a Supabase JWT):
//   supabase functions deploy payment-webhook --no-verify-jwt
//
// Security & behaviour
//   * Every request is authenticated by its HMAC-SHA512 signature over the raw
//     request body (Paystack: x-paystack-signature with PAYSTACK_SECRET_KEY,
//     Monnify: monnify-signature with MONNIFY_SECRET_KEY). Unsigned or
//     mis-signed requests are rejected with 401 and logged.
//   * Payment success is only applied through settle_payment(reference, ...)
//     after the event, reference, currency and amount match the stored
//     payment. Failure events go through fail_payment(). Both RPCs are
//     idempotent, so duplicate deliveries are safe.
//   * Unknown references and non-transaction events are acknowledged with 200
//     so the provider stops retrying.
// =============================================================================

import { env, json, preflight } from '../_shared/http.ts'
import { serviceClient } from '../_shared/supabase.ts'
import { logActivity } from '../_shared/activity.ts'
import { hmacSha512Hex, safeEqual } from '../_shared/signature.ts'
import { normalizeTimestamp } from '../_shared/providers.ts'

const AMOUNT_TOLERANCE = 0.5 // Naira

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim()
}

async function acknowledge(
  admin: any,
  provider: string,
  event: string,
  reference: string,
  outcome: any,
): Promise<void> {
  await logActivity(admin, {
    action: 'payment_webhook',
    entityType: 'payment',
    entityId: reference,
    details: { provider, event, reference, outcome: outcome ?? null },
  })
}

async function ignore(
  admin: any,
  provider: string,
  event: string,
  reference: string,
  reason: string,
): Promise<Response> {
  await logActivity(admin, {
    action: 'payment_webhook_ignored',
    entityType: 'payment',
    entityId: reference || null,
    details: { provider, event, reference, reason },
  })
  return json({ received: true, ignored: true })
}

async function processPaystack(admin: any, payload: any): Promise<Response> {
  const event = text(payload?.event)
  if (!event.startsWith('charge.')) return json({ received: true, ignored: true })

  const data = payload?.data ?? {}
  const reference = text(data.reference)
  if (!reference) return json({ received: true, ignored: true })

  const { data: payment, error } = await admin
    .from('payments')
    .select('id, order_id, provider, reference, amount, status')
    .eq('reference', reference)
    .maybeSingle()
  if (error) {
    console.error('webhook: could not load payment:', error.message)
    return json({ error: 'Could not process the webhook.' }, 500)
  }
  if (!payment || payment.provider !== 'paystack') {
    return ignore(admin, 'paystack', event, reference, payment ? 'provider_mismatch' : 'unknown_reference')
  }

  if (event === 'charge.success') {
    const kobo = Number(data.amount)
    const receivedAmount = Number.isFinite(kobo) ? kobo / 100 : null
    const currency = text(data.currency).toUpperCase() || 'NGN'
    if (
      currency !== 'NGN' ||
      receivedAmount === null ||
      Math.abs(receivedAmount - Number(payment.amount)) > AMOUNT_TOLERANCE
    ) {
      await logActivity(admin, {
        action: 'payment_webhook_mismatch',
        entityType: 'payment',
        entityId: payment.id,
        details: {
          provider: 'paystack',
          event,
          reference,
          expected_amount: Number(payment.amount),
          received_amount: receivedAmount,
          received_currency: currency,
        },
      })
      return json({ received: true, ignored: true })
    }

    const { data: settled, error: settleError } = await admin.rpc('settle_payment', {
      p_reference: reference,
      p_provider_reference: text(data.id) || null,
      p_paid_at: normalizeTimestamp(data.paid_at),
    })
    if (settleError) {
      console.error('webhook: settle_payment failed:', settleError.message)
      return json({ error: 'Could not process the webhook.' }, 500)
    }
    await acknowledge(admin, 'paystack', event, reference, settled)
    return json({
      received: true,
      status: settled?.status ?? (settled?.error ? 'not_settled' : 'processed'),
    })
  }

  if (['charge.failed', 'charge.reversed'].includes(event)) {
    const reason = text(data.gateway_response) || `Paystack reported ${event}`
    const { data: failed, error: failError } = await admin.rpc('fail_payment', {
      p_reference: reference,
      p_reason: reason,
    })
    if (failError) {
      console.error('webhook: fail_payment failed:', failError.message)
      return json({ error: 'Could not process the webhook.' }, 500)
    }
    await acknowledge(admin, 'paystack', event, reference, failed)
    return json({ received: true, status: failed?.status ?? 'processed' })
  }

  return json({ received: true, ignored: true })
}

async function processMonnify(admin: any, payload: any): Promise<Response> {
  const eventType = text(payload?.eventType).toUpperCase()
  const data = payload?.eventData ?? {}
  const reference = text(data.paymentReference)
  if (!eventType || !reference) return json({ received: true, ignored: true })

  const status = text(data.paymentStatus).toUpperCase()
  const isTransactionEvent = eventType.includes('TRANSACTION')
  const isSuccess =
    isTransactionEvent &&
    (eventType === 'SUCCESSFUL_TRANSACTION' ||
      ['PAID', 'SUCCESS', 'SUCCESSFUL', 'COMPLETED'].includes(status))
  const isFailure =
    isTransactionEvent &&
    (['FAILED_TRANSACTION', 'REJECTED_TRANSACTION', 'CANCELLED_TRANSACTION', 'EXPIRED_TRANSACTION'].includes(
      eventType,
    ) ||
      ['FAILED', 'EXPIRED', 'CANCELLED', 'REJECTED', 'REVERSED'].includes(status))
  if (!isSuccess && !isFailure) return json({ received: true, ignored: true })

  const { data: payment, error } = await admin
    .from('payments')
    .select('id, order_id, provider, reference, amount, status')
    .eq('reference', reference)
    .maybeSingle()
  if (error) {
    console.error('webhook: could not load payment:', error.message)
    return json({ error: 'Could not process the webhook.' }, 500)
  }
  if (!payment || payment.provider !== 'monnify') {
    return ignore(admin, 'monnify', eventType, reference, payment ? 'provider_mismatch' : 'unknown_reference')
  }

  if (isSuccess) {
    const reported = Number(
      data.amountPaid ?? data.totalPayable ?? data.settlementAmount ?? data.amount,
    )
    const receivedAmount = Number.isFinite(reported) ? reported : null
    const currency = text(data.currencyCode ?? data.currency).toUpperCase() || 'NGN'
    if (
      currency !== 'NGN' ||
      receivedAmount === null ||
      Math.abs(receivedAmount - Number(payment.amount)) > AMOUNT_TOLERANCE
    ) {
      await logActivity(admin, {
        action: 'payment_webhook_mismatch',
        entityType: 'payment',
        entityId: payment.id,
        details: {
          provider: 'monnify',
          event: eventType,
          reference,
          expected_amount: Number(payment.amount),
          received_amount: receivedAmount,
          received_currency: currency,
        },
      })
      return json({ received: true, ignored: true })
    }

    const { data: settled, error: settleError } = await admin.rpc('settle_payment', {
      p_reference: reference,
      p_provider_reference: text(data.transactionReference) || null,
      p_paid_at: normalizeTimestamp(data.paidOn ?? data.completedAt ?? data.createdAt),
    })
    if (settleError) {
      console.error('webhook: settle_payment failed:', settleError.message)
      return json({ error: 'Could not process the webhook.' }, 500)
    }
    await acknowledge(admin, 'monnify', eventType, reference, settled)
    return json({
      received: true,
      status: settled?.status ?? (settled?.error ? 'not_settled' : 'processed'),
    })
  }

  const reason =
    text(data.paymentStatusDescription) || status || `Monnify reported ${eventType}`
  const { data: failed, error: failError } = await admin.rpc('fail_payment', {
    p_reference: reference,
    p_reason: reason,
  })
  if (failError) {
    console.error('webhook: fail_payment failed:', failError.message)
    return json({ error: 'Could not process the webhook.' }, 500)
  }
  await acknowledge(admin, 'monnify', eventType, reference, failed)
  return json({ received: true, status: failed?.status ?? 'processed' })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)

  try {
    const raw = await req.text()
    if (!raw) return json({ error: 'Empty request body.' }, 400)

    const admin = serviceClient()
    const paystackSignature = req.headers.get('x-paystack-signature') ?? ''
    const monnifySignature = req.headers.get('monnify-signature') ?? ''
    if (!paystackSignature && !monnifySignature) {
      await logActivity(admin, {
        action: 'payment_webhook_rejected',
        entityType: 'payment',
        details: { reason: 'missing_signature' },
      })
      return json({ error: 'Missing webhook signature.' }, 401)
    }

    let provider: 'paystack' | 'monnify' | null = null

    if (paystackSignature) {
      const secret = env('PAYSTACK_SECRET_KEY')
      if (!secret) {
        console.error('PAYSTACK_SECRET_KEY is not configured for payment-webhook')
        return json({ error: 'Paystack webhook is not configured on the server.' }, 500)
      }
      const expected = await hmacSha512Hex(secret, raw)
      if (safeEqual(paystackSignature, expected)) provider = 'paystack'
    }

    if (!provider && monnifySignature) {
      const secret = env('MONNIFY_SECRET_KEY')
      if (!secret) {
        console.error('MONNIFY_SECRET_KEY is not configured for payment-webhook')
        return json({ error: 'Monnify webhook is not configured on the server.' }, 500)
      }
      const expected = await hmacSha512Hex(secret, raw)
      if (safeEqual(monnifySignature, expected)) provider = 'monnify'
    }

    if (!provider) {
      await logActivity(admin, {
        action: 'payment_webhook_rejected',
        entityType: 'payment',
        details: { reason: 'invalid_signature' },
      })
      return json({ error: 'Invalid webhook signature.' }, 401)
    }

    let payload: any
    try {
      payload = JSON.parse(raw)
    } catch {
      return json({ error: 'Invalid webhook payload.' }, 400)
    }
    if (!payload || typeof payload !== 'object') {
      return json({ error: 'Invalid webhook payload.' }, 400)
    }

    return provider === 'paystack'
      ? await processPaystack(admin, payload)
      : await processMonnify(admin, payload)
  } catch (error) {
    console.error('payment-webhook failed:', error)
    return json({ error: 'Could not process the webhook.' }, 500)
  }
})
